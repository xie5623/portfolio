const $=s=>document.querySelector(s)
const pages=[
 ['func','气动函数查询','由任一已知量反查马赫数、速度系数及八个气动、流量和冲量函数。','M2 3v18h20 M4 17C10 16 11 6 21 5 M4 6c6 1 8 10 17 11'],
 ['pm','普朗特–迈耶函数','查询普朗特–迈耶角、马赫数与速度系数，计算等熵膨胀前后的状态。','M2 4h8l12 14M10 4 5 21M10 4l1 17M10 4l6 17'],
 ['shock','斜激波计算','计算强、弱激波解及波后参数，判断斜激波能否附着。','M2 18h20M3 18 19 9M3 18 14 2M2 7h5M5 5l2 2-2 2'],
 ['duct','范诺管流','求解等截面绝热管内的摩擦流动与临界参数。','M2 6h20M2 18h20M4 6l2-3M10 6l2-3M16 6l2-3M5 12h14m-3-3 3 3-3 3'],
 ['cone','锥形流场','积分 Taylor–Maccoll 方程，求解圆锥激波角与锥面状态。','M3 12 18 3a4 9 0 1 1 0 18L3 12Zm0 0h18 M18 3a4 9 0 0 0 0 18'],
 ['waves','同侧激波相交','分析同侧斜激波的附体条件、交汇波系及滑流线两侧状态。','M2 16 21 4M2 8l19 12M6 21 18 2'],
 ['jet','超声速平面射流','根据出口与大气的压差判定射流波系，计算首波后的流动参数。','M2 4v16M3 11l17-7M3 11l17 8M2 15l18-7M2 8l18 7']
]
const modes=[
 ['马赫数　Ma','速度系数　λ','静压比　π','静温比　τ','密度比　ε','流量函数　q','流量函数　y','冲量函数　z','冲量函数　f','冲量函数　r'],
 ['马赫数　Ma','速度系数　λ','普朗特–迈耶角　ν','等熵膨胀　Δν'],
 ['弱激波解','强激波解'],['马赫数　Ma','速度系数　λ','临界折合长度　4fL*/D','临界管长　L*'],
 [],['连续折转','独立入射配平'],[]
]
const form=$('#form'),kInput=$('#k'),go=$('#go'),statusText=$('#status')
// Representative results from the v2.2.1 solver for the seven default examples, k = 1.40.
const examples=[
  ['速度系数　λ','1.63299'],['膨胀角　ν (°)','26.37976'],['激波角　β (°)','39.31393'],
  ['临界折合长度　4fL*/D','0.30500'],['激波角　β (°)','37.79594'],
  ['滑流线倾角　θ₄','15.01780°'],['首波后马赫数　Ma₂','2.44359']
]
const sizeNotice='首次计算或自检需加载约 17 MB。建议在电脑上查看完整曲线与参数表。'
const preview=matchMedia('(max-width:820px),(pointer:coarse)').matches || navigator.connection?.saveData
const cache=new Map()
let worker, page, mode, pick, chartIndex, serial=0, result, clipboard, checking=false, loading=false
function options(select,names,value){
  select.replaceChildren(...names.map((name,i)=>new Option(name,i)))
  select.value=value
}
function message(text,bad=false){
  statusText.textContent=text
  statusText.classList.toggle('error',bad)
}
function fields(){
  const root=$('#fields')
  root.replaceChildren()
  if(modes[page].length){
    const title=page===2?'激波分支':page===5?'计算模型':'已知参数'
    root.innerHTML='<label>'+title+'<select id="mode"></select></label>'
    options($('#mode'),modes[page],mode)
    $('#mode').onchange=e=>{mode=Number(e.target.value);pick=0;chartIndex=0;fields();calculate()}
  }
  function input(name,label,value,unit=''){
    const field=document.createElement('label')
    field.textContent=label+(unit?' ('+unit+')':'')
    const el=document.createElement('input')
    Object.assign(el,{name,defaultValue:value,inputMode:'decimal',autocomplete:'off'})
    el.dataset.label=label
    field.append(el)
    root.append(field)
  }
  if(page===0)input('val','输入值　'+modes[0][mode].split('　')[1],['2.0','1.5','0.3','0.6','0.4','0.6','2.5','2.2','1.1','0.4'][mode])
  if(page===1){
    input('val',mode===3?'起始马赫数　Ma₁':modes[1][mode],['2.0','1.5','26.3798','2.0'][mode],mode===2?'°':'')
    if(mode===3)input('angle','膨胀增量　Δν','20','°')
  }
  if([2,4,5,6].includes(page))input('ma',page===6?'出口马赫数　Maₑ':'来流马赫数　Ma₁',page===5?'2.4':'2.0')
  if(page===2||page===4)input('angle',page===2?'折转角　θ':'半锥角　θc',page===2?'10':'20','°')
  if(page===3){
    input('val',modes[3][mode],['2.0','1.5','0.305','90'][mode],mode===3?'mm':'')
    if(mode!==3)input('length','沿程管长　L','80','mm')
    input('diam','管径　D','25','mm')
    input('fric','范宁摩擦系数　f','0.02')
  }
  if(page===5){
    input('a',mode?'A 路折转角　θ₁':'第一折转角　θ₁','5','°')
    input('b',mode?'B 路折转角　θ₂':'第二折转角　θ₂','10','°')
  }
  if(page===6){
    input('pe','出口静压　pₑ','200000','Pa')
    input('pa','大气压强　pₐ','100000','Pa')
    input('h','喷口高度　h','10','mm')
  }
  hint()
}
function hint(){
  const k=Number(kInput.value)
  const range=['0 ≤ Ma ≤ 10000','0 ≤ λ ≤ √((k+1)/(k−1))','0 < π ≤ 1','0 < τ ≤ 1','0 < ε ≤ 1','0 ≤ q ≤ 1','y ≥ 0','z ≥ 2','0 ≤ f ≤ 2C','0 < r ≤ 1']
  if(k>=1.05 && k<=1.7){
    range[1]='0 ≤ λ ≤ '+Math.sqrt((k+1)/(k-1)).toPrecision(9)
    range[8]='0 ≤ f ≤ '+(2*(2/(k+1))**(1/(k-1))).toPrecision(8)
  }
  $('#hint').textContent=['取值范围　'+range[mode],'Ma ≥ 1，膨胀角应小于当前 k 下的极限值。','来流 Ma₁ > 1。折转角为零时，弱解为马赫波，强解为正激波。',mode===3?'临界管长对应出口达到声速。':'仅查单点时可留空管长。沿程分布使用范宁摩擦系数。','来流 Ma₁ > 1。半锥角从 3° 起算，采用附体弱解。',mode?'两角相对原始来流，同号且不相等。':'两次折转均相对各自的上游流向，同号为同侧。','出口 Maₑ > 1。两项压强均为绝对压强。'][page]
}
function clear(){
  serial++
  result=null
  $('#detailHint').hidden=true
  $('#detail').close()
  $('#copy').disabled=true
  $('#copy').textContent='复制结果'
  for(const el of ['#tabs','#data','#legend','#note','#plot'])$(el).replaceChildren()
  for(const el of ['#branch','#tag','.readout','#tip'])$(el).hidden=true
  go.disabled=loading
  go.textContent=loading?'载入计算环境…':worker?'开始计算　→':'加载并计算　→'
  $('.right').hidden=!worker && (preview||!loading)
}
function dirty(e){
  if(e.target.tagName!=='INPUT')return
  clear()
  hint()
  pick=0
  if(!loading)message(worker?'参数已更改，按回车或点击开始计算。':sizeNotice)
}
let submitted
function calculate(){
  clear()
  hint()
  if(!worker){
    if(!loading)message(sizeNotice)
    if(mode===0 && [...form.elements].every(el=>el.tagName!=='INPUT'||el.value===el.defaultValue)){
      $('#key').textContent='示例结果 · '+examples[page][0]
      $('#figure').textContent=examples[page][1]
      $('.readout').hidden=false
    }
    return
  }
  const params={},labels={}
  const pointOnly=page===3 && mode!==3 && !form.querySelector('[name="length"]').value.trim()
  for(const input of document.querySelectorAll('#fields input')){
    if(pointOnly && ['length','diam','fric'].includes(input.name))continue
    params[input.name]=input.value
    labels[input.name]=input.dataset.label
  }
  go.disabled=true
  go.textContent='正在求解…'
  message(page===4?'正在积分求解锥形流场…':'正在计算…')
  worker.postMessage({id:serial,page,mode,pick,k:kInput.value,params,labels})
}
function number(v,n=6){
  if(v==null)return '—'
  if(typeof v!=='number')return v
  return Math.abs(v)>=1e5 || (v!==0 && Math.abs(v)<1e-4)?v.toExponential(n-1):v.toFixed(n)
}
const detail=$('#detail')
$('#detail button').onclick=()=>detail.close()
function explain(index){
  const [name,symbol,value]=result.rows[index]
  $('#parameterTitle').textContent=name+' '+symbol+' = '+number(value)
  const labels=['物理意义','公式来源','计算公式','本次代入','求解方法']
  $('#explain').replaceChildren(...result.details[index].map((text,i)=>{
    const section=document.createElement('section')
    const title=document.createElement('h3')
    title.textContent=labels[i]
    const line=document.createElement('p')
    // The solver emits only numeric substitutions and fixed formula markup.
    line.innerHTML=text
    section.append(title,line)
    return section
  }))
  detail.showModal()
  detail.scrollTop=0
}
function table(){
  if(!result)return
  $('#detailHint').hidden=!result.details
  const wide=!result.headers.length && $('#data').clientWidth>=560
  const head=result.headers.length?result.headers:['参数','符号','数值']
  const split=Math.ceil(result.rows.length/2)
  const rows=wide?result.rows.slice(0,split).map((row,i)=>[...row,...(result.rows[i+split]||[])]):result.rows
  const t=document.createElement('table')
  for(const [i,row] of [wide?[...head,...head]:head,...rows].entries()){
    const tr=t.insertRow()
    row.forEach((value,j)=>{
      const cell=document.createElement(i?'td':'th')
      if(result.headers.length?j>0:j%3===2)cell.className='num'
      cell.textContent=number(value)
      if(i && result.details){
        const index=i-1+(j>=3?split:0)
        const button=document.createElement('button')
        button.type='button'
        button.className='parameter'
        button.textContent=cell.textContent
        button.tabIndex=j%3===0?0:-1
        button.setAttribute('aria-label','查看'+result.rows[index][0]+'的计算过程')
        button.onclick=()=>explain(index)
        cell.replaceChildren(button)
      }
      tr.append(cell)
    })
  }
  $('#data').replaceChildren(t)
  clipboard=[head,...result.rows].map(r=>r.map(v=>v??'—').join('\t')).join('\n')
}
function graph(i){
  chartIndex=i
  Array.from($('#tabs').children).forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
  drawPlot(result.plots[i])
}
function display(data){
  if(data.id==='check'){
    checking=false
    $('#report pre').textContent=data.log||data.error
    return
  }
  if(data.id!==serial)return
  go.disabled=false
  go.textContent='开始计算　→'
  if(data.error){message(data.error,true);return}
  result=data
  message('')
  pick=data.pick
  $('#copy').disabled=false
  $('#tag').hidden=false
  $('#tag').textContent=data.tag
  $('#branch').hidden=data.branches.length<2
  options($('#branch'),data.branches,pick)
  $('#note').textContent=data.note
  const row=data.rows[[mode===0?1:0,mode<2?2:mode===3?1:0,0,mode<2?2:0,0,0,2][page]]
  $('.readout').hidden=false
  $('#key').textContent=page===5?'滑流线倾角　θ₄':row[0]+'　'+row[1]
  $('#figure').textContent=page===5?number(data.rows[3][4],5)+'°':number(row[2],5)
  table()
  if(data.plots.length>1)data.plots.forEach((plot,i)=>{
    const button=document.createElement('button')
    button.textContent=plot.title
    button.onclick=()=>graph(i)
    $('#tabs').append(button)
  })
  graph(Math.min(chartIndex,data.plots.length-1))
  if(submitted===data.id){
    const card=$('.readout')
    if(card.getBoundingClientRect().bottom>innerHeight)
      card.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
  }
}
function selectPage(){
  const index=pages.findIndex(p=>p[0]===location.hash.slice(1))
  const next=Math.max(index,0)
  if(page===next)return
  if(page!=null)cache.set(page,{mode,pick,chartIndex,values:[...document.querySelectorAll('#fields input')].map(el=>el.value)})
  page=next
  const saved=cache.get(page)
  mode=saved?.mode??0
  pick=saved?.pick??0
  chartIndex=saved?.chartIndex??0
  $('#title').textContent=pages[page][1]
  document.title=pages[page][1]+' · 气体动力学计算系统'
  $('#desc').textContent=pages[page][2]
  $('#plot-title').textContent=page>=5?'波系分析':'特性曲线'
  $('#choose').value=page
  document.querySelectorAll('nav a').forEach((a,i)=>i===page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
  fields()
  if(saved)document.querySelectorAll('#fields input').forEach((el,i)=>el.value=saved.values[i])
  calculate()
}
function selfTest(){
  if(!worker)return start(true)
  $('#report').showModal()
  if(checking)return
  checking=true
  $('#report pre').textContent='正在运行桌面版的自检脚本…'
  worker.postMessage({id:'check',check:true})
}
function failure(){
  worker?.terminate()
  worker=null
  loading=false
  checking=false
  clear()
  go.textContent='重新加载并计算'
  message('计算环境加载失败，请检查网络后重试，或在电脑上使用 Windows 版。',true)
  if($('#report').open)$('#report pre').textContent=statusText.textContent
}
async function start(test=false){
  if(loading)return
  loading=true
  calculate()
  go.setAttribute('aria-busy','true')
  $('#check').disabled=$('#test-mobile').disabled=true
  message('正在加载约 17 MB 的计算环境，可继续修改参数。')
  try{worker=await createSolver()}
  catch{failure()}
  finally{
    loading=false
    go.removeAttribute('aria-busy')
    $('#check').disabled=$('#test-mobile').disabled=false
  }
  if(!worker)return
  worker.onmessage=e=>display(e.data)
  worker.onerror=failure
  calculate()
  if(test)selfTest()
}
pages.forEach(([id,name,desc,path],i)=>{
  const group={0:'基础查询',2:'流动计算',5:'波系分析'}[i]
  if(group)$('#modules').insertAdjacentHTML('beforeend','<h3>'+group+'</h3>')
  $('#modules').insertAdjacentHTML('beforeend','<a href="#'+id+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+name+'</a>')
})
options($('#choose'),pages.map(p=>p[1]),0)
$('#choose').onchange=e=>location.hash=pages[e.target.value][0]
addEventListener('hashchange',selectPage)
form.onsubmit=async e=>{
  e.preventDefault()
  const mobile=matchMedia('(max-width:820px)').matches
  if(mobile && document.activeElement instanceof HTMLInputElement)document.activeElement.blur()
  if(worker)calculate()
  else await start()
  if(mobile)submitted=serial
}
form.oninput=kInput.oninput=dirty
$('#reset').onclick=()=>{mode=pick=chartIndex=0;fields();calculate()}
$('#branch').onchange=e=>{pick=Number(e.target.value);calculate()}
$('#check').onclick=$('#test-mobile').onclick=selfTest
$('#report button').onclick=()=>$('#report').close()
$('#copy').onclick=async()=>{
  const text=pages[page][1]+'　k = '+kInput.value+'　'+result.tag+'\n'+clipboard
  try{await navigator.clipboard.writeText(text);$('#copy').textContent='已复制'}
  catch{const r=document.createRange();r.selectNodeContents($('#data'));getSelection().removeAllRanges();getSelection().addRange(r);$('#copy').textContent='已选中，请手动复制'}
}
addEventListener('keydown',e=>{if(worker&&e.key==='F5'&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();calculate()}})
new ResizeObserver(()=>{if(result){table();graph(chartIndex)}}).observe($('#chart'))
for(let i=0;i<13;i++)$('.readout svg').insertAdjacentHTML('beforeend','<path stroke="#6cb6c1" opacity=".36" fill="none" d="M0 '+(55+i*2)+'C110 '+(68+i*2)+' 167 '+(-40+i*6)+' 300 '+(21+i*4)+'"/>')
selectPage()
if(!preview)start()
