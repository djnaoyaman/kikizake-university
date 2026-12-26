// node tools/test_mina.js  外部通信機能も実IDも持たない隔離環境でテストする。
'use strict'
const assert = require('node:assert/strict')
const vm = require('node:vm')
const src = require('node:fs').readFileSync(require('node:path').join(__dirname,'..','mina.js'),'utf8')
const episode = {section:'notes',path:'episodes/035/',index:true}
function setup() {
  const log = [], listeners = [], settings = {}
  const ctx = {
    navigator:{}, URLSearchParams,
    location:new URL('https://djnaoyaman.github.io/kikizake-university/episodes/035/?q=private#private'),
    document:{cookie:'', title:'private',referrer:'private',addEventListener:(_,cb)=>listeners.push(cb)},
    localStorage:{getItem:k=>settings[k]},
    MinaAnalyticsBridge:{verified:true,consent:'granted',allowed:(s,u)=>s==='kikizake_university' && !u.includes('private'),
      track:(name,data)=>log.push([name,data])}
  }
  ctx.window = ctx
  vm.runInNewContext(src,ctx)
  vm.runInNewContext(src,ctx)
  assert.equal(listeners.length,1)
  return {ctx, log, settings, api:ctx.KikiMina, click:selector=>listeners[0]({isTrusted:true,target:{closest:s=>s.includes(selector)}})}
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
