(() => {
  const initialHash=location.hash;let interacted=false;
  const markInteraction=()=>{interacted=true;};addEventListener('pointerdown',markInteraction,{once:true,passive:true});addEventListener('wheel',markInteraction,{once:true,passive:true});
  addEventListener('load',()=>{if(!initialHash||interacted||location.hash!==initialHash)return;let target;try{target=document.querySelector(initialHash);}catch{return;}if(target)requestAnimationFrame(()=>{if(!interacted)target.scrollIntoView({behavior:'instant'});});},{once:true});
  const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if(standalone){try{const lock=screen.orientation?.lock?.('landscape');lock?.catch(()=>{});}catch{}}
  document.querySelectorAll('.landscape-fullscreen').forEach(button=>button.addEventListener('click',async()=>{try{if(document.fullscreenElement){await document.exitFullscreen();return;}if(document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();try{await screen.orientation?.lock('landscape');}catch{}}}catch{}}));
  document.addEventListener('fullscreenchange',()=>document.querySelectorAll('.landscape-fullscreen').forEach(b=>b.textContent=document.fullscreenElement?'退出全屏':'全屏体验'));
  const chapterLinks=[...document.querySelectorAll('.site-nav #site-menu a')];
  if(chapterLinks.length){const observer=new IntersectionObserver(entries=>{const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(!visible)return;for(const a of chapterLinks){if(a.hash==='#'+visible.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');}},{rootMargin:'-25% 0px -35% 0px',threshold:0});for(const a of chapterLinks){const target=document.querySelector(a.hash);if(target)observer.observe(target);}}
})();
