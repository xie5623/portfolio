(() => {
  const get = id => document.getElementById(id);
  const stations = [
    ['风扇', '风扇与分流环', '24 片宽弦风扇叶片围绕进气锥排列。叶片从根部到叶尖既弯曲又扭转，前缘护片单独成形。风扇后方的分流环将内、外涵道分开。', 46, 306],
    ['增压级', '三级增压压气机', '沿内涵道依次经过三排增压动叶，片数为 74、78 和 74。增压级与风扇安装在同一低压转子上，外侧的一圈出口导叶位于外涵道。', 188, 208],
    ['高压压气机', '九级高压压气机', '在入口导叶之后，九排动叶与八排级间静叶沿轴向交替排列。越靠近燃烧室，流道越窄，动叶越短。下方可以看到联接锥轴和各级轮盘。', 562, 123],
    ['燃烧室', '环形燃烧室', '空气从扩压器进入环形燃烧室。火焰筒内外衬上开有多排孔，沿外机匣可以看到分布在圆周上的供油弯管和喷嘴座。', 785, 137],
    ['高压涡轮', '单级高压涡轮', '从火焰筒出口向后，先经过 42 片导向叶，再经过 80 片高压涡轮动叶。高压涡轮盘通过高压轴与九级高压压气机相连。', 895, 165],
    ['低压涡轮', '四级低压涡轮', '下游流道逐渐向外扩张。四级低压涡轮的动叶总数为 596 片，四个轮盘通过锥形支承连接到贯穿核心机的低压长轴。', 1027, 197],
    ['排气段', '后机匣与尾锥', '16 片承力支板跨过环形排气通道，连接内外支承。后方为示意尾锥，便于观察中心体收束的形状。', 1178, 123]
  ];
  const tabstrip = document.querySelector('.stages');
  const pins = get('markers');
  function selectStage(i) {
    const [,title,details] = stations[i];
    get('stage-title').textContent = title;
    get('stage-detail').textContent = details;
    for (const parent of [tabstrip,pins]){
      Array.from(parent.children).forEach((button,k) => button.setAttribute('aria-pressed', String(k===i)));
    }
  }
  stations.forEach(([short,name,,x,r],i) => {
    const label = String(i+1).padStart(2,'0');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.innerHTML = '<span>'+label+'</span>'+short;
    const marker = document.createElement('button');
    marker.type = 'button';
    marker.style.setProperty('--x', (50+(x-611.2)*100/1881)+'%');
    marker.style.setProperty('--top', [4,17,19,17,10,16,21][i]+'%');
    marker.setAttribute('aria-label',name);
    marker.textContent = label;
    btn.onclick = marker.onclick = () => selectStage(i);
    pins.append(marker);
    tabstrip.append(btn);
  });
  selectStage(0);
  function sizeMarkers(){
    const h=document.querySelector('.cross img').offsetHeight;
    stations.forEach((st,i)=>{
      const el=pins.children[i];
      const y = (.5 - (st[4]+49.5)/1027.8) * h;
      el.style.setProperty('--line',Math.max(10,y-el.offsetTop-el.offsetHeight/2)+'px');
    });
  }
  new ResizeObserver(sizeMarkers).observe(document.querySelector('.cross img'));
  const view=get('viewport');
  const splash=document.querySelector('.hero');
  const player=document.querySelector('.player');
  get('launch').addEventListener('click',e=>{
    if(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    splash.hidden=true;
    player.hidden=false;
    const frame=document.createElement('iframe');
    frame.title='CFM56-7B 涡扇发动机三维装配';
    frame.allowFullscreen=true;
    frame.src=get('launch').href;
    get('status').textContent='正在载入三维装配…';
    frame.onload=()=>{get('status').textContent='拖动旋转 · 滚轮缩放 · 点选零件'};
    view.replaceChildren(frame);
    get('close').focus({preventScroll:true});
    get('assembly').scrollIntoView({block:'start'});
  });
  get('close').onclick=()=>{
    view.replaceChildren();
    player.hidden=true;
    splash.hidden=false;
    get('launch').focus({preventScroll:true});
    get('assembly').scrollIntoView({block:'start'});
  };
  const buttons=document.querySelectorAll('[data-shot]');
  buttons.forEach(btn => {
    btn.onclick=()=>{
      const photo=get('display');
      const path='images/'+btn.dataset.shot+'.webp?v=a233686a23';
      photo.src=path;
      photo.alt=btn.querySelector('b').textContent+'，'+btn.querySelector('span').textContent;
      get('display-link').href=path;
      buttons.forEach(t=>t.setAttribute('aria-pressed', String(t===btn)));
    };
  });
})();
