document.querySelectorAll('a[href="habitat.html"]').forEach(link=>link.setAttribute('href','#rainforest-residents'));
const chapter=document.getElementById('rainforest-residents'),frame=chapter?.querySelector('iframe');
if(chapter&&frame){
  const allowedAnimals=new Set(['macaw','jaguar','frog','morpho']);
  let inView=false,loaded=false;
  function load(){
    if(loaded)return;
    loaded=true;
    const query=new URLSearchParams({chapter:'1'});
    const animal=new URLSearchParams(location.search).get('animal');
    if(allowedAnimals.has(animal))query.set('animal',animal);
    frame.src=`biodiversity.html?${query}`;
  }
  function visibility(){if(loaded)frame.contentWindow?.postMessage({type:'amazon:chapter-visibility',visible:inView&&!document.hidden},location.origin);}
  frame.addEventListener('load',visibility);
  new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(inView)load();visibility();},{threshold:0}).observe(chapter);
  document.addEventListener('visibilitychange',visibility);
}
