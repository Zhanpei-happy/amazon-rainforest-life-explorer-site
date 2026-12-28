(()=>{
 const section=document.getElementById('carbon-journey'), canvas=document.getElementById('carbonJourneyCanvas');
 if(!section||!canvas)return;
 const ctx=canvas.getContext('2d'); if(!ctx)return;
 const chapters=[...section.querySelectorAll('.carbon-chapter')],progressBar=section.querySelector('.carbon-hud-line span'),number=section.querySelector('.carbon-step');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let w=1,h=1,dpr=1,scroll=0,smooth=0,time=0,visible=false,raf=0;
 const pointer={x:-10000,y:-10000};
 const count=innerWidth<700?850:1800;
 const particles=Array.from({length:count},(_,i)=>{
   const u=Math.random(),v=Math.random(),theta=2*Math.PI*u,phi=Math.acos(2*v-1),r=Math.pow(Math.random(),.55);
   return {x:Math.sin(phi)*Math.cos(theta)*r,y:Math.sin(phi)*Math.sin(theta)*r,z:Math.cos(phi)*r,phase:Math.random()*Math.PI*2,size:.45+Math.random()*1.4,drift:Math.random(),vx:0,vy:0,ox:0,oy:0};
 });
 const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const lerp=(a,b,t)=>a+(b-a)*t;
 function resize(){w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);updateScroll()}
 function updateScroll(){const rect=section.getBoundingClientRect();scroll=clamp(-rect.top/Math.max(1,section.offsetHeight-innerHeight));visible=rect.bottom>0&&rect.top<innerHeight;if(visible&&!raf)raf=requestAnimationFrame(draw)}
 function draw(){raf=0;if(!visible)return;time+=.008;smooth+= (scroll-smooth)*(reduced?1:.075);
  const p=smooth, gather=ease(p/.24),absorb=ease((p-.25)/.24),release=ease((p-.5)/.45);
  const camZ=lerp(-5.8,-2.8,ease(p/.62))+release*1.25;
  const camX=lerp(-.45,.34,ease(p));const camY=lerp(.16,-.18,ease(p));
  const focusX=w*(w<700?.52:.59),focusY=h*(w<700?.42:.48),unit=Math.min(w,h)*.75;
  ctx.clearRect(0,0,w,h);
  const glow=ctx.createRadialGradient(focusX,focusY,0,focusX,focusY,unit*.9);glow.addColorStop(0,`rgba(${Math.round(124+release*80)},${Math.round(190-release*55)},${Math.round(66-release*15)},.14)`);glow.addColorStop(1,'rgba(15,28,10,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  for(const a of particles){
    const spread=lerp(2.1,1,gather);let x=a.x*spread,y=a.y*spread,z=a.z*spread;
    const swirl=.22*Math.sin(a.phase+time*.7);x+=swirl*(1-gather*.6);y+=.15*Math.cos(a.phase+time*.6);
    const funnel=1-absorb*.62+release*(1.15+a.drift*.7);x*=funnel;y*=funnel;z*=1+release*.7;
    const rotation=p*.9+time*.055;const rx=x*Math.cos(rotation)-z*Math.sin(rotation),rz=x*Math.sin(rotation)+z*Math.cos(rotation);
    const depth=rz-camZ;if(depth<.28)continue;const scale=3.25/depth;let px=focusX+(rx-camX)*unit*scale,py=focusY+(y-camY)*unit*scale;
    const dx=px+a.ox-pointer.x,dy=py+a.oy-pointer.y,dist=Math.hypot(dx,dy)||1;
    if(dist<110&&!reduced){const force=(1-dist/110)*1.2;a.vx+=dx/dist*force;a.vy+=dy/dist*force}
    a.vx=(a.vx-a.ox*.012)*.94;a.vy=(a.vy-a.oy*.012)*.94;a.ox+=a.vx;a.oy+=a.vy;px+=a.ox;py+=a.oy;
    if(px< -20||px>w+20||py< -20||py>h+20)continue;
    const size=clamp(a.size*scale,0.4,3.3),alpha=clamp(.24+scale*.35,.2,.9),red=Math.round(183+release*63),green=Math.round(238-release*66),blue=Math.round(132-release*45);
    ctx.fillStyle=`rgba(${red},${green},${blue},${alpha})`;ctx.beginPath();ctx.arc(px,py,size,0,Math.PI*2);ctx.fill();
    if(size>1.3){ctx.fillStyle=`rgba(${red},${green},${blue},.06)`;ctx.beginPath();ctx.arc(px,py,size*3.6,0,Math.PI*2);ctx.fill()}
  }
  const stage=Math.min(3,Math.floor(p*4));chapters.forEach((el,i)=>el.classList.toggle('active',i===stage));number.textContent='0'+(stage+1)+' / 04';progressBar.style.width=(p*100)+'%';
  if(!reduced||Math.abs(scroll-smooth)>.001)raf=requestAnimationFrame(draw)
 }
 canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();pointer.x=e.clientX-r.left;pointer.y=e.clientY-r.top});canvas.addEventListener('pointerleave',()=>{pointer.x=-10000;pointer.y=-10000});
 addEventListener('resize',resize,{passive:true});addEventListener('scroll',updateScroll,{passive:true});resize();updateScroll();
})();
