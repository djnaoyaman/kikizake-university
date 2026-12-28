// MINA 共通GTM。HTMLへの個別タグ設置や直接のGA4初期化は行わない。
(() => {
  'use strict'
  if (window.MinaAnalyticsBridge) return
  const config = Object.freeze({"container":"GTM-5C8NB8QH","measurement":"G-H8FLV1B8H1"})
  const id = 'kikizake_university', base = 'https://djnaoyaman.github.io/kikizake-university/'
  const preference = 'mina.kikizake.analytics.v1'
  const events = new Set(['page_view','listen_click','next_episode','share','game_start','game_complete','art_interaction'])
  const actions = new Set(['sleeve_open','print_view','compare_pair','reveal_names','score_start','map_switch','map_drag'])
  const publicPage = new Map()
  let initialized=false, suspended=false, ui
  function clean() { return location.origin+location.pathname.replace(/\/index\.html$/, '/') }
  function mayVisit(){
    try{
      if(suspended || !config || !/^GTM-[A-Z0-9]+$/.test(config.container) || !/^G-[A-Z0-9]+$/.test(config.measurement))return false
      if(window.top!==window || !clean().startsWith(base) || navigator.webdriver ||
         /Codex|ChatGPT|Playwright|Headless|Googlebot|Google-InspectionTool/i.test(navigator.userAgent) ||
         navigator.globalPrivacyControl || navigator.doNotTrack==='1' || window.doNotTrack==='1' ||
         window.__MINA_INTERNAL__ || window['ga-disable-'+config.measurement] === true ||
         sessionStorage.getItem('mina.kikizake.internal') === '1') return false
      if(['mina_internal','mina_analytics_disabled','mina.kpp.internal','kpp_internal'].some(k=>localStorage.getItem(k)==='1'))return false
      if(localStorage.getItem('analytics_consent')==='denied' ||
         /(?:^|;\s*)(?:(?:mina_internal|mina_analytics_disabled|kpp_internal)=1|analytics_consent=denied)(?:;|$)/.test(document.cookie))return false
      const params=[new URLSearchParams(location.search),new URLSearchParams(location.hash.includes('?')?location.hash.split('?').slice(1).join('?'):'')]
      return !params.some(q=>Array.from(q.keys()).some(k=>/^(?:mina_internal|preview|mina_preview|gtm_debug|test|gtm_preview|gtm_auth)$/i.test(k)))
    }catch{return false}
  }
  function consent(){
    if(!mayVisit())return 'denied'
    try{return localStorage.getItem(preference)||'pending'}catch{return 'denied'}
  }
  function allowed(site,url){
    return site===id && publicPage.has(url) && url===clean() && consent()==='granted'
  }
  function tag(){window.dataLayer.push(arguments)}
  function boot(fields){
    if(initialized)return true
    if(document.querySelector('script[src*="googletagmanager.com/"]')||window.google_tag_manager||window.gtag)return false
    initialized=true
    window.dataLayer=window.dataLayer||[]
    tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})
    tag('set',{...fields,send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,ads_data_redaction:true})
    window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'})
    const js=document.createElement('script')
    js.async=true
    js.referrerPolicy='no-referrer'
    js.src='https://www.googletagmanager.com/gtm.js?id='+config.container
    document.head.append(js)
    return true
  }
  function track(event,p){
    if(!events.has(event)||!allowed(p.site_id,p.page_location))return false
    const route=publicPage.get(p.page_location)
    if(route.key!==p.content_id||route.group!==p.content_group)return false
    const fields={page_location:p.page_location,page_referrer:'',page_title:'『ききざけラジオ』大学 / '+route.key,
      site_id:id,site_category:'culture',content_id:route.key,content_group:route.group}
    if(!boot({...fields}))return false
    if(event==='page_view')tag('set',fields)
    if(event==='art_interaction'&&actions.has(p.interaction_type))fields.interaction_type=p.interaction_type
    tag('event',event,{...fields,send_to:config.measurement})
    return true
  }
  function stop(){
    if(!initialized||suspended)return
    suspended=true
    window['ga-disable-'+config.measurement]=true
    tag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})
  }
  function register(){
    if(!window.KikiDirectory || !config)return
    for(const [key,r] of Object.entries(window.KikiDirectory)){
      if(r.index===true&&/^[a-z][a-z0-9_-]*$/.test(key)&&/^[a-z][a-z0-9_-]*$/.test(r.section)&&/^(?:[a-z0-9_-]+\/)*$/.test(r.path))
        publicPage.set(base+r.path,{key,group:r.section})
    }
  }
  function mount(){
    const foot=document.querySelector('.last .credits')
    if(!foot||!mayVisit()||!publicPage.size)return
    ui=document.createElement('details')
    ui.className='install minaPrivacy'
    ui.innerHTML='<summary>アクセス解析の設定</summary><p>読まれている記事や、放送を聴くボタンの利用状況を調べるため、同意いただいた場合に限り、Google アナリティクスを利用します。Cookie を使い、MINAの作品をまたぐ閲覧と操作を集計します。検索語や入力文は送りません。広告には使いません。<a rel="noopener noreferrer" target="_blank" href="https://policies.google.com/technologies/partner-sites?hl=ja">Googleのデータ利用について ↗</a></p><p role="status"></p><button type="button">許可する</button><button type="button">許可しない</button>'
    const [yes,no]=ui.querySelectorAll('button'),message=ui.querySelector('[role=status]')
    const draw=()=>{
      const value=consent()
      message.textContent=value==='granted'?'アクセス解析を許可しています。':value==='denied'?'アクセス解析は停止中です。':'選択するまでは送信しません。'
      yes.disabled=value==='granted'
      no.disabled=value==='denied'
    }
    function change(value){
      try{localStorage.setItem(preference,value)}catch{message.textContent='このブラウザでは設定を保存できないため、解析を停止します。';stop();return}
      draw()
      if(value==='denied'){stop();return}
      if(suspended){location.reload();return}
      const row=publicPage.get(clean())
      if(row)window.KikiMina?.view(row.key,window.KikiDirectory[row.key])
    }
    yes.onclick=()=>change('granted')
    no.onclick=()=>change('denied')
    foot.before(ui)
    draw()
    window.addEventListener('storage',()=>{
      if(consent()!=='granted')stop()
      draw()
    })
  }
  if(!config)return
  register()
  window.MinaAnalyticsBridge=Object.freeze({get verified(){return !!publicPage.size},get consent(){return consent()},allowed,track})
  document.addEventListener('DOMContentLoaded',mount,{once:true})
})()

;(() => {
  'use strict'
  if (window.KikiMina) return
  const base = 'https://djnaoyaman.github.io/kikizake-university/'
  const site = 'kikizake_university'
  let page = null, viewed = '', blocked = false

  // 内部確認用URLから通常のページに移動しても、そのタブでは送信を再開しない。
  function flagInternal() {
    try {
      const params = [new URLSearchParams(location.search),new URLSearchParams(location.hash.includes('?')?location.hash.split('?').slice(1).join('?'):'')]
      const key = 'mina.kikizake.internal'
      if (params.some(q=>Array.from(q.keys()).some(k=>/^(?:mina_internal|preview|mina_preview|gtm_debug|test|gtm_preview|gtm_auth)$/i.test(k)))) {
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
      const sent = api.track(name, {site_id:site, site_category:'culture', content_group:page.group,
        content_id:page.key, page_location:page.url, page_referrer:'',
        ...(action ? {interaction_type:action} : {})})
      return sent !== false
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
    else if (e.target.closest('.kyView')) art('print_view')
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
