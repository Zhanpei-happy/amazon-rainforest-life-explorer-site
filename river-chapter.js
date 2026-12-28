const host=document.getElementById('river-exploration');
if(host){
  const template=host.querySelector('template'),root=host.attachShadow({mode:'open'});root.append(template.content.cloneNode(true));
  let started=false;
  const observer=new IntersectionObserver(async entries=>{
    if(started||!entries.some(e=>e.isIntersecting))return;started=true;observer.disconnect();
    try{await import('./river-experience.js?v=54');await import('./river-world.js?v=54');host.dataset.ready='true';}
    catch(error){console.error('River chapter unavailable',error);root.querySelector('#scene-status').textContent='沿河场景暂时无法加载，请继续滑动阅读森林故事。';host.dataset.ready='failed';}
  },{rootMargin:'250px 0px'});observer.observe(host);
}
