"""ISBN-like release contract: verify reproducibility without changing published material."""
from pathlib import Path
from tempfile import TemporaryDirectory
from hashlib import sha256
import json, shutil, subprocess, sys, re
from lxml import html
from xml.etree import ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
NS={'sm':'http://www.sitemaps.org/schemas/sitemap/0.9'}
BASE='https://djnaoyaman.github.io/kikizake-university/'
def snapshot(root):
    return {str(f.relative_to(root)):sha256(f.read_bytes()).hexdigest()
            for f in root.rglob('*') if f.is_file() and not any(
            k in ('.git','__pycache__','.pytest_cache') for k in f.relative_to(root).parts)
            and f.suffix!='.pyc'}
def run(root,*args,expected=True):
    result=subprocess.run([sys.executable,'tools/build.py',*args],cwd=root,capture_output=True,text=True)
    if expected:
        assert result.returncode==0,result.stderr
    else:
        assert result.returncode!=0,'missing published article was accepted'
    return result
def assert_same(before,after):
    assert before==after, {'missing':sorted(before.keys()-after.keys()),'new':sorted(after.keys()-before.keys()),'changed':[k for k in before.keys()&after.keys() if before[k]!=after[k]][:30]}
routes=json.loads((ROOT/'routes.json').read_text())
assert len(routes)>=388
essays=[k for k,r in routes.items() if r['section']=='essays' and k!='essays']
assert {f'e{i}' for i in range(1,14)}<=set(essays)
doc=html.parse(str(ROOT/'_source/index.html'))
assert all(doc.xpath('//*[@id=$key]',key=k) for k in essays)
indexed={BASE+r['path'] for r in routes.values() if r['index']}
xml={x.text for x in ET.parse(ROOT/'sitemap.xml').findall('.//sm:loc',NS)}
assert indexed==xml==set((ROOT/'sitemap.txt').read_text().splitlines())
assert len(xml)>=385
for k,r in routes.items():
    f=ROOT/r['path']/'index.html'
    d=html.parse(str(f))
    scripts=d.xpath('//script/@src')
    mina=[i for i,s in enumerate(scripts) if s.split('?')[0]=='mina.js']
    directory=[i for i,s in enumerate(scripts) if s.split('?')[0]=='directory.js']
    assert len(mina)==len(directory)==1 and directory[0]<mina[0], k
    assert 'https://www.googletagmanager.com' in d.xpath('//meta[@http-equiv="Content-Security-Policy"]/@content')[0], k
    assert d.xpath('//link[@rel="canonical"]/@href')==[BASE+r['path']], k
    assert len(d.xpath('//main'))==1, k
with TemporaryDirectory(prefix='kiki-rebuild-') as tmp:
    work=Path(tmp)/'site'
    shutil.copytree(ROOT,work,ignore=shutil.ignore_patterns('.git','__pycache__','.pytest_cache'))
    before=snapshot(work)
    # The published artifact is the comparison baseline; no editorial data,
    # published route, image, sitemap or consent setting may drift.
    for args in ((),('--radio',),('--routes',),()):
        run(work,*args)
        assert_same(before,snapshot(work))
    # Fault-injection proves the guard is before the first output write.
    source=work/'_source/index.html'
    raw=source.read_text()
    stripped,count=re.subn(r'<article id="e13"[^>]*>.*?</article>','',raw,flags=re.S)
    assert count==1
    source.write_text(stripped)
    guarded=snapshot(work)
    result=run(work,expected=False)
    assert_same(guarded,snapshot(work))
    assert 'published route missing or changed' in result.stderr, result.stderr
print(f'PASS: {len(routes)} published routes, {len(xml)} indexed; {len(essays)} essays; full/partial/routes/full byte-identical; removal guard before write; CSP/directory/MINA verified')
