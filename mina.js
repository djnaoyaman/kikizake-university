// 共通配信の確認と明示的な同意が揃うまでは送信しない。タグの読込はこのサイトで行わない。
(() => {
  'use strict'
  if (window.KikiMina) return
  const base = 'https://djnaoyaman.github.io/kikizake-university/'
  const site = 'kikizake_university'
  let page = null, viewed = '', blocked = false

  // 内部確認用URLから通常のページに移動しても、そのタブでは送信を再開しない。
  function flagInternal() {
    try {
      const params = new URLSearchParams(location.search)
      const key = 'mina.kikizake.internal'
      if (['mina_internal','preview','mina_preview','gtm_debug','test'].some(k => params.has(k))) {
        blocked = true
        sessionStorage.setItem(key, '1')
      } else if (sessionStorage.getItem(key) === '1') blocked = true
    } catch (_) { blocked = true }
  }
  flagInternal()
  function approved(url) {
    const api = window.MinaAnalyticsBridge
    if (blocked || !api || api.verified !== true || location.origin + location.pathname.replace(/\/index\.html$/, '/') !== url) return
    if (navigator.webdriver || /Codex|ChatGPT|Playwright|Headless/i.test(navigator.userAgent) ||
        navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1' ||
        window.__MINA_INTERNAL__) { blocked = true; return }
    if (['mina_internal','mina_analytics_disabled','mina.kpp.internal'].some(k => localStorage.getItem(k) === '1') ||
        localStorage.getItem('analytics_consent') === 'denied' ||
        /(?:^|;\s*)(?:(?:mina_internal|mina_analytics_disabled|kpp_internal)=1|analytics_consent=denied)(?:;|$)/.test(document.cookie)) return
    // 公開台帳と照合する共通側の判定。許可が欠けた場合や読み取れない場合は停止。
    if (api.consent === 'granted' && api.allowed(site, url) === true) return api
  }

  function emit(name, action) {
    try {
      const api = page && approved(page.url)
      if (!api) return false
      api.track(name, {site_id:site, site_category:'culture', content_group:page.group,
        content_id:page.key, page_location:page.url, page_referrer:'',
        ...(action ? {interaction_type:action} : {})})
      return true
    } catch (_) { return false }
  }
  function view(key, route) {
    flagInternal()
    page = null
    if (!route || route.index !== true || typeof key !== 'string' || typeof route.section !== 'string' ||
        typeof route.path !== 'string' || !/^[a-z][a-z0-9_-]*$/.test(key) ||
        !/^[a-z][a-z0-9_-]*$/.test(route.section) || !/^(?:[a-z0-9_-]+\/)*$/.test(route.path)) {
      viewed = ''
      return
    }
    page = {key, group:route.section, url:base + route.path}
    if (viewed !== key) viewed = emit('page_view') ? key : ''
  }
  function event(name) {
    if (page && page.key === viewed && ['share','listen_click','next_episode','game_complete'].includes(name)) emit(name)
  }
  window.KikiMina = Object.freeze({view, event})
  // 操作は固定名だけを使い、入力値、見出し、共有URLを渡さない。
  const art = action => emit('art_interaction', action)
  // 画面の切替前に、移動元とクリックだけを記録。再生開始の判定には使わない。
  document.addEventListener('click', e => {
    if (!e.isTrusted || !e.target?.closest || !page || page.key !== viewed) return
    if (e.target.closest('a.ep-next')) event('next_episode')
    else if (e.target.closest('[data-inline],[data-service],#kiki-player a[target="_blank"]')) event('listen_click')
    else if (e.target.closest('.kyAlbum button[aria-expanded="false"]')) art('sleeve_open')
    else if (e.target.closest('#showCompare:enabled,#sample')) art('compare_pair')
    else if (e.target.closest('#uncover[aria-pressed="false"]')) art('reveal_names')
    else if (e.target.closest('#autoScore[aria-pressed="false"]')) art('score_start')
    else if (e.target.closest('.geo [data-part][aria-pressed="false"]')) art('map_switch')
    else if (e.target.closest('#exam #quick,#exam #fulltest,#exam .partial,#exam #retry')) emit('game_start')
  }, true)
  document.addEventListener('change', e => {
    if (e.isTrusted && page && page.key === viewed && e.target?.matches?.('.geo input[type="range"]')) art('map_drag')
  }, true)
})()
