const {metrics:M,normal,hot,model}=data
let stress=false,which=2,index=0,rows=normal,points=[],sorted=[]
const vars=['气温 · °C','排汽真空 · cmHg','大气压力 · mbar','相对湿度 · %']
const labels=['线性回归','树模型 · 无真空','树模型 · 四变量']
$('#fields').innerHTML=vars.map((v,i)=>'<label>'+v+'<input type="number" step=".01" min="'+M.lower[i]+'" max="'+M.upper[i]+'"></label>').join('')
const inputs=all('#fields input')
// 散点逐个叠色，保留密度。坐标轴和选中标记仍用 SVG，切换模型时复用画布。
const scatter=$('#scatter')
scatter.innerHTML='<g id="axes"></g><foreignObject width="620" height="312"><canvas width="1240" height="624" style="display:block;width:100%;height:100%"></canvas></foreignObject><circle id="dot" fill="#ee6d2d" stroke="white" stroke-width="2.2" r="6.6"/>'
const ctx=$('#scatter canvas').getContext('2d')
ctx.scale(2,2)
ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--brand').trim()
ctx.globalAlpha=.38
function predict(a){
 let y=model.base
 for(const tree of model.trees){
  let n=tree[0]
  while(n.length>1)n=tree[Math.fround(a[n[0]])<=n[1]?n[2]:n[3]]
  y+=n[0]
 }
 return y
}
function render(){
 rows=stress?hot:normal
 press('[data-set]','set',+stress)
 set('#npoints',rows.length.toLocaleString('en-US')+' 条记录 · 功率对照')
 const values=stress?M.stress:M.stats
 table('#stats',['模型','MAE / MW','RMSE / MW','R²'],values.map((r,i)=>[labels[i],fix(r.mae),fix(r.rmse),fix(r.r2,3)]),which)
 const a=values[which]
 $('#reading').className='pad'+(stress?' warn':'')
 set('#reading',(stress?'训练样本的气温均低于 30 °C。':'训练集与测试集按气温分组，读数互不重叠。')+'平均绝对误差为 '+fix(a.mae)+' MW，90% 的绝对误差不超过 '+fix(a.p90)+' MW。')
 set('#effect','在'+(stress?'高温':'常规')+'测试中，将排汽真空纳入模型后，平均绝对误差由 '+fix(values[1].mae)+' 降至 '+fix(values[2].mae)+' MW。两组树模型采用相同的数据划分和训练参数。误差变化只反映估计精度，与机组实际发电量的增减无关。')
 const domain=rows.flatMap(r=>[r[5],r[6+which]]),step=stress?10:20
 const a0=Math.floor(Math.min(...domain)/step)*step,a1=Math.ceil(Math.max(...domain)/step)*step
 const x=v=>53+543*(v-a0)/(a1-a0),y=v=>263-234*(v-a0)/(a1-a0)
 let s='<text x="7" y="14">估计 / MW</text><text x="505" y="309">实测 / MW</text>'
 for(let v=a0;v<=a1;v+=step)s+='<path d="M53 '+y(v)+'H596 M'+x(v)+' 29V263" stroke="#e3eaf1"/><text x="43" y="'+(y(v)+4)+'" text-anchor="end">'+v+'</text><text x="'+x(v)+'" y="284" text-anchor="middle">'+v+'</text>'
 s+='<path d="M53 263L596 29" stroke="#68849a" stroke-dasharray="5 4" stroke-width="1.6"/>'
 points=rows.map(r=>[x(r[5]),y(r[6+which])])
 $('#axes').innerHTML=s
 ctx.clearRect(0,0,620,312)
 for(const [a,b] of points){
  ctx.beginPath();ctx.arc(a,b,2.25,0,2*Math.PI);ctx.fill()
 }
 sorted=order()
 loadRow(sorted[Math.floor(rows.length/2)])
}
function order(){return rows.map((r,i)=>i).sort((a,b)=>Math.abs(rows[a][6+which]-rows[a][5])-Math.abs(rows[b][6+which]-rows[b][5]))}
function loadRow(i){
 index=i
 const r=rows[i],editable=!stress&&which===2
 const dot=$('#dot');dot.setAttribute('cx',points[i][0]);dot.setAttribute('cy',points[i][1])
 inputs.forEach((el,j)=>{el.value=r[j+1];el.disabled=!editable})
 $('#restore').hidden=!editable
 set('#inputHint',editable?'修改读数可试算其他工况。':'仅常规测试集的四变量树模型支持试算。')
 update()
}
function update(){
 const r=rows[index],v=inputs.map(el=>el.valueAsNumber)
 const changed=v.some((x,j)=>x!==r[j+1])
 set('#row',(changed?'自定义工况，基于':'原始记录')+' Sheet1 第 '+r[0]+' 行')
 const bad=v.findIndex((x,j)=>!Number.isFinite(x)||x<M.lower[j]||x>M.upper[j])
 if(changed&&bad!==-1){
  $('#result').innerHTML='<div class="pad warn panel">'+vars[bad]+' 的训练范围为 '+M.lower[bad]+' 至 '+M.upper[bad]+'，请在范围内输入。</div>'
  set('#caution','');$('#peers').innerHTML='';return
 }
 const run=!stress&&which===2,estimate=run?predict(v):r[6+which]
 const gap=estimate-r[5]
 const block=(title,n,color='')=>'<div class="tiny">'+title+'<b class="big '+color+'">'+n+'</b></div>'
 $('#result').innerHTML='<div class="digits">'+block('估计 / MW',fix(estimate),'accent')+(changed?'':block('实测 / MW',fix(r[5]))+block('误差 / MW',signed(gap),Math.abs(gap)>M.interval?'bad':''))+'</div>'+
 '<div class="pad">'+(run?'参考误差带为 <b>'+fix(estimate-M.interval)+' 至 '+fix(estimate+M.interval)+' MW</b>。'+(changed?'':Math.abs(gap)<=M.interval?'实测值位于误差带内。':'实测值超出误差带。'):'该估计值来自独立测试样本，未套用常规四变量模型的误差带。')+'</div>'
 if(run){
  // 只维护最近的五条记录，等距时保留训练集顺序。
  const closest=[]
  for(const pt of data.training){
   let d=0
   for(let i=0;i<v.length;i++)d+=((v[i]-pt[i+1])/data.scales[i])**2
   if(closest.length===5&&d>=closest[4].d)continue
   let j=closest.length
   while(j>0&&d<closest[j-1].d)j--
   closest.splice(j,0,{pt,d})
   if(closest.length>5)closest.pop()
  }
  const nearest=closest.map(p=>p.pt)
  const actual=nearest.map(p=>p[5]).sort((x,y)=>x-y)
  $('#peers').innerHTML='<div class="note"><b>相近工况对照</b>　相近的 5 条训练记录中，实测功率中位数为 '+fix(actual[2])+' MW，范围为 '+fix(actual[0])+' 至 '+fix(actual[4])+' MW。'+(!changed&&Math.abs(gap)>M.interval?'建议核查运行日志和仪表。仅凭残差无法诊断故障。':'')+'</div><details><summary style="padding:9px 12px;font-size:13px">查看 5 条对照记录</summary><div id="neighbors" class="scroll" style="margin:0;padding:0"></div></details>'
  table('#neighbors',['原行号','°C','cmHg','mbar','%','MW'],nearest.map(r=>r.map((x,i)=>i?fix(x):x)))
 }else $('#peers').innerHTML=''
 set('#caution',changed?'自定义工况缺少对应实测值，无法计算误差。各项读数均在训练范围内，也可能出现训练集中未覆盖的组合。':(v[3]>100?'原表相对湿度略高于 100%，需核实原始读数。':'')+'图中高亮点对应本条记录。误差按估计值减实测值计算。')
}
scatter.onclick=e=>{
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(scatter.getScreenCTM().inverse())
 let min=Infinity,k=0
 points.forEach(([x,y],i)=>{const distance=(p.x-x)**2+(p.y-y)**2;if(distance<min){min=distance;k=i}})
 loadRow(k)
}
inputs.forEach(el=>el.oninput=update)
$('#restore').onclick=()=>loadRow(index)
$('#median').onclick=()=>loadRow(sorted[Math.floor(rows.length/2)])
$('#worst').onclick=()=>loadRow(sorted.at(-1))
$('#next').onclick=()=>loadRow((index+1)%rows.length)
all('[data-set]').forEach(b=>b.onclick=()=>{stress=!!+b.dataset.set;render()})
$('#algorithm').onchange=e=>{which=+e.target.value;render()}
$('#download').onclick=()=>save(stress?'hot.csv':'test.csv')
table('#stress',['四变量树模型','MAE / MW','平均偏差 / MW','R²'],[M.stats[2],M.stress[2]].map((r,i)=>[i?'高温外推':'常规留出',fix(r.mae),signed(r.bias),fix(r.r2,3)]))
render()
