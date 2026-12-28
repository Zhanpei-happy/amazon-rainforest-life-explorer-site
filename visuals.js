const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const journey=document.querySelector('.journey'),hero=document.querySelector('.hero');
const scenes=[...document.querySelectorAll('.scene')],chapters=[...document.querySelectorAll('.chapter')];
const flowCanvas=document.getElementById('flowCanvas'),rootCanvas=document.getElementById('rootCanvas');
const fctx=flowCanvas.getContext('2d'),rctx=rootCanvas.getContext('2d');
const riverLayer=document.createElement('canvas'),healthyLayer=document.createElement('canvas'),dryLayer=document.createElement('canvas');
const rootStatus=document.querySelector('.root-status'),statusText=document.getElementById('rootState'),statusMeter=document.getElementById('rootMeter');
let W=0,H=0,dpr=1,progress=0,decay=0,rootVisibility=0,heroVisible=true,journeyVisible=false,rivers=[],roots=[],raf=0;
const clamp=x=>Math.max(0,Math.min(1,x));
function smooth(a,b,x){x=clamp((x-a)/(b-a));return x*x*(3-2*x)}
let seed=3928;
function rnd(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646}
function sampleCurve(controls,count=160){
  const pts=[];
  for(let i=0;i<=count;i++){
    const u=i/count*(controls.length-1),k=Math.min(controls.length-2,Math.floor(u)),t=u-k;
    const a=controls[Math.max(k-1,0)],b=controls[k],c=controls[k+1],d=controls[Math.min(k+2,controls.length-1)];
    const at=axis=>.5*((2*b[axis])+(-a[axis]+c[axis])*t+(2*a[axis]-5*b[axis]+4*c[axis]-d[axis])*t*t+(-a[axis]+3*b[axis]-3*c[axis]+d[axis])*t*t*t);
    pts.push({x:at(0),y:at(1)});
  }
  return pts;
}
function pointAt(pts,t){const n=clamp(t)*(pts.length-1),i=Math.min(pts.length-2,Math.floor(n)),v=n-i;return{x:pts[i].x+(pts[i+1].x-pts[i].x)*v,y:pts[i].y+(pts[i+1].y-pts[i].y)*v}}
function normalAt(pts,i){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1;return{x:-dy/l,y:dx/l}}
function ribbonPath(pts,offset,width,taper=false){
  const p=new Path2D();
  pts.forEach((q,i)=>{const n=normalAt(pts,i),s=i/(pts.length-1),spread=taper?(.36+.64*Math.sin(s*Math.PI*.5)):1;
    const organic=1+.2*Math.sin(s*12.2)+.1*Math.sin(s*31.7+offset*.17);
    const edge=offset*width*spread*organic;
    const x=q.x+n.x*edge,y=q.y+n.y*edge;i?p.lineTo(x,y):p.moveTo(x,y);
  });return p;
}
function makeRivers(){
  seed=3928;
  // A west-to-east meander, with tributaries flowing into a shared basin.
  // The geometry evokes the Amazon; it is not a geographic or hydrological map.
  const portrait=W<720;
  const mainControls=portrait?[[.72,-.15],[.63,.02],[.42,.14],[.54,.25],[.47,.33],[.71,.45],[.62,.54],[.39,.66],[.43,.77],[.26,.9],[.33,1.13]]:[[-.12,.27],[.03,.34],[.12,.31],[.18,.4],[.23,.43],[.30,.37],[.36,.39],[.4,.5],[.48,.47],[.51,.34],[.56,.33],[.58,.4],[.65,.44],[.7,.4],[.8,.46],[.94,.38],[1.12,.42]];
  const main=sampleCurve(mainControls.map(p=>[p[0]*W,p[1]*H]),300);
  rivers=[{pts:main,width:Math.min(W,H)*.036,main:true}];
  const junctions=[.18,.29,.40,.52,.62,.74,.84,.93];
  junctions.forEach((t,j)=>{
    const end=pointAt(main,t),side=j%2===0?-1:1,startX=portrait?(side<0?-W*.15:W*1.15):end.x-W*(.14+rnd()*.18),startY=portrait?end.y-H*(.14+rnd()*.11):side<0?-H*.12:H*1.1;
    const dx=end.x-startX,dy=end.y-startY;
    const control=portrait?[[startX,startY],[startX+dx*.2,startY+dy*.34],[startX+dx*.5,startY+dy*.28],[startX+dx*.75,startY+dy*.73],[end.x,end.y]]:[[startX,startY],[startX+dx*.15+W*.045,startY+dy*.22],[startX+dx*.35-W*.025,startY+dy*.42],[startX+dx*.58+W*.04,startY+dy*.59],[end.x-W*.04,end.y-dy*.1],[end.x,end.y]];
    const pts=sampleCurve(control,140);rivers.push({pts,width:Math.min(W,H)*(.009+rnd()*.005)});
    for(let k=0;k<2;k++){
      const e=pointAt(pts,.3+k*.25),sx=e.x-W*(.1+rnd()*.11),sy=e.y+(portrait?-1:side)*H*(.12+rnd()*.22);
      rivers.push({pts:sampleCurve([[sx,sy],[sx+W*.045,sy+(e.y-sy)*.3],[e.x-W*.055,e.y+(sy-e.y)*.15],[e.x,e.y]],70),width:Math.min(W,H)*.0045,minor:true});
    }
  });
  const ctx=riverLayer.getContext('2d');ctx.clearRect(0,0,W,H);ctx.fillStyle='#030705';ctx.fillRect(0,0,W,H);
  const ambient=ctx.createRadialGradient(W*.65,H*.34,0,W*.65,H*.34,W*.65);ambient.addColorStop(0,'#15231465');ambient.addColorStop(1,'#03070500');ctx.fillStyle=ambient;ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='screen';
  rivers.forEach(r=>{
    // Faint banks read as a river valley, rather than intersecting sine waves.
    for(let j=-65;j<=65;j++){
      const n=j/15,center=Math.exp(-Math.pow(n/1.15,2)),fine=j%3===0;
      ctx.strokeStyle=`rgba(${Math.round(99+center*66)},${Math.round(127+center*75)},${Math.round(62+center*51)},${(.045+center*.115)*(r.minor?.65:1)})`;
      ctx.lineWidth=fine?.65:.4;ctx.shadowBlur=0;ctx.stroke(ribbonPath(r.pts,n,r.width,!r.main));
    }
    for(let j=-9;j<=9;j++){
      const n=j/11;ctx.strokeStyle=`rgba(193,239,135,${(.08+.17*Math.exp(-n*n*8))*(r.minor?.65:1)})`;
      ctx.lineWidth=j===0?1.3:.5;ctx.shadowColor='#b8f16d';ctx.shadowBlur=j===0?10:0;ctx.stroke(ribbonPath(r.pts,n,r.width*.42,!r.main));
    }
  });ctx.shadowBlur=0;ctx.globalCompositeOperation='source-over';
}
function bezier(a,b,c,d,steps=60){const pts=[];for(let i=0;i<=steps;i++){const t=i/steps,v=1-t;pts.push({x:v*v*v*a.x+3*v*v*t*b.x+3*v*t*t*c.x+t*t*t*d.x,y:v*v*v*a.y+3*v*v*t*b.y+3*v*t*t*c.y+t*t*t*d.y})}return pts}
function makeRoots(){
  seed=832;roots=[];
  function branch(x,y,angle,length,width,depth){
    if(depth>4||length<H*.018||roots.length>430)return;
    const end={x:x+Math.sin(angle)*length,y:y+Math.cos(angle)*length};
    const bend=(rnd()-.5)*length*.6;
    const pts=bezier({x,y},{x:x+Math.sin(angle)*length*.32+bend,y:y+Math.cos(angle)*length*.28},{x:end.x-Math.sin(angle)*length*.28+bend*.35,y:end.y-Math.cos(angle)*length*.35},end,55);
    const item={pts,width,depth,phase:rnd(),speed:.026+rnd()*.035};roots.push(item);
    if(depth===4)return;
    for(let j=0;j<2;j++){
      const t=.57+j*.4,p=pointAt(pts,t),q=pointAt(pts,Math.min(1,t+.02));
      const tangent=Math.atan2(q.x-p.x,q.y-p.y);
      branch(p.x,p.y,tangent+(j===0?-1:1)*(.25+rnd()*.65),length*(.45+rnd()*.2),width*.55,depth+1);
    }
  }
  const scale=Math.min(W,H);
  for(let j=0;j<6;j++)branch(W*(.68+(j-2.5)*.009),-H*.16,(j-2.5)*.36,H*(.83+rnd()*.17),scale*(.0055+rnd()*.002),0);
  [healthyLayer,dryLayer].forEach((canvas,layer)=>{
    const ctx=canvas.getContext('2d');ctx.clearRect(0,0,W,H);ctx.lineCap='round';ctx.lineJoin='round';ctx.globalCompositeOperation='screen';
    roots.forEach((r,i)=>{
      const strength=layer?(.17+r.phase*.21):(.34+(4-r.depth)*.105);
      ctx.strokeStyle=layer?`rgba(137,127,80,${strength})`:`rgba(154,202,141,${strength})`;
      ctx.shadowColor=layer?'#c4a56b':'#a4df9a';ctx.shadowBlur=r.depth<2?8:3;
      for(let k=-2;k<=2;k++){
        ctx.lineWidth=k===0?(r.depth===0?.9:.6):.38;
        if(layer&&r.depth>1)ctx.setLineDash([3+r.phase*8,3+r.depth*2]);else ctx.setLineDash([]);
        ctx.stroke(ribbonPath(r.pts,k*.6,r.width*(layer?.9:1)));
      }
    });ctx.setLineDash([]);ctx.shadowBlur=0;ctx.globalCompositeOperation='source-over';
  });
}
function resize(){
  W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);
  [flowCanvas,rootCanvas,riverLayer,healthyLayer,dryLayer].forEach(c=>{c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);c.getContext('2d').setTransform(dpr,0,0,dpr,0,0)});
  makeRivers();makeRoots();update();if(reduced)draw(0);
}
function renderFlow(t){
  const time=t*.001;fctx.clearRect(0,0,W,H);
  const breath=reduced?1:1+Math.sin(time*.13)*.002;
  fctx.save();fctx.translate(W*.5,H*.4);fctx.scale(breath,breath);fctx.translate(-W*.5,-H*.4);fctx.drawImage(riverLayer,0,0,W,H);
  fctx.globalCompositeOperation='screen';
  rivers.forEach((r,j)=>{
    const count=r.main?14:r.minor?1:3;
    for(let k=0;k<count;k++){
      const phase=((reduced?0:time)*(r.main?.018:.028)+k/count+j*.217)%1;
      const start=clamp(phase-.025),end=phase;
      fctx.beginPath();for(let u=0;u<=10;u++){const p=pointAt(r.pts,start+(end-start)*u/10);u?fctx.lineTo(p.x,p.y):fctx.moveTo(p.x,p.y)}
      fctx.strokeStyle=`rgba(213,255,157,${r.main?.45:.25})`;fctx.shadowColor='#c6ff80';fctx.shadowBlur=r.main?13:7;fctx.lineWidth=r.main?1.6:.8;fctx.stroke();
    }
  });fctx.restore();
}
function renderRoots(t){
  rctx.clearRect(0,0,W,H);if(rootVisibility<=0&&!reduced)return;
  const time=t*.001,breath=reduced?1:1+.07*Math.sin(time*1.1);
  rctx.globalAlpha=(1-decay*.92)*breath;rctx.drawImage(healthyLayer,0,0,W,H);
  rctx.globalAlpha=decay*.95;rctx.drawImage(dryLayer,0,0,W,H);rctx.globalAlpha=1;
  rctx.globalCompositeOperation='screen';rctx.lineCap='round';
  roots.forEach((r,i)=>{
    if(r.depth>2&&i%3!==0)return;
    const phase=(r.phase+(reduced?0:time)*r.speed*(1-decay*.62))%1;
    const healthy=1-decay,alive=Math.max(.15,1-decay*(.7+r.phase*.26));
    const green=Math.round(163+healthy*72),blue=Math.round(83+healthy*75);
    const pos=pointAt(r.pts,phase),tail=clamp(phase-(.045+.06*(1-r.depth/5)));
    rctx.beginPath();for(let u=0;u<=9;u++){const p=pointAt(r.pts,tail+(phase-tail)*u/9);u?rctx.lineTo(p.x,p.y):rctx.moveTo(p.x,p.y)}
    rctx.strokeStyle=`rgba(208,${green},${blue},${alive*(.4+.2*Math.sin(time+r.phase*8))})`;
    rctx.shadowColor=`rgb(194,${green},${blue})`;rctx.shadowBlur=10;rctx.lineWidth=r.depth<2?1.2:.65;rctx.stroke();
    if(r.depth<2||i%9===0){rctx.beginPath();rctx.arc(pos.x,pos.y,r.depth<2?1.2:.7,0,Math.PI*2);rctx.fillStyle=`rgba(232,${Math.min(255,green+15)},${blue+20},${alive*.8})`;rctx.fill()}
    // During decline, a few detached embers continue to glow in the dark.
    if(decay>.3&&i%8===0){const e=pointAt(r.pts,.78),fall=(r.phase+time*.018)%1;rctx.beginPath();rctx.arc(e.x+Math.sin(time*.3+i)*6,e.y+fall*H*.1,.75,0,Math.PI*2);rctx.fillStyle=`rgba(189,159,93,${decay*(1-fall)*.45})`;rctx.fill()}
  });rctx.shadowBlur=0;rctx.globalCompositeOperation='source-over';
}
function update(){
  const r=journey.getBoundingClientRect(),h=hero.getBoundingClientRect();
  progress=clamp(-r.top/Math.max(1,r.height-innerHeight));journeyVisible=r.top<innerHeight&&r.bottom>0;heroVisible=h.bottom>0&&h.top<innerHeight;
  const p=progress;rootVisibility=smooth(.43,.63,p);decay=smooth(.68,.98,p);
  scenes[0].style.opacity=1-smooth(.15,.38,p);scenes[0].style.transform=`translateY(${-smooth(0,.42,p)*15}%) scale(${1+smooth(0,.4,p)*.33})`;
  scenes[1].style.opacity=smooth(.14,.37,p)*(1-smooth(.43,.64,p));scenes[1].style.transform=`translateY(${-20+smooth(.12,.66,p)*-22}%) scale(${1+smooth(.15,.6,p)*.2})`;scenes[1].style.filter=`saturate(${1-smooth(.2,.6,p)*.35})`;
  scenes[2].style.opacity=rootVisibility;rootCanvas.style.opacity=rootVisibility;
  chapters.forEach((el,i)=>{const centers=[.06,.34,.65,.91],c=centers[i],opacity=i===0?1-smooth(.13,.27,p):i===3?smooth(.8,.91,p):smooth(c-.18,c-.07,p)*(1-smooth(c+.08,c+.19,p));el.style.opacity=opacity;el.style.transform=`translateY(${(1-opacity)*25}px)`;el.setAttribute('aria-hidden',String(opacity<.15))});
  document.getElementById('jindex').textContent='0'+(p<.23?1:p<.50?2:p<.84?3:4)+' / 04';document.getElementById('jprogress').style.width=p*100+'%';
  rootStatus.style.opacity=rootVisibility;rootStatus.style.color=`rgb(${Math.round(198-decay*17)},${Math.round(231-decay*63)},${Math.round(164-decay*64)})`;
  statusText.textContent=decay<.25?'水分充盈 · 连接明亮':decay<.7?'水分退去 · 连接减弱':'连接断续 · 微光仍在';statusMeter.style.width=100-decay*82+'%';
  if(reduced){chapters.forEach(el=>el.removeAttribute('aria-hidden'));rootVisibility=1;decay=.35}
}
function draw(t){if(heroVisible)renderFlow(t);if(journeyVisible||reduced)renderRoots(t)}
function frame(t){draw(t);if(!reduced&&!document.hidden)raf=requestAnimationFrame(frame);else raf=0}
const observer=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');observer.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
addEventListener('resize',resize);addEventListener('scroll',()=>{update();if(reduced)draw(0)},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else if(!reduced&&!raf)raf=requestAnimationFrame(frame)});
resize();if(!reduced)raf=requestAnimationFrame(frame);

const sp=[['01 / PIONEER TREE','Cecropia<br>engleriana','部分受测个体的估算叶温，可能超过光系统Ⅱ开始出现轻微持久损伤的阈值。','cecropia.jpg'],['02 / CANOPY TREE','Ceiba<br>lupuna','部分受测个体的叶片热安全余量低于零，提示可能出现周期性热胁迫。','ceiba-leaves.jpg'],['03 / UNDERSTORY','Warszewiczia<br>coccinea','在六物种研究中，这一物种的叶绿素荧光健康指标随生长温度升高显著下降。','warszewiczia-field.jpg']];
let index=0;function show(){const d=sp[index];document.getElementById('specVisual').dataset.count='0'+(index+1)+' / 03';document.getElementById('specLabel').textContent=d[0];document.getElementById('specName').innerHTML=d[1];document.getElementById('specText').textContent=d[2];document.getElementById('specVisual').style.backgroundImage=`linear-gradient(#14221b25,#14221b80),url("${d[3]}")`}
document.getElementById('next').onclick=()=>{index=(index+1)%3;show()};document.getElementById('prev').onclick=()=>{index=(index+2)%3;show()};
