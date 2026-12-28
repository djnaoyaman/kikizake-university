#!/usr/bin/env python3
"""公開台帳と実体の照合。Python 3.10 以降と lxml を使用。

python3 tools/verify_launch.py
python3 tools/verify_launch.py --live --report /tmp/kiki-check.json
--mirror DIR を併用すると、配信内容が一致したファイルだけを DIR に保存する。
本番では認証情報を使わず、対象サイト内のみ取得する。スクリプトは実行しない。
"""
from site_name import SITE, SHORT
from html import unescape
import unicodedata
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
import hashlib
import json
from pathlib import Path
import re
import secrets
import struct
import sys
import time
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request

from lxml import etree, html

BASE = 'https://djnaoyaman.github.io/kikizake-university/'
ROOT = Path(__file__).resolve().parents[1]
JST = timezone(timedelta(hours=9))
PNG = {
    'favicon-32.png': 32, 'apple-touch-icon.png': 180,
    'android-192.png': 192, 'android-512.png': 512, 'maskable-512.png': 512,
}
MIME = {
    '.gif': {'image/gif'}, '.html': {'text/html'}, '.jpg': {'image/jpeg'}, '.png': {'image/png'},
    '.webp': {'image/webp'}, '.svg': {'image/svg+xml'}, '.css': {'text/css'},
    '.js': {'text/javascript', 'application/javascript'},
    '.ico': {'image/x-icon', 'image/vnd.microsoft.icon', 'image/ico'},
    '.xml': {'application/xml', 'text/xml'}, '.txt': {'text/plain'},
    '.json': {'application/json'}, '.webmanifest': {'application/manifest+json', 'application/json'},
}


def clean(value):
    return ' '.join(str(value or '').split())


def prose(value):
    return re.sub(r'[。\s]', '', value)


def jpeg_size(blob):
    """JPEGのフレームヘッダから幅、高さを読み取る。"""
    if not blob.startswith(b'\xff\xd8') or not blob.endswith(b'\xff\xd9'):
        return None
    pos = 2
    while pos + 9 < len(blob) and blob[pos] == 255:
        pos += 1
        while pos < len(blob) and blob[pos] == 255:
            pos += 1
        if pos + 8 >= len(blob):
            return None
        marker = blob[pos]
        pos += 1
        size = int.from_bytes(blob[pos:pos+2], 'big')
        if size < 2 or pos + size > len(blob) or marker == 0xda:
            return None
        if 0xc0 <= marker <= 0xcf and marker not in (0xc4, 0xc8, 0xcc):
            h, w = struct.unpack_from('>HH', blob, pos+3)
            return w, h
        pos += size


def json_nodes(obj):
    if isinstance(obj, dict):
        yield obj
        for value in obj.values():
            yield from json_nodes(value)
    elif isinstance(obj, list):
        for value in obj:
            yield from json_nodes(value)


def valid_local_url(url):
    parts = urlsplit(url)
    return (url.startswith(BASE) and not parts.fragment
            and '%' not in parts.path and '\\' not in parts.path
            and not {'..', '.'}.intersection(parts.path.split('/')))


class RejectRedirects(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def retrieve(job):
    """同じ公開URLで照合する。リダイレクト先には移動しない。"""
    url, file, expected = job
    request = Request(url, headers={'User-Agent': 'KikizakeUniversity/1.0 (publication check)',
                                    'Accept-Encoding': 'identity'})
    opener = build_opener(RejectRedirects())
    local = file.read_bytes()
    for attempt in range(4):
        try:
            try:
                resp = opener.open(request, timeout=25)
            except HTTPError as http:
                resp = http
            with resp:
                status = resp.getcode()
                mime = resp.headers.get_content_type()
                raw = resp.read()
            if status != expected:
                problem = f'HTTP {status} (expected {expected})'
            elif file.suffix in MIME and mime not in MIME[file.suffix]:
                problem = 'MIME ' + mime
            elif raw != local:
                problem = f'配信と原本の差異 ({len(raw)} / {len(local)} bytes)'
            else:
                return raw, attempt, ''
            if 300 <= status < 400 or status in (401, 403):
                break
        except OSError as err:
            problem = str(err)
        if attempt < 3:
            time.sleep(2 ** (attempt + 1))
    return None, attempt, problem


class Audit:
    def __init__(self):
        self.routes = json.loads((ROOT / 'routes.json').read_text('utf-8'))
        self.urls = {BASE + x['path'] for x in self.routes.values()}
        self.indexed = {BASE + x['path'] for x in self.routes.values() if x['index']}
        self.issues = []
        self.seen = defaultdict(dict)
        self.duplicates = Counter()
        self.jobs = {}
        self.count = Counter()
        self.excerpts = {}
        source = ROOT / '_source/index.html'
        if source.exists():
            book = html.document_fromstring(source.read_text('utf-8'))
            for element in book.xpath('//main/section//article[@id]'):
                key = element.get('id')
                self.check(key in self.routes, key, '原稿にある記事が台帳にない')
                paras = [prose(node.text_content()) for node in element.xpath('.//p')]
                self.excerpts[key] = [v[:20] for v in paras if len(v) >= 15]

    def check(self, ok, key, why):
        if not ok:
            self.issues.append(f'{key}　{why}')
        return ok

    def unique(self, key, field, value):
        if not value:
            return
        prior = self.seen[field].setdefault(value, key)
        if prior != key:
            self.duplicates[field] += 1
            self.check(False, key, f'{field} が {prior} と重複')

    def add(self, url, path, status=200):
        if not self.check(valid_local_url(url), path, '対象外URL ' + url):
            return False
        if url in self.jobs:
            return self.check(self.jobs[url] == (url, ROOT / path, status), path, '同一URLが複数の配信物を参照')
        f = ROOT / path
        if self.check(f.is_file() and f.stat().st_size and ROOT in f.resolve().parents, path, 'ファイルがないか空'):
            self.jobs[url] = (url, f, status)
            return True
        return False

    def page(self, key, row):
        path = row['path']
        url = BASE + path
        if not self.check(path == '' or re.fullmatch(r'(?:[a-zA-Z0-9._-]+/)+', path), key, '台帳のパスを確認'):
            return
        rel = path + 'index.html'
        if not self.add(url, rel):
            return
        src = (ROOT / rel).read_text('utf-8')
        doc = html.document_fromstring(src)
        self.count['pages'] += 1

        def one(xpath):
            items = doc.xpath(xpath)
            if not self.check(len(items) == 1, key, f'{xpath} が {len(items)} 件'):
                return ''
            item = items[0]
            value = clean(item.text_content() if isinstance(item, etree._Element) else item)
            self.check(value, key, f'{xpath} が空欄')
            return value

        def meta(tag):
            return one(f'//head/meta[@name="{tag}" or @property="{tag}"]/@content')

        title, h1 = one('//head/title'), one('//body//h1')
        desc = meta('description')
        canonical = one('//head/link[@rel="canonical"]/@href')
        self.check(title == (SITE + '｜非公式副読本') if key == 'top' else title.endswith('｜' + SHORT),
                   key, 'ページのサイト名')
        self.check(meta('apple-mobile-web-app-title') == SHORT, key, 'ホーム画面名')
        self.check(meta('og:site_name') == SITE, key, 'OGのサイト名')
        self.check(title == clean(row['title']), key, 'titleと台帳を照合')
        self.check(desc == clean(row['description']), key, 'descriptionと台帳を照合')
        self.check(h1 == clean(row['name']), key, 'h1と台帳を照合')
        self.check(canonical == url, key, 'canonicalの不一致')
        if key in self.excerpts:
            content = prose(''.join(doc.xpath('//body//text()[not(ancestor::script or ancestor::style)]')))
            self.check(any(t in content for t in self.excerpts[key]), key, '生HTMLに記事固有の本文がない')
            self.count['articles'] += 1
        noindex = {'noindex', 'none'} & set(re.split(r'[,\s]+', meta('robots').lower()))
        self.check(bool(noindex) != row['index'], key, 'インデックス指定が台帳と不一致')
        self.check(doc.xpath('//head/link[@rel="icon"]'), key, 'faviconがない')
        self.check(doc.xpath('//head/link[@rel="manifest"]'), key, 'manifestへのリンクがない')
        self.check(doc.xpath('//head/meta[@http-equiv="Content-Security-Policy"]/@content'), key, 'CSPがない')
        meta('referrer')
        og = {k: meta('og:' + k) for k in ('url', 'title', 'description', 'type', 'image',
                                             'image:width', 'image:height', 'image:alt')}
        card = {k: meta('twitter:' + k) for k in ('title', 'description', 'card', 'image', 'image:alt')}
        self.check(og['title'] == card['title'] == title, key, '共有タイトルとページ名が不一致')
        alt = SITE if key == 'top' else SHORT + ' ' + h1
        self.check(og['image:alt'] == card['image:alt'] == alt, key, '共有画像の代替テキスト')
        jpg = 'cards/' + key + '.jpg'
        self.check(og['url'] == url, key, 'og:urlの不一致')
        share = BASE + jpg
        if key == 'radio':
            share += '?v=' + hashlib.sha256((ROOT / jpg).read_bytes()).hexdigest()[:10]
        self.check(og['image'] == card['image'] == share, key, 'OG・X画像URLの不一致')
        # 酒の余談の正方形ジャケットには公開台帳の辺長を使う。
        size = (row['dim'], row['dim']) if row['section']=='essays' and row.get('dim') else (1200, 630)
        self.check((og['image:width'], og['image:height']) == tuple(map(str, size)), key, 'OG画像寸法の指定')
        self.check(card['card'] == 'summary_large_image', key, 'Xカード種別の指定')
        for field, value in (('title', title), ('h1', h1), ('description', desc), ('canonical', canonical),
                             ('og:title', og['title']), ('og:description', og['description']),
                             ('og:url', og['url']), ('og:image', og['image']),
                             ('twitter:title', card['title']), ('twitter:description', card['description'])):
            self.unique(key, field, value)
        if self.add(BASE + jpg, jpg):
            raw = (ROOT / jpg).read_bytes()
            self.check(jpeg_size(raw) == size, key, 'JPEGの実寸または形式')
            self.unique(key, 'JPEG', hashlib.sha256(raw).digest())
            self.count['cards'] += 1
        ld = [json.loads(node.text or '') for node in doc.xpath('//script[@type="application/ld+json"]')]
        nodes = list(json_nodes(ld))
        self.check(any(x.get('@type') and (x.get('url') == url or str(x.get('@id', '')).split('#')[0] == url)
                       for x in nodes), key, 'JSON-LDの種類・ページURL')
        self.check(any(clean(x.get(p)) in (h1, title) for x in nodes for p in ('name', 'headline')), key, 'JSON-LDの題')
        self.check(share in json.dumps(ld, ensure_ascii=False), key, 'JSON-LDの画像URL')
        base = urljoin(url, doc.xpath('//base/@href')[0]) if doc.xpath('//base/@href') else url
        for elem in doc.xpath('//a[@href]'):
            if elem.get('target') == '_blank':
                self.check({'noopener', 'noreferrer'} & set(elem.get('rel', '').split()), key, '別タブのrelを確認')
            href = elem.get('href')
            if href.startswith('#'):
                continue
            link = urljoin(base, href).split('?')[0].split('#')[0]
            if link.startswith(BASE) and link.endswith('/'):
                self.check(link in self.urls, key, '台帳外の内部リンク ' + link)
        for src in doc.xpath('//script/@src|//link[not(@rel="canonical")]/@href|//img/@src|//source/@srcset'):
            absolute = urljoin(base, src)
            if absolute.startswith(BASE) and not absolute.endswith('/'):
                self.add(absolute, absolute[len(BASE):].split('?')[0])

    def support(self):
        # 生成物だけでなく、再生成元・旧スクリプト・資料に残る別表記も検出。
        for f in ROOT.rglob('*'):
            if f.suffix not in {'.js', '.html', '.css', '.json', '.webmanifest', '.md', '.py', '.xml', '.svg', '.txt'}:
                continue
            src = unescape(f.read_text('utf-8'))
            if f.suffix in {'.html', '.svg'}:
                src += ' ' + re.sub(r'<[^>]*>', '', src)
            src = unicodedata.normalize('NFKC', src)
            src = re.sub(r'[\s\u200b\uFEFF]+', '', src)
            self.check(not re.search(r'(ききざけ|キキザケ)(?:ラジオ)?(?:大学|だいがく|ダイガク)', src),
                       str(f.relative_to(ROOT)), '副読本名に番組名と二重かぎ括弧が必要')

        for file in ('sitemap.xml', 'robots.txt', 'routes.json', 'llms.txt', 'llms-full.txt', 'site.webmanifest',
                     'mon-i.svg', 'icons/favicon.ico', 'icons/pinned-tab.svg'):
            self.add(BASE + file, file)
        for f in ROOT.iterdir():
            if f.suffix in ('.js', '.css', '.webp', '.woff', '.png', '.svg') and not f.name.startswith('sample'):
                if not any(job[1] == f for job in self.jobs.values()):
                    self.add(BASE + f.name, f.name)
        self.add(BASE+'marks/index.json','marks/index.json')
        for filename, size in PNG.items():
            rel = 'icons/' + filename
            if self.add(BASE + rel, rel):
                raw = (ROOT / rel).read_bytes()
                self.check(raw.startswith(b'\x89PNG\r\n\x1a\n') and raw[16:24] == struct.pack('>II', size, size),
                           rel, 'PNGの実寸または形式')
        if (ROOT / 'site.webmanifest').exists():
            mf = json.loads((ROOT / 'site.webmanifest').read_text('utf-8'))
            self.check(mf['name'] == SITE and mf['short_name'] == SHORT, 'manifest', 'サイト名')
            self.check(all(mf.get(k) for k in ('name', 'short_name', 'display', 'description')), 'manifest', '表示指定')
            self.check(urljoin(BASE, mf.get('start_url', '')) == BASE, 'manifest', '起動URL')
            for filename in ('android-192.png', 'android-512.png', 'maskable-512.png'):
                size = PNG[filename]
                self.check(any(urljoin(BASE, i.get('src', '')) == BASE + 'icons/' + filename
                               and f'{size}x{size}' in i.get('sizes', '').split()
                               and ('maskable' not in filename or 'maskable' in i.get('purpose', ''))
                               for i in mf.get('icons', [])), 'manifest', filename + ' の記載を確認')
        if (ROOT / 'sitemap.xml').exists():
            sm = etree.parse(str(ROOT / 'sitemap.xml'), etree.XMLParser(no_network=True, resolve_entities=False))
            locs = sm.xpath('/s:urlset/s:url/s:loc/text()', namespaces={'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'})
            self.check(len(locs) == len(set(locs)), 'sitemap', 'URLが重複')
            self.check(set(locs) == self.indexed, 'sitemap', f'台帳との差 {len(set(locs) ^ self.indexed)}件')
            self.count['sitemap'] = len(locs)
        if self.add(BASE + 'launch-check-missing-' + secrets.token_hex(8) + '/', '404.html', 404):
            doc = html.document_fromstring((ROOT / '404.html').read_text('utf-8'))
            self.check(any('noindex' in x.lower() for x in doc.xpath('//meta[@name="robots"]/@content')), '404', 'noindex')
            self.check(doc.xpath('//meta[@name="apple-mobile-web-app-title"]/@content') == [SHORT]
                       and doc.xpath('string(//title)').endswith('｜'+SHORT), '404', 'サイト名')
            self.check(doc.xpath('//link[@rel="icon"]'), '404', 'favicon')
            base = urljoin(BASE + 'unknown/deep/', (doc.xpath('//base/@href') or [''])[0])
            self.check(any(urljoin(base, x) == BASE for x in doc.xpath('//a/@href')), '404', 'トップへのリンク')
        ico = ROOT / 'icons/favicon.ico'
        if ico.exists():
            blob = ico.read_bytes()
            self.check(blob[:6] == struct.pack('<HHH', 0, 1, 3)
                       and {blob[n:n+2] for n in (6, 22, 38)} == {bytes([x, x]) for x in (16, 32, 48)},
                       'favicon.ico', '16・32・48ピクセルを確認')
        for p in ROOT.rglob('index.html'):
            local = p.relative_to(ROOT)
            if any(part.startswith(('_', '.')) for part in local.parts[:-1]):
                continue
            filename = local.as_posix()
            self.check(BASE + filename[:-10] in self.urls, filename, '台帳にないページ')

    def live(self, workers, mirror):
        with ThreadPoolExecutor(max_workers=workers) as executor:
            futures = {executor.submit(retrieve, task): task for task in self.jobs.values()}
            for n, future in enumerate(as_completed(futures), 1):
                url, file, status = futures[future]
                try:
                    raw, retries, error = future.result()
                    self.count['retries'] += retries
                    if self.check(not error, url, error):
                        self.count[f'http_{status}'] += 1
                        if file.name == 'index.html':
                            self.count['live_pages'] += 1
                        if file.suffix == '.jpg' and file.parent == ROOT / 'cards':
                            self.count['live_cards'] += 1
                        if mirror:
                            target = mirror / file.relative_to(ROOT)
                            target.parent.mkdir(parents=True, exist_ok=True)
                            target.write_bytes(raw)
                except Exception as exc:
                    self.check(False, url, str(exc))
                if n % 100 == 0:
                    print(f'{n}/{len(futures)} 件照合、差異 {len(self.issues)} 件', file=sys.stderr, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live', action='store_true')
    parser.add_argument('--workers', type=int, default=10, choices=range(1, 11))
    parser.add_argument('--mirror', type=Path)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    if args.mirror and (not args.live or args.mirror.resolve() == ROOT):
        parser.error('--mirror requires --live and a separate directory')
    audit = Audit()
    for key, row in audit.routes.items():
        try:
            audit.page(key, row)
        except Exception as exc:
            audit.check(False, key, str(exc))
    audit.support()
    if args.live and not audit.issues:
        audit.live(args.workers, args.mirror)
    result = {
        'checked_jst': datetime.now(JST).isoformat(timespec='seconds'),
        'mode': 'live' if args.live else 'local',
        'routes': len(audit.routes), 'indexed': len(audit.indexed),
        'noindex': [k for k, v in audit.routes.items() if not v['index']],
        **audit.count, 'http_targets': len(audit.jobs),
        'duplicates': {k: audit.duplicates[k] for k in audit.seen},
        'errors': len(audit.issues), 'details': audit.issues[:40],
    }
    encoded = json.dumps(result, ensure_ascii=False, indent=2)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(encoded + '\n', encoding='utf-8')
    print(encoded)
    return bool(audit.issues)


if __name__ == '__main__':
    raise SystemExit(main())
