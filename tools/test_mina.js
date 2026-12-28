// node tools/test_mina.js  外部通信機能も実IDも持たない隔離環境でテストする。
'use strict'
const assert = require('node:assert/strict')
const vm = require('node:vm')
const src = require('node:fs').readFileSync(require('node:path').join(__dirname,'..','mina.js'),'utf8')
const episode = {section:'notes',path:'episodes/035/',index:true}
function setup() {
  const log = [], listeners = [], settings = {}, session = {}
  const ctx = {
    navigator:{}, URLSearchParams,
    location:new URL('https://djnaoyaman.github.io/kikizake-university/episodes/035/?q=private#private'),
    document:{cookie:'', title:'private',referrer:'private',addEventListener:(type,cb)=>listeners.push({type,cb})},
    localStorage:{getItem:k=>settings[k]},
    sessionStorage:{getItem:k=>session[k],setItem:(k,v)=>{session[k]=v}},
    MinaAnalyticsBridge:{verified:true,consent:'granted',allowed:(s,u)=>s==='kikizake_university' && !u.includes('private'),
      track:(name,data)=>log.push([name,data])}
  }
  ctx.window = ctx
  vm.runInNewContext(src,ctx)
  vm.runInNewContext(src,ctx)
  assert.deepEqual(listeners.map(l=>l.type),['click','change'])
  return {ctx, log, settings, api:ctx.KikiMina, click:selector=>listeners.find(l=>l.type==='click').cb({isTrusted:true,target:{closest:s=>s.includes(selector)}})}
}
const exclusions = [
  c=>delete c.MinaAnalyticsBridge, c=>c.MinaAnalyticsBridge.verified=false, c=>c.MinaAnalyticsBridge.consent=undefined,
  c=>c.MinaAnalyticsBridge.allowed=()=>false, c=>c.navigator.webdriver=true, c=>c.navigator.userAgent='CodexBrowser',
  c=>c.navigator.globalPrivacyControl=true, c=>c.navigator.doNotTrack='1', c=>c.document.cookie='a=1; mina_internal=1',
  c=>c.location.search='?preview', c=>c.location.search='?mina_internal=1', c=>c.location.host='localhost',
  c=>c.location.pathname='/another/', c=>c.document.cookie='analytics_consent=denied',
  c=>c.localStorage.getItem=()=>{throw Error('blocked')}, (c,s)=>s.mina_analytics_disabled='1',
  (c,s)=>s.analytics_consent='denied', (c,s)=>s.mina_internal='1', c=>c.MinaAnalyticsBridge.track=()=>{throw Error('offline')}
]
for (const exclude of exclusions) {
  const {ctx,api,log,settings,click} = setup()
  exclude(ctx,settings)
  api.view('n35',episode)
  api.event('share')
  click('data-inline')
  assert.equal(log.length,0,String(exclude))
}
const {ctx,api,log,click,settings} = setup()
api.view('n35',{...episode,index:false})
api.view('n35',{...episode,path:'../'})
api.view('n35',episode)
api.view('n35',episode)
api.event('share',{title:'private'})
api.event('playback_start')
click('data-service')
click('ep-next')
ctx.location.pathname='/kikizake-university/episodes/036/'
api.view('n36',{...episode,path:'episodes/036/'})
ctx.location.pathname='/kikizake-university/episodes/035/index.html'
api.view('n35',episode)
settings.mina_internal='1'
api.event('share')
assert.deepEqual(log.map(([n])=>n),['page_view','share','listen_click','next_episode','page_view','page_view'])
assert.deepEqual(log.map(([,v])=>v.content_id),['n35','n35','n35','n35','n36','n35'])
assert(!JSON.stringify(log).includes('private'))
assert(log.every(([,r])=>r.site_category==='culture' && r.content_group==='notes' && r.page_referrer===''))
console.log('MINA mock OK',exclusions.length,'exclusions, 3 views, 3 actions, no network')

// 実ルート台帳と実ブリッジを使用。GTM script append は記録のみで、通信手段は存在しない。
const routes = require('../routes.json')
const base = 'https://djnaoyaman.github.io/kikizake-university/'
const preference = 'mina.kikizake.analytics.v1'
const storage = (seed={})=>({getItem:k=>seed[k]??null,setItem:(k,v)=>{seed[k]=String(v)}})
function fullFixture(suffix='', session=storage(), pref='granted', path='radio/') {
  const appended = [], listeners = {}
  const ctx = {
    URLSearchParams,location:new URL(base+path+suffix),navigator:{userAgent:'Ordinary browser'},
    localStorage:storage({[preference]:pref}),sessionStorage:session,KikiDirectory:routes,
    document:{cookie:'',querySelector:()=>null,createElement:()=>({}),
      head:{append:s=>appended.push(s.src)},addEventListener:(type,cb)=>{(listeners[type]??=[]).push(cb)}},
    addEventListener:()=>{}
  }
  ctx.window=ctx;ctx.top=ctx
  vm.runInNewContext(src,ctx);vm.runInNewContext(src,ctx)
  const api=ctx.KikiMina
  const events=()=>Array.from(ctx.dataLayer||[]).filter(e=>e[0]==='event').map(e=>[e[1],e[2]])
  const goto=key=>{ctx.location.href=base+routes[key].path;api.view(key,routes[key])}
  const noSend=()=>{assert.equal(events().length,0);assert.equal(appended.length,0)}
  return {ctx,api,events,goto,noSend,appended,listeners}
}
const keys=['mina_internal','preview','mina_preview','gtm_debug','test','gtm_preview','gtm_auth']
let persistent=0
for(const key of keys) for(const name of [key,key.toUpperCase()]) for(const prefix of ['?','#radio?']) {
  const session=storage(), f=fullFixture(prefix+name+'=1',session)
  f.api.view('radio',routes.radio);f.noSend()
  f.goto('top');f.api.event('share');f.goto('radio');f.noSend()
  assert.equal(f.ctx.MinaAnalyticsBridge.consent,'denied')
  const reload=fullFixture('',session);reload.goto('radio');reload.noSend()
  persistent++
}
// 初回に存在せず、SPAの移動時に禁止クエリが現れる場合も送信しない。
for(const key of keys) {
  const f=fullFixture()
  f.ctx.location.search='?'+key+'=1'
  f.api.view('radio',routes.radio);f.noSend()
  f.goto('top');f.noSend()
  persistent++
}
const normal=fullFixture('?q=private#private')
normal.api.view('radio',routes.radio);normal.api.view('radio',routes.radio)
normal.api.event('share',{query:'private'})
normal.goto('top');normal.goto('radio')
assert.deepEqual(normal.events().map(e=>e[0]),['page_view','share','page_view','page_view'])
assert.deepEqual(normal.events().map(e=>e[1].content_id),['radio','radio','top','radio'])
assert.equal(normal.appended.length,1)
assert(!JSON.stringify(normal.events()).includes('private'))
assert(normal.events().every(e=>e[1].page_location===base+routes[e[1].content_id].path&&e[1].site_id==='kikizake_university'))
for(const pref of ['pending','denied']){const f=fullFixture('',storage(),pref);f.goto('radio');f.noSend()}
for(const path of ['404.html','not-allowed/']){const f=fullFixture('',storage(),'granted',path);f.api.view('radio',routes.radio);f.noSend()}
console.log('MINA actual bridge OK',persistent,'persistent preview exclusions, consent / 404 / route gates, no network')
