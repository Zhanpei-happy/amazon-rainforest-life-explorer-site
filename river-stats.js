/* Reveal the extracted river from left to right; each metric arrives with it. */
(()=>{
  const section=document.querySelector('.river-stat-section');if(!section)return;
  const previous=section.previousElementSibling,forest=previous?.matches('.carbon-journey')?previous:null,hero=previous?.matches('.hero')?previous:null;
  const cards=[...section.querySelectorAll('.river-data-card')],detail=section.querySelector('.river-stats-detail'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=v=>Math.max(0,Math.min(1,v)),ease=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
  let target=0,current=0,entryTarget=1,entry=1,raf=0,last=0,disposed=false,active=-1;
  section.classList.add('is-animated');if(forest){section.classList.add('has-river-bridge');forest.classList.add('hands-off-to-focus')}
  if(hero)section.classList.add('has-river-turn');
  function measure(){const r=section.getBoundingClientRect();target=clamp(-r.top/Math.max(1,r.height-innerHeight));entryTarget=clamp(1-r.top/innerHeight)}
  function paint(){
    const reduced=motion.matches,reveal=reduced?1:ease(.03,.76,current),handoff=reduced?0:ease(.68,1,entry);
    section.style.setProperty('--river-reveal',reveal);section.style.setProperty('--stats-entry',reduced||!forest?1:handoff);section.style.setProperty('--stats-feather',(reduced?0:(1-handoff)*65)+'vh');
    if(forest)forest.style.setProperty('--handoff',handoff);
    let chosen=0;
    cards.forEach((card,i)=>{const at=Number(card.dataset.riverAt),show=reduced?1:ease(at-.04,at+.07,reveal);card.style.setProperty('--card-show',show);if(reveal>=at)chosen=i});
    const first=cards[0]?Number(cards[0].dataset.riverAt):.2;section.style.setProperty('--detail-show',reduced?1:ease(first-.04,first+.07,reveal));
    if(active!==chosen){active=chosen;detail.textContent=cards[chosen].dataset.riverCaption||cards[chosen].querySelector('p').textContent}
    section.dataset.reveal=reveal>.995?'complete':reveal>.005?'drawing':'waiting';section.dataset.metric=String(chosen+1);
  }
  function frame(now){raf=0;if(disposed)return;const dt=last?Math.min(.06,(now-last)/1000):1/60;last=now;const f=motion.matches?1:1-Math.exp(-dt*10);current+=(target-current)*f;entry+=(entryTarget-entry)*f;if(Math.abs(target-current)<.0001)current=target;if(Math.abs(entryTarget-entry)<.0001)entry=entryTarget;paint();if(current!==target||entry!==entryTarget)raf=requestAnimationFrame(frame);else last=0}
  function update(){measure();if(!raf)raf=requestAnimationFrame(frame)}
  addEventListener('scroll',update,{passive:true});addEventListener('resize',update,{passive:true});addEventListener('pageshow',update);motion.addEventListener('change',update);
  addEventListener('pagehide',event=>{if(event.persisted)return;disposed=true;cancelAnimationFrame(raf)});
  measure();current=target;entry=entryTarget;paint();
})();
