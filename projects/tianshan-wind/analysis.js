const {d,lock,rec}=data
const names=['原阵列','逆时针 20°','逆时针 10°'],colors=['#8798ad','#c57827','#00776f']
let period=1,condition=0
function update(){
 const r=rec[period],total=r.sums[condition],gains=total.map(v=>pct(v,total[0])),[k,o]=lock.scenarios[condition]
 set('#condition',r.year+' 年 · '+r.n.toLocaleString('en-US')+' 小时 · k = '+fix(k,3)+' · 风向偏差 '+signed(o,0)+'°')
 $('#plain').setAttribute('aria-pressed',condition===0);$('#shift').setAttribute('aria-pressed',condition===2)
 $('#annual').innerHTML=total.map((v,i)=>'<div><div class="between"><span>'+names[i]+'</span><span><b>'+fix(v)+'</b> GWh <em class="'+(i?negative(gains[i]):'tiny')+'">'+(i?signed(gains[i])+'%':'基准')+'</em></span></div><div class="track"><i style="width:'+v*2+'%;background:'+colors[i]+'"></i></div></div>').join('')
 const gap=total[2]-total[1]
 $('#takeaway').className='pad'+(gains[1]<0?' warn':'')
 set('#takeaway','与原阵列相比，20° 方案'+(gains[1]>=0?'多':'少')+'发 '+fix(Math.abs(total[1]-total[0]))+' GWh，10° 方案多发 '+fix(total[2]-total[0])+' GWh。该情景下，'+(gap>=0?'10°':'20°')+' 方案发电量最高。')
 let s='<span>k</span><b>−5°</b><b>0°</b><b>+5°</b>'
 for(const i of [3,0,6]){
  s+='<b>'+fix(lock.scenarios[i][0],3)+'</b>'
  for(const j of [i+1,i,i+2]){
   const v=r.sums[j],a=pct(v[1],v[0]),b=pct(v[2],v[0])
   s+='<button data-id="'+j+'" aria-label="k '+lock.scenarios[j][0]+'，来向偏差 '+lock.scenarios[j][1]+' 度，20度增幅 '+signed(a)+'%，10度增幅 '+signed(b)+'%" aria-pressed="'+(j===condition)+'"><b class="'+(a<0?'negative':'')+'">'+signed(a)+'%</b><b>'+signed(b)+'%</b></button>'
  }
 }
 $('#matrix').innerHTML=s
 all('[data-id]').forEach(b=>b.onclick=()=>{condition=+b.dataset.id;update();$('#matrix [aria-pressed=true]').focus({preventScroll:true})})
 set('#floor',r.year+' 年，20° 方案的最低增幅为 '+signed(r.floor[0])+'%，10° 方案为 '+signed(r.floor[1])+'%。')
 const months=r.months[condition],max=Math.ceil(Math.max(...months.flat()))
 let chart=''
 for(const n of [0,max/2,max])chart+='<text x="26" text-anchor="end" y="'+(167-144*n/max)+'">'+n+'</text><path d="M33 '+(162-144*n/max)+'H605" stroke="#d7e3e8"/>'
 const monthCaption=j=>j+1+' 月　'+months[j].map((v,i)=>names[i]+' '+fix(v)).join('　')+' GWh'
 months.forEach((m,j)=>{
  const x=40+j*47
  chart+='<g data-m="'+j+'" tabindex="0" role="button" aria-label="'+monthCaption(j)+'"><rect x="'+(x-4)+'" y="14" width="46" height="183" fill="transparent"/>'+m.map((v,k)=>'<rect x="'+(x+k*12)+'" y="'+(162-144*v/max)+'" width="10.5" height="'+(144*v/max)+'" fill="'+colors[k]+'" rx="1.5"/>').join('')+'<text x="'+(x+17)+'" text-anchor="middle" y="187">'+(j+1)+'</text></g>'
 })
 $('#bars').innerHTML=chart
 set('#month','选择月份，查看三套方案的模拟发电量。')
 all('[data-m]').forEach(g=>{g.onclick=g.onfocus=g.onpointerenter=()=>set('#month',monthCaption(+g.dataset.m))})
 table('#history',['年份','用途','转 20°','转 10°'],rec.map(r=>[r.year,r.year>=2024?'诊断':'复核',...r.floor.map(v=>'<b class="'+negative(v)+'">'+signed(v)+'%</b>')]),period)
}
function map(plan){
 press('[data-plan]','plan',plan)
 const project=(x,z)=>[210+x*6.85,103+z*6.85]
 const positions=d.candidates[[0,lock.best,lock.robust][plan]]
 let html='<rect rx="10" width="420" height="208" fill="#f2f6f7"/>'
 for(let x=10;x<420;x+=25)html+='<path stroke="#e3ebef" d="M'+x+' 0v208"/>'
 for(let y=3;y<208;y+=25)html+='<path stroke="#e3ebef" d="M0 '+y+'h420"/>'
 html+='<circle cx="210" cy="103" r="91" fill="none" stroke="#95acbb" stroke-dasharray="2 4"/><path d="M138 48H282 M138 103H282 M138 158H282" stroke="#8e9daa" stroke-dasharray="4 3"/><text x="31" y="23" text-anchor="middle">N</text><path d="M31 31l7 25-7-6-7 6z" fill="#304962"/>'
 for(const [i,p] of positions.entries()){
  const [x,y]=project(p.x,p.z)
  if(i%4!==3){const b=positions[i+1],q=project(b.x,b.z);html+='<path d="M'+x+' '+y+'L'+q[0]+' '+q[1]+'" stroke="'+colors[plan]+'" stroke-width="2.3"/>'}
 }
 for(const p of positions){
  const [x,y]=project(p.x,p.z)
  html+='<circle cx="'+x+'" cy="'+y+'" r="6.3" fill="'+colors[plan]+'" stroke="white" stroke-width="2"><title>东 '+fix(p.x*80,1)+' m，北 '+fix(-p.z*80,1)+' m，海拔 '+fix(p.elev,1)+' m</title></circle>'
 }
 $('#map').innerHTML=html+'<path d="M344 181v5h42.81v-5" stroke="#324454" fill="none"/><text x="365" y="175" text-anchor="middle">500 m</text><text x="15" y="187">'+names[plan]+'</text>'
}
function curve(){
 const arr=d.bearings.map((a,i)=>[a>=90?a-180:a,lock.nominal[i],lock.low[i]]).sort((a,b)=>a[0]-b[0])
 const lo=Math.floor(Math.min(...lock.low)/10)*10,hi=Math.ceil(Math.max(...lock.nominal)/10)*10
 const x=a=>58+(a+90)*484/175, y=z=>225-188*(z-lo)/(hi-lo)
 let html=''
 for(let p=lo;p<=hi;p+=10)html+='<text x="43" y="'+(y(p)+5)+'" text-anchor="end">'+p+'%</text><path d="M51 '+y(p)+'H550" stroke="'+(p===0?'#95a5b3':'#e0e7ed')+'"/>'
 for(let a=-90;a<=85;a+=30)html+='<text x="'+x(a)+'" y="253" text-anchor="middle">'+a+'°</text>'
 for(const i of [1,2]){
  const coords=arr.map(r=>x(r[0])+','+y(r[i])).join(' ')
  html+='<polyline fill="none" points="'+coords+'" stroke="'+colors[i]+'" stroke-width="2.8" stroke-linejoin="round"/>'
  const sel=arr.find(r=>r[0]===(i===1?-20:-10))
  html+='<circle cx="'+x(sel[0])+'" cy="'+y(sel[i])+'" r="5.4" fill="'+colors[i]+'" stroke="#fff" stroke-width="2"/><text fill="'+colors[i]+'" x="'+(x(sel[0])+(i===1?-8:10))+'" text-anchor="'+(i===1?'end':'start')+'" y="'+(y(sel[i])-12)+'">'+sel[0]+'°</text>'
 }
 $('#scan').innerHTML=html
}
function cross(){
 const year=+$('#crossyear').value,m=d.matrix[year-2021],h=+$('#elevation').value
 table('#cross',['同一来流','矩形阵列','沿梁布置','沿梁减矩形'],m.map((r,i)=>[i?'木垒':'达坂城',fix(r[0][h]),fix(r[1][h]),signed(r[1][h]-r[0][h])]))
 set('#crossReading','以 '+year+' 年达坂城的风况为例，在相同来流条件下，沿梁布置比矩形阵列多发 '+fix(m[0][1][h]-m[0][0][h])+' GWh。同一列的差异反映两地风况的影响。排除高差后，机间距与占地范围仍有差异。')
}
$('#year').onchange=e=>{period=+e.target.value;update()}
$('#plain').onclick=()=>{condition=0;update()}
$('#shift').onclick=()=>{condition=2;update()}
$('#crossyear').onchange=$('#elevation').onchange=cross
$('#download').onclick=()=>save('backtest.csv')
$('#angles').onclick=()=>save('selection.csv')
$('#pos').onclick=()=>save('locked-positions.csv')
all('[data-plan]').forEach(b=>b.onclick=()=>map(+b.dataset.plan))
update();map(2);curve();cross()
