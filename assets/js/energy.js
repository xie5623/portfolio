'use strict'
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const fix=(x,n=2)=>x.toFixed(n),signed=(x,n=2)=>(x>0?'+':'')+fix(x,n)
const set=(s,value)=>$(s).textContent=value
const press=(s,attr,i)=>all(s).forEach(x=>x.setAttribute('aria-pressed',Number(x.dataset[attr])===i))
const negative=x=>x<0?'bad':'good'
const pct=(v,b)=>100*(v/b-1)
function save(name){
  const a=document.createElement('a')
  a.href=name
  a.download=name
  a.click()
}
function table(selector,headers,rows,current=-1){
  $(selector).innerHTML='<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr class="'+(i===current?'current':'')+'">'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
const dialog=$('#scene'),frame=dialog.querySelector('iframe')
const busy=$('#loading3d')
function toggleScene(){
  if(location.hash==='#simulation'){
    if(dialog.open)return
    dialog.showModal()
    busy.hidden=false
    frame.src='simulation.html'
  }else if(dialog.open)dialog.close()
}
frame.onload=()=>{
  if(!dialog.open||!frame.hasAttribute('src'))return
  busy.hidden=true
  frame.contentWindow.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!frame.contentDocument.fullscreenElement&&!frame.contentDocument.querySelector('dialog[open]')&&!frame.contentDocument.querySelector('main.clean,body.panorama')){
      closeScene()
    }
  },true)
}
function closeScene(){
  if(history.state?.showScene)history.back()
  else{
    history.replaceState(null,'',location.pathname+location.search)
    dialog.close()
  }
}
all('[data-show]').forEach(el=>el.addEventListener('click',()=>{
  history.pushState({showScene:true},'','#simulation')
  toggleScene()
}))
$('#back').onclick=closeScene
dialog.oncancel=e=>{e.preventDefault();closeScene()}
dialog.onclose=()=>{frame.removeAttribute('src');busy.hidden=true}
addEventListener('hashchange',toggleScene)
toggleScene()
