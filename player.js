// One on-demand, official Spotify embed outside the hash-routed reading pane.
(() => {
  'use strict'
  const root = document.documentElement
  let panel, opener
  function measure() {
    if (panel) root.style.setProperty('--kiki-player-height', panel.offsetHeight + 'px')
  }
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
  function close() {
    if (!panel) return
    const restoreFocus = panel.contains(document.activeElement)
    observer?.disconnect()
    window.removeEventListener('resize', measure)
    panel.remove()
    panel = null
    delete root.dataset.kikiPlayer
    root.style.removeProperty('--kiki-player-height')
    if (restoreFocus) {
      const target = opener?.isConnected && opener.getClientRects().length ? opener : document.getElementById('page')
      target?.focus({preventScroll:true})
    }
    opener = null
  }
  function open(episode) {
    const k = Number(episode?.k)
    const match = /^https:\/\/open\.spotify\.com\/episode\/([a-zA-Z0-9]{22})\/?(?:[?#].*)?$/.exec(episode?.spotify)
    if (!match || !Number.isInteger(k) || k < 0 || episode.k == null) return false
    if (!panel || !panel.contains(document.activeElement)) opener = document.activeElement
    if (panel && panel.dataset.id === match[1]) {
      panel.focus({preventScroll:true})
      return true
    }

    if (!panel) {
      panel = document.createElement('aside')
      panel.id = 'kiki-player'
      panel.tabIndex = -1
      panel.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          close()
        }
      })
      document.body.append(panel)
      observer?.observe(panel)
      if (!observer) window.addEventListener('resize', measure)
    }
    const title = '第' + k + '回'
    panel.dataset.id = match[1]
    panel.setAttribute('aria-label', title + 'のSpotifyプレーヤー')
    const bar = document.createElement('div')
    bar.className = 'kp-links'
    const note = document.createElement('a')
    note.textContent = title + 'のノート'
    note.href = '#n' + k
    bar.append(note)
    // Keep direct links usable even when embedded media is blocked.
    for (const [label, url, host] of [
      ['Spotify', episode.spotify, 'open.spotify.com'],
      ['Apple', episode.apple, 'podcasts.apple.com'],
      ['Pody', episode.pody, 'pody.jp']
    ]) {
      if (!String(url).startsWith('https://' + host + '/')) continue
      const link = document.createElement('a')
      link.href = url
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.textContent = label
      link.setAttribute('aria-label', title + 'を' + (label === 'Apple' ? 'Apple Podcasts' : label) + 'で開く（別タブ）')
      bar.append(link)
    }
    const exit = document.createElement('button')
    exit.type = 'button'
    exit.textContent = '×'
    exit.setAttribute('aria-label','再生を止めてプレーヤーを閉じる')
    exit.addEventListener('click',close)
    bar.append(exit)

    const box = document.createElement('div')
    box.className = 'kp-media'
    const loading = document.createElement('span')
    loading.textContent = 'Spotifyを読み込んでいます。上のリンクからもこの回を開けます。'
    const iframe = document.createElement('iframe')
    iframe.addEventListener('load', () => loading.remove(), {once:true})
    iframe.title = 'Spotify　' + (episode.orig || title)
    iframe.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'
    iframe.allowFullscreen = true
    iframe.referrerPolicy = 'no-referrer'
    iframe.width = '100%'
    iframe.height = '152'
    iframe.src = 'https://open.spotify.com/embed/episode/' + match[1]
    box.append(loading, iframe)
    panel.replaceChildren(bar, box)
    root.dataset.kikiPlayer = String(k)
    measure()
    panel.focus({preventScroll:true})
    return true
  }
  window.KikiPlayer = {open, close}
})()
