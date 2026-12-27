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
// Attach the iframe with its final URL so closing it never adds a blank history entry.
frame.remove()
const compact=matchMedia('(max-width:800px), (pointer:coarse)')
const preview=$('#preview')
let timeout
function preferPictures(){
  return compact.matches || navigator.connection?.saveData
}
function labelScene(){
  const title=frame.title
  const light=preferPictures()
  document.body.classList.toggle('pictures',!!light)
  $('#open').firstChild.textContent=light?'模型图 ':title+' '
  set('.shot span',light?'查看两张模型图 ↗':'▷　查看'+title)
  $('.shot').setAttribute('aria-label',light?'查看两张模型图':'打开'+title+'演示')
}
compact.addEventListener('change',labelScene)
labelScene()
function stopScene(){
  clearTimeout(timeout)
  busy.hidden=true
  frame.remove()
  frame.removeAttribute('src')
}
function showPictures(reason=''){
  stopScene()
  dialog.setAttribute('aria-label',frame.title+'模型图')
  preview.hidden=false
  if(!preview.querySelector('figure'))preview.append($('#pictures').content.cloneNode(true))
  set('#reason',reason)
  preview.scrollTop=0
}
function hardware3D(){
  const gl=document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true})
  if(!gl)return false
  // Some browsers still return a software context even with the performance flag.
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const renderer=gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return !/swiftshader|llvmpipe|software rasterizer|microsoft basic render/i.test(renderer)
}
function toggleScene(){
  if(location.hash==='#simulation'){
    if(dialog.open)return
    preview.hidden=true
    dialog.setAttribute('aria-label',frame.title+'交互演示')
    dialog.showModal()
    if(preferPictures())return showPictures()
    if(!hardware3D())return showPictures('当前浏览器未启用三维硬件加速，已切换到模型图。')
    busy.hidden=false
    timeout=setTimeout(()=>showPictures('三维场景加载超时，已切换到模型图。'),45000)
    frame.src='simulation.html?v=m1227'
    busy.before(frame)
  }else if(dialog.open)dialog.close()
}
$('#skip3d').onclick=()=>showPictures()
frame.addEventListener('scene-ready',()=>{
  clearTimeout(timeout)
  busy.hidden=true
})
frame.addEventListener('scene-error',()=>showPictures('无法启动三维渲染，已切换到模型图。'))
frame.onload=()=>{
  if(!dialog.open||!frame.hasAttribute('src'))return
  if(location.protocol==='file:'){
    clearTimeout(timeout)
    busy.hidden=true
    return
  }
  if(!frame.contentDocument?.querySelector('#quality'))return showPictures('三维场景未能载入，已切换到模型图。')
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
dialog.onclose=stopScene
addEventListener('hashchange',toggleScene)
toggleScene()

function analysisFailed(){
  $('#analysis-state').innerHTML='分析数据未能载入。<button type="button">重新加载</button>'
  $('#analysis-state button').onclick=()=>location.reload()
}
document.addEventListener('DOMContentLoaded',()=>{
  if(typeof data==='undefined')return analysisFailed()
  const script=document.createElement('script')
  script.src='analysis.js?v=m1227'
  script.onerror=analysisFailed
  script.onload=()=>{
    if(!$('#stats table, #annual .track'))return analysisFailed()
    $('#analysis-state').remove()
    $('#download').disabled=false
  }
  document.head.append(script)
})
