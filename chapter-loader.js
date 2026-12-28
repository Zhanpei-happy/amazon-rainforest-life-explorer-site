(() => {
  const section=document.getElementById('carbon-journey');if(!section)return;
  const observer=new IntersectionObserver(entries=>{if(!entries.some(e=>e.isIntersecting))return;observer.disconnect();const script=document.createElement('script');script.src='forest-journey.js?v=42';script.onerror=()=>{document.querySelector('.carbon-audio-status').textContent='三维场景暂不可用，仍可阅读碳循环说明。';};document.body.append(script);},{rootMargin:'400px 0px'});observer.observe(section);
})();
