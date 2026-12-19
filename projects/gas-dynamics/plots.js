// Coordinates and wave angles come from the same solver as the Windows build.
function drawPlot(plot){
  const svg=document.querySelector('#plot'), legend=document.querySelector('#legend'), tip=document.querySelector('#tip')
  const w=Math.max(220,svg.clientWidth), h=svg.clientHeight
  const colors=['#2e6c9e','#1c877a','#c27424','#735ab0','#917154']
  const rad=Math.PI/180
  svg.setAttribute('viewBox','0 0 '+w+' '+h)
  svg.setAttribute('aria-label',plot.title)
  svg.replaceChildren()
  svg.onpointermove=null
  svg.onpointerleave=()=>tip.hidden=true
  tip.hidden=true
  function el(tag,props){
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
    for(const [key,value] of Object.entries(props))node.setAttribute(key,value)
    svg.append(node)
    return node
  }
  function line(x1,y1,x2,y2,stroke='#dce7f1',width=1,dash='none'){
    el('line',{x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-dasharray':dash})
  }
  function path(points,stroke,width=2.4){
    el('polyline',{points:points.join(' '),fill:'none',stroke,'stroke-width':width,'stroke-linejoin':'round'})
  }
  function label(x,y,value,anchor='middle',color='#496685'){
    el('text',{x,y,'text-anchor':anchor,fill:color,'font-size':w<400?10.5:12}).textContent=value
  }
  function key(names){
    legend.replaceChildren()
    names.forEach((name,i)=>{
      const item=document.createElement('span'),swatch=document.createElement('i')
      swatch.style.background=colors[i]
      item.append(swatch,name)
      legend.append(item)
    })
  }
  function fmt(v){return Number(v.toPrecision(5)).toString()}
  function jet(r){
    const equal=r.wave==='无', expansion=r.wave==='膨胀波'
    const repeat=!equal && r.M2>1 && (r.tail??1)>0
    key(equal?['自由边界']:repeat?['自由边界',r.wave,'反射波示意']:['自由边界',r.wave])
    const mid=h*.47,start=w*.17,end=w-10,ratio=equal?0:r.cell/(r.h/2)
    const slope=Math.abs(r.delta)<89?Math.tan(r.delta*rad):0
    let radius=Math.min(h*.18,w*.085)
    if(repeat)radius=Math.max(5,Math.min(radius,(end-start)/Math.max(4.1*ratio,1),(h-58)/2/(1+Math.abs(ratio*slope))))
    const length=Math.min((end-start)*.46,radius*ratio)
    for(const sign of [-1,1]){
      const y=mid+radius*sign
      line(5,y,start,y,'#415d79',6)
      if(equal){line(start,y,end,y,colors[0],2.5);continue}
      if(!repeat || length<.01){
        const x=start+Math.min(length,radius)
        const y1=mid+sign*Math.min((h-60)/2,Math.max(0,radius+Math.min(length,radius)*slope))
        path([[start,y],[x,y1],[end,y1]],colors[0])
        if(expansion){
          for(let n=0;n<8;n++){
            const angle=(r.wave_angle+(r.tail-r.wave_angle)*n/7)*rad
            line(start,y,start+radius*Math.cos(angle),y-sign*radius*Math.sin(angle),colors[1],1.4)
          }
        }else line(start,y,start+length,mid,colors[1],2.5)
        continue
      }
      const amp=Math.min(radius*.57,Math.max(-radius*.58,length*slope))
      const wall=x=>mid+sign*(radius+amp*Math.sin((x-start)*Math.PI/(2*length)))
      path(Array.from({length:Math.ceil(end-start)},(_,i)=>[start+i,wall(start+i)]),colors[0])
      for(let n=0;n<12;n+=2){
        const a=start+n*length
        if(a+length>end)break
        const fan=(n%4===0)===expansion
        for(const offset of fan?[0,.055,.11,.165,.22]:[0]){
          const b=a+length*(1+offset),c=Math.min(a+2*length,end)
          line(a,wall(a),b,mid,n?colors[2]:colors[1],fan?1.2:2.3)
          if(b<c)line(b,mid,c,mid+(wall(a+2*length)-mid)*(c-b)/(a+2*length-b),colors[2],fan?1.2:2.3)
        }
      }
    }
    line(4,mid,end,mid,'#7293ae',1,'5 5')
    label(5,mid-radius-14,'Ma '+fmt(r.Me),'start')
    label(w/2,h-6,'h = '+fmt(r.h)+' mm　·　pe/pa = '+fmt(r.npr)+'　·　波系示意')
  }
  function waves(r){
    const legacy=!!r.roots, sign=r.th1>0?1:-1, x=w*.43,y=h*(sign===1?.56:.44)
    key(['入射激波',legacy?'A 路二次波':'合并激波',legacy?'B 路二次波':'反射波','滑流线'])
    function ray(deg,c,width=2.4,dash){
      const dx=Math.cos(deg*rad),dy=-sign*Math.sin(deg*rad)
      const d=Math.min((dx>0?w-x-14:12-x)/dx,(dy>0?h-y-14:14-y)/(dy||-1e-10))
      line(x,y,x+d*dx,y+d*dy,colors[c],width,dash)
    }
    line(5,y,w-5,y,'#b0c6dc',1,'5 4')
    ray(180+r.region2.beta,0)
    ray(180+r.region3.beta+(legacy?0:Math.abs(r.th1)),0)
    const turn=Math.abs(r.th4)
    function outgoing(end,start,direction,color){
      if(end.kind==='无波')return
      const angle=Math.abs(start.theta)
      if(end.beta!=null)return ray(angle+direction*end.beta,color)
      const a=angle+direction*Math.asin(1/start.Ma)/rad,b=turn+direction*Math.asin(1/end.Ma)/rad
      for(let i=0;i<6;i++)ray(a+(b-a)*i/5,color,1.15)
    }
    if(legacy)outgoing(r.region4a,r.region2,1,1)
    else ray(r.region4a.beta,1)
    outgoing(r.region4b,r.region3,legacy?1:-1,2)
    ray(turn,3,1.8,'5 5')
    label(10,y-sign*32,'Ma₁ = '+fmt(r.Ma1)+' →','start')
    label(w-10,sign>0?14:h-5,'θ₄ = '+fmt(r.th4)+'°','end',colors[3])
  }
  if(plot.diagram)return 'Me' in plot.diagram?jet(plot.diagram):waves(plot.diagram)
  const sets=plot.series.map(([,pts])=>pts.filter(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)))
  key(plot.series.map(([name])=>name))
  const points=sets.flat().concat(plot.points).filter(([x,y])=>Number.isFinite(x)&&Number.isFinite(y))
  if(!points.length){label(w/2,h/2,'没有可绘制的有限值');return}
  const left=w<400?53:64,right=w-22,top=29,bottom=h-45
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  if(Number.isFinite(plot.mark))xs.push(plot.mark)
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys)
  function axis(lo,hi,count){
    const raw=(hi-lo||Math.max(1,Math.abs(lo)))/count
    const unit=10**Math.floor(Math.log10(raw))
    const step=([1,2,2.5,4,5,10].find(n=>n*unit>=raw)||10)*unit
    const start=Math.floor(lo/step),last=Math.max(start+1,Math.ceil(hi/step))
    return {lo:start*step,hi:last*step,ticks:Array.from({length:Math.min(18,last-start+1)},(_,i)=>(start+i)*step)}
  }
  const hor=axis(minX,maxX,w<430?4:7),ver=axis(minY,maxY,5)
  const X=x=>left+(x-hor.lo)/(hor.hi-hor.lo)*(right-left)
  const Y=y=>bottom-(y-ver.lo)/(ver.hi-ver.lo)*(bottom-top)
  const tick=x=>Math.abs(x)>=1e4||x!==0&&Math.abs(x)<.001?x.toExponential(1):Number(x.toPrecision(4)).toString()
  for(const x of hor.ticks){
    line(X(x),top,X(x),bottom,'#d6e3ec',1,'4 3')
    label(X(x),bottom+17,tick(x))
  }
  for(const y of ver.ticks){
    line(left,Y(y),right,Y(y))
    label(left-8,Y(y)+4,tick(y),'end')
  }
  line(left,top,left,bottom,'#99b1c8')
  line(left,bottom,right,bottom,'#99b1c8')
  label(3,14,plot.y,'start')
  label((left+right)/2,h-3,plot.x)
  const dot=(x,y,i)=>el('circle',{cx:X(x),cy:Y(y),r:5,fill:colors[i],stroke:'#fff','stroke-width':2})
  sets.forEach((pts,i)=>path(pts.map(([x,y])=>[X(x),Y(y)]),colors[i]))
  if(Number.isFinite(plot.mark)){
    const m=plot.mark
    line(X(m),top,X(m),bottom,'#305d7a',1.2,'5 4')
    label(Math.min(right-32,Math.max(left+37,X(m))),16,fmt(m),'middle',colors[0])
    if(!plot.points.length)sets.forEach((pts,i)=>{
      const j=pts.findIndex(([x])=>x>=m)
      if(j<0 || !j&&m!==pts[0][0])return
      const [x,y]=pts[j], [a,b]=pts[j-1]||pts[j]
      dot(m,x===a?y:b+(m-a)*(y-b)/(x-a),i)
    })
  }
  plot.points.forEach(([x,y,i])=>dot(x,y,i))
  svg.onpointermove=e=>{
    const rect=svg.getBoundingClientRect(),px=e.clientX-rect.left,py=e.clientY-rect.top
    let best=24**2, found
    sets.forEach((pts,i)=>pts.forEach(([x,y])=>{
      const dist=(X(x)-px)**2+(Y(y)-py)**2
      if(dist<best){found=[plot.series[i][0],x,y];best=dist}
    }))
    tip.hidden=!found
    if(!found)return
    tip.textContent=found[0]+'\n'+plot.x+'  '+fmt(found[1])+'\n'+plot.y+'  '+fmt(found[2])
    tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,px+12))+'px'
    tip.style.top=Math.max(0,py-tip.offsetHeight-12)+'px'
  }
}
