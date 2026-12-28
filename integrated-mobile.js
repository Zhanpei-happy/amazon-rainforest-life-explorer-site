(() => {
  const initialHash=location.hash;let interacted=false;
  const markInteraction=()=>{interacted=true;};addEventListener('pointerdown',markInteraction,{once:true,passive:true});addEventListener('wheel',markInteraction,{once:true,passive:true});
  addEventListener('load',()=>{if(!initialHash||interacted||location.hash!==initialHash)return;let target;try{target=document.querySelector(initialHash);}catch{return;}if(target)requestAnimationFrame(()=>{if(!interacted)target.scrollIntoView({behavior:'instant'});});},{once:true});
  const guide=document.createElement('div');guide.className='landscape-guide';guide.setAttribute('role','dialog');guide.setAttribute('aria-label','横屏体验提示');
  guide.innerHTML='<span class="turn-phone" aria-hidden="true"></span><p>森林的呼吸 · AMAZONIA</p><h2>横过手机，<br>沿河进入森林。</h2><p>轻触植物，滑动水位。<br>继续向上滑动，探索森林与碳循环。</p><button type="button">继续竖屏浏览</button>';
  document.body.append(guide);const dismiss=()=>{guide.classList.add('dismissed');try{sessionStorage.setItem('amazon-landscape-guide','dismissed');}catch{}};
  try{if(sessionStorage.getItem('amazon-landscape-guide'))guide.classList.add('dismissed');}catch{}
  guide.querySelector('button').addEventListener('click',dismiss);
  document.querySelectorAll('.landscape-fullscreen').forEach(button=>button.addEventListener('click',async()=>{try{if(document.fullscreenElement){await document.exitFullscreen();return;}if(document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();try{await screen.orientation?.lock('landscape');}catch{}}}catch{}}));
  document.addEventListener('fullscreenchange',()=>document.querySelectorAll('.landscape-fullscreen').forEach(b=>b.textContent=document.fullscreenElement?'退出全屏':'全屏体验'));
  const chapterLinks=[...document.querySelectorAll('.site-nav #site-menu a')];
  if(chapterLinks.length){const observer=new IntersectionObserver(entries=>{const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(!visible)return;for(const a of chapterLinks){if(a.hash==='#'+visible.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');}},{rootMargin:'-25% 0px -35% 0px',threshold:0});for(const a of chapterLinks){const target=document.querySelector(a.hash);if(target)observer.observe(target);}}
})();
