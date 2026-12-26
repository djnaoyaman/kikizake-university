(()=>{
const edition=new URLSearchParams(location.search).get('sleeve')
if(!['a','b','c'].includes(edition))return
const css=document.createElement('link')
css.rel='stylesheet';css.href='essays/art/sleeves.css?v=2';document.head.append(css)
document.addEventListener('DOMContentLoaded',()=>{
const list=document.querySelector('#essays .essaydoors')
if(!list)return
const nav=document.createElement('div')
nav.className='sleeveNav'
const labels=['A　写真','B　文字','C　帯']
function set(v){
 document.body.dataset.sleeve=v
 Array.from(nav.children).forEach((el,i)=>el.setAttribute('aria-pressed',String('abc'[i]===v)))
}
labels.forEach((label,i)=>{
 const btn=document.createElement('button');btn.textContent=label
 btn.onclick=()=>{const v='abc'[i];set(v);history.replaceState(history.state,'',location.pathname+'?sleeve='+v)}
 nav.append(btn)
})
list.before(nav)
document.querySelectorAll('.essaydoors').forEach(row=>row.querySelectorAll('.essayPrint').forEach((el,i)=>{
 const img=el.querySelector('img')
 img.src='essays/art/groove-'+(i+1)+'.png';img.width=img.height=1024
 img.alt=['田畑を流れる川と重なる二つの地図','レコードの溝と蛇の目の唎き猪口','車の足元に差す光と水の揺らぎ'][i]
 el.classList.add('jacket','j'+i)
 const title=['志和と紫波','月桂冠の前に','大五郎の帰り道'][i]
 const en=['SHIWA<br>SHIWA','BEFORE<br>THE SIP','WATER<br>RIDES HOME'][i]
 const lines=['志和<br>紫波','一曲<br>一献','帰り<br>道'][i]
 el.insertAdjacentHTML('beforeend','<div aria-hidden="true" class="sleeveType"><small>酒の余談　／　KY–00'+(i+1)+'</small><strong>'+en+'</strong><b>'+lines+'</b><em>'+title+'</em><span class="serial">KY–00'+(i+1)+'</span></div>')
}))
set(edition)
})
})()