(() => {
  const nav=document.querySelector('.site-nav'),toggle=nav?.querySelector('.menu-toggle');
  if(!nav||!toggle)return;
  const menu=nav.querySelector('#site-menu'),wide=matchMedia('(min-width:961px)');
  document.documentElement.classList.add('has-mobile-nav');
  const close=()=>{nav.dataset.open='false';toggle.setAttribute('aria-expanded','false');};
  toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';nav.dataset.open=String(open);toggle.setAttribute('aria-expanded',String(open));});
  menu.addEventListener('click',event=>{if(event.target.closest('a'))close();});
  document.addEventListener('click',event=>{if(!nav.contains(event.target))close();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav.dataset.open==='true'){close();toggle.focus();}});
  const labels=[['.carbon-instruction','上下滑动，穿行雨林'],['.carbon-hud-bottom span:first-child','向上滑动'],['.hero-foot span:nth-child(2)','向上滑动，进入森林'],['.satellite-scroll','继续上滑，观察群落的变化']].map(([selector,phone])=>{const element=document.querySelector(selector);return{element,phone,original:element?.textContent};});
  function instructions(){for(const item of labels)if(item.element)item.element.textContent=wide.matches?item.original:item.phone;}
  wide.addEventListener('change',()=>{close();instructions();});close();instructions();
})();
