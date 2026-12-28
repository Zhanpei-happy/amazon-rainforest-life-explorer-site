document.querySelectorAll('a[href="habitat.html"]').forEach(link=>link.setAttribute('href','#rainforest-residents'));
const chapter=document.getElementById('rainforest-residents'),frame=chapter?.querySelector('iframe');
if(chapter&&frame){
  frame.removeAttribute('data-src');
  let loaded=false,inView=false,sceneReady=false;
  const habitatMarkup=`<!doctype html><html lang="zh-CN"><head>
    <base href="${new URL('./',location.href).href}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
    <title>雨林居民 · 亚马逊生命探索</title>
    <link rel="stylesheet" href="biodiversity.css?v=46"><link rel="stylesheet" href="mobile.css?v=40">
    <link rel="stylesheet" href="landscape-links.css?v=41"><link rel="stylesheet" href="integrated-landscape.css?v=46"><link rel="stylesheet" href="site-flow.css?v=46"><link rel="stylesheet" href="residents-chapter.css?v=80">
    <style>.mobile-habitat .residents{visibility:hidden!important}</style>
  </head><body class="mobile-habitat">
    <main class="explorer" aria-label="亚马逊雨林物种探索">
      <div class="fallback-art" aria-hidden="true"></div>
      <canvas id="habitat" tabindex="0" aria-label="三维雨林。选择动物聚焦；拖动鼠标可连续360度环绕，滚轮缩放。"></canvas>
      <div class="shade" aria-hidden="true"></div>
      <header><a class="return" href="${new URL('./#river-exploration',location.href).href}">返回沿河探索</a><span class="brand">AMAZON / 生命之境</span><button class="landscape-fullscreen" type="button">全屏体验</button><button id="terrain-view" type="button" aria-pressed="false">观察树根</button><button id="overview" type="button">回到全景</button></header>
      <section class="species-info" aria-live="polite" aria-atomic="true"><p class="eyebrow" id="category">走进物种多样性</p><h1 id="species-name">生命，在此交织。</h1><p class="latin" id="latin">AMAZON RAINFOREST</p><p class="description" id="description">穿过阔叶、棕榈与藤蔓，寻找雨林里的动物。选择一位居民，让镜头带你靠近。</p><button type="button" id="species-source" class="source reference-action" data-ref-url="https://www.worldwildlife.org/places/amazon/" data-ref-title="了解亚马逊">了解雨林生态</button></section>
      <nav class="residents" aria-label="选择雨林动物"><p>遇见雨林居民</p><div class="species-buttons"><button class="animal-button" type="button" data-animal="macaw" aria-pressed="false"><i class="swatch macaw" aria-hidden="true"></i>金刚鹦鹉</button><button class="animal-button" type="button" data-animal="jaguar" aria-pressed="false"><i class="swatch jaguar" aria-hidden="true"></i>美洲豹</button><button class="animal-button" type="button" data-animal="frog" aria-pressed="false"><i class="swatch frog" aria-hidden="true"></i>亚马逊<wbr>乳蛙</button><button class="animal-button" type="button" data-animal="morpho" aria-pressed="false"><i class="swatch morpho" aria-hidden="true"></i>蓝闪蝶</button></div></nav>
      <p class="interaction-hint" id="hint">选择动物聚焦 · 拖动鼠标连续360°环绕观察 · 滚轮缩放</p><p class="loading" id="scene-status" role="status">正在走入雨林…</p><p class="model-status" id="model-status" role="status" hidden></p><p class="model-status macaw-status" id="macaw-status" role="status" hidden></p><p class="model-status morpho-status" id="morpho-status" role="status" hidden></p><p class="model-status frog-status" id="frog-status" role="status" hidden></p>
    </main>
    <script>
      const showSceneFallback=()=>{document.body.classList.add('is-fallback');const message=document.querySelector('#scene-status');if(message){message.hidden=false;message.textContent='三维场景暂不可用，已切换参考画面。';}};
      addEventListener('error',showSceneFallback);addEventListener('unhandledrejection',showSceneFallback);
    </script>
    <script type="module" src="biodiversity.js?v=84"></script><script src="integrated-mobile.js?v=46" defer></script>
  </body></html>`;
  const quickLinks=document.createElement('nav');
  quickLinks.className='resident-quick-links';quickLinks.setAttribute('aria-label','选择动物并在当前场景中观察');
  quickLinks.innerHTML='<p>遇见雨林居民</p><div><button type="button" data-animal="macaw"><i class="macaw"></i>金刚鹦鹉</button><button type="button" data-animal="jaguar"><i class="jaguar"></i>美洲豹</button><button type="button" data-animal="frog"><i class="frog"></i>亚马逊乳蛙</button><button type="button" data-animal="morpho"><i class="morpho"></i>蓝闪蝶</button></div>';
  chapter.append(quickLinks);
  let pendingAnimal=new URLSearchParams(location.search).get('animal');
  const allowedAnimals=new Set(['macaw','jaguar','frog','morpho']);
  if(!allowedAnimals.has(pendingAnimal))pendingAnimal=null;
  if(pendingAnimal)quickLinks.querySelectorAll('button[data-animal]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.animal===pendingAnimal)));
  function visibility(){if(loaded)frame.contentWindow?.postMessage({type:'amazon:chapter-visibility',visible:inView&&!document.hidden},'*');}
  function focusAnimal(animal){
    if(!allowedAnimals.has(animal))return;
    pendingAnimal=animal;load();
    if(sceneReady){frame.contentWindow.postMessage({type:'amazon:select-animal',animal},'*');pendingAnimal=null;}
    quickLinks.querySelectorAll('button[data-animal]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.animal===animal)));
  }
  quickLinks.addEventListener('click',event=>{const button=event.target.closest('button[data-animal]');if(button)focusAnimal(button.dataset.animal);});
  chapter.addEventListener('amazon:focus-animal',event=>focusAnimal(event.detail?.animal));
  function load(){if(loaded)return;loaded=true;frame.srcdoc=habitatMarkup;}
  window.addEventListener('message',event=>{
    if(event.source!==frame.contentWindow||event.data?.type!=='amazon:scene-ready')return;
    sceneReady=true;
    // Keep the two camera controls reliable when this scene is embedded in the
    // chapter. Handle them at the srcdoc document boundary so the parent page
    // can route the command to the live scene instance directly.
    const sceneDocument=frame.contentDocument;
    if(sceneDocument&&!sceneDocument.documentElement.dataset.cameraControlsBound){
      sceneDocument.documentElement.dataset.cameraControlsBound='true';
      sceneDocument.addEventListener('pointerdown',pointerEvent=>{
        const control=pointerEvent.target.closest?.('#terrain-view,#overview');
        if(!control)return;
        control.dataset.cameraPointerStarted='true';
        frame.contentWindow?.amazonSelectAnimal?.(control.id==='terrain-view'?'roots':'overview');
      },true);
      sceneDocument.addEventListener('click',clickEvent=>{
        const control=clickEvent.target.closest?.('#terrain-view,#overview');
        if(!control)return;
        clickEvent.preventDefault();
        clickEvent.stopImmediatePropagation();
        if(control.dataset.cameraPointerStarted){delete control.dataset.cameraPointerStarted;return;}
        frame.contentWindow?.amazonSelectAnimal?.(control.id==='terrain-view'?'roots':'overview');
      },true);
    }
    visibility();
    if(pendingAnimal){frame.contentWindow.postMessage({type:'amazon:select-animal',animal:pendingAnimal},'*');pendingAnimal=null;}
  });
  new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(inView)load();visibility();},{threshold:0}).observe(chapter);
  document.addEventListener('visibilitychange',visibility);
  for(const link of chapter.querySelectorAll('a[href^="#"]'))link.addEventListener('click',event=>{
    const target=document.querySelector(link.hash);if(!target)return;event.preventDefault();history.replaceState(null,'',link.hash);target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  });
}
