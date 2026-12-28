/* Reversible community loss, an unchanged river, and a sliced descent into the forest. */
(async()=>{
  const opening=document.querySelector('.opening-sequence'),intro=opening?.querySelector('.satellite-intro');
  if(!opening||!intro)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),state=document.getElementById('satelliteState'),copies=[...intro.querySelectorAll('.intro-copy')],standalone=opening.dataset.layout==='satellite-only';
  const clamp=v=>Math.max(0,Math.min(1,v)),ease=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
  let target=0,current=0,entry=0,raf=0,last=0,disposed=false,paintCommunities=()=>{};
  opening.classList.add('enhanced');
  document.body.classList.add('community-journey');
  function measure(){
    const el=motion.matches?intro:opening,r=el.getBoundingClientRect();
    target=clamp(-r.top/Math.max(1,r.height-innerHeight));
    entry=clamp(1-r.top/innerHeight);
  }
  function paint(p){
    const reduced=motion.matches,iris=standalone?1:ease(.07,.31,p),decay=ease(reduced||standalone?.12:.43,.89,p),exit=reduced?0:ease(.91,1,p);
    intro.style.setProperty('--satellite-entry',reduced||!standalone?1:ease(.68,1,entry));
    intro.style.setProperty('--satellite-copy-visibility',!standalone||reduced||entry>=.999?'visible':'hidden');
    intro.style.setProperty('--satellite-entry-feather',(reduced?0:(1-ease(.68,1,entry))*65)+'vh');
    opening.style.setProperty('--satellite-iris',iris*125+'vmax');
    opening.style.setProperty('--hero-opacity',1-ease(.18,.34,p));
    opening.style.setProperty('--hero-copy-opacity',1-ease(.06,.22,p));
    opening.style.setProperty('--hero-lift',-ease(.06,.27,p)*65+'px');
    opening.style.setProperty('--hero-blur',ease(.06,.25,p)*12+'px');
    intro.style.setProperty('--satellite-scale',reduced?1:1.14-iris*.11-decay*.025);
    intro.style.setProperty('--text-progress',standalone?1:ease(.24,.43,p));
    intro.style.setProperty('--copy-progress',standalone?1:ease(.30,.44,p));
    // A radial fallback remains available until the image and spatial field are ready.
    intro.style.setProperty('--green-x',Math.max(.001,150*Math.pow(1-decay,1.7))+'vw');
    intro.style.setProperty('--green-y',Math.max(.001,155*Math.pow(1-decay,1.7))+'vh');
    intro.style.setProperty('--forest-decay',decay);
    paintCommunities(decay);
    const phase=decay<.155?0:decay<.455?1:decay<.755?2:3;
    copies.forEach((copy,i)=>{const active=i===phase;copy.style.setProperty('--community-opacity',active?1:0);copy.style.setProperty('--community-lift',active?'0px':'18px');copy.setAttribute('aria-hidden',String(!active))});
    intro.dataset.community=phase;intro.dataset.phase=exit>.01?'canopy-transition':decay>.98?'gray':decay>.02?'fragmenting':iris>.98?'green':'transition';
    state.textContent=['连续林冠 · 生命相连','局部破碎 · 生境分离','群落消退 · 连接减弱','残存连接 · 深入森林'][phase];
    const delays=[0,.18,.06,.25,.13,.04,.23,.10,.20,.02];
    delays.forEach((delay,i)=>intro.style.setProperty('--strip-'+i,1-ease(0,1.10,exit*1.35-delay)));
  }
  function frame(now){
    raf=0;if(disposed)return;
    const dt=last?Math.min(.06,(now-last)/1000):1/60;last=now;
    current=motion.matches?target:current+(target-current)*(1-Math.exp(-dt*12));
    if(Math.abs(target-current)<.0001)current=target;
    paint(current);if(current!==target)raf=requestAnimationFrame(frame);else last=0;
  }
  function update(){measure();if(!raf)raf=requestAnimationFrame(frame)}
  addEventListener('scroll',update,{passive:true});addEventListener('resize',update,{passive:true});
  addEventListener('pageshow',update);motion.addEventListener('change',update);
  addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;cancelAnimationFrame(raf)});
  measure();current=target;paint(current);
  try{
    const {communityField,riverMask}=await import('./rainforest-patches.js');
    const image=new Image();image.src='amazon-satellite-reference.png';await image.decode();if(disposed)return;
    const w=image.naturalWidth,h=image.naturalHeight,field=communityField(),mask=document.createElement('canvas'),source=document.createElement('canvas');
    mask.width=320;mask.height=180;source.width=w;source.height=h;
    const mctx=mask.getContext('2d'),sctx=source.getContext('2d',{willReadFrequently:true});sctx.drawImage(image,0,0);
    const river=riverMask(sctx.getImageData(0,0,w,h).data,w,h),waterMask=document.createElement('canvas');waterMask.width=w;waterMask.height=h;
    const water=waterMask.getContext('2d'),waterPixels=water.createImageData(w,h);
    for(let i=0;i<river.alpha.length;i++){waterPixels.data[i*4]=255;waterPixels.data[i*4+1]=255;waterPixels.data[i*4+2]=255;waterPixels.data[i*4+3]=river.alpha[i]}
    water.putImageData(waterPixels,0,0);
    const riverCanvas=intro.querySelector('.satellite-rivers'),communityCanvas=intro.querySelector('.satellite-communities');
    for(const canvas of [riverCanvas,communityCanvas]){canvas.width=w;canvas.height=h}
    const riverCtx=riverCanvas.getContext('2d'),ctx=communityCanvas.getContext('2d');
    riverCtx.drawImage(image,0,0);riverCtx.globalCompositeOperation='destination-in';riverCtx.filter='blur(.65px)';riverCtx.drawImage(waterMask,0,0);riverCtx.filter='none';
    intro.dataset.riverChannels=river.channels;intro.dataset.riverPixels=river.pixels;
    const pixels=mctx.createImageData(320,180);for(let i=0;i<field.length;i++){pixels.data[i*4]=255;pixels.data[i*4+1]=255;pixels.data[i*4+2]=255}
    let previous=-1;
    paintCommunities=decay=>{
      if(Math.abs(decay-previous)<.0006)return;previous=decay;
      for(let i=0;i<field.length;i++){const t=clamp((field[i]-decay+.022)/.044);pixels.data[i*4+3]=Math.round(t*t*(3-2*t)*255)}
      mctx.putImageData(pixels,0,0);ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,w,h);ctx.drawImage(image,0,0);ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0,w,h);
    };
    intro.classList.add('patches-ready');paint(current);
  }catch(error){console.warn('Community detail unavailable; using the scroll color fallback.',error)}
})();
