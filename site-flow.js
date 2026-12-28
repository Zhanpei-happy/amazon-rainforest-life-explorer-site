(() => {
  const embedded = window.parent !== window;
  const panel = document.createElement('dialog');
  panel.className = 'site-panel';
  panel.setAttribute('aria-labelledby', 'site-panel-title');
  panel.innerHTML = '<div class="site-panel-head"><h2 id="site-panel-title"></h2><button type="button" class="site-panel-close">返回探索</button></div><p class="site-panel-status" role="status"></p><div class="site-panel-body"></div>';
  document.body.append(panel);
  const title = panel.querySelector('h2'), content = panel.querySelector('.site-panel-body'), status = panel.querySelector('[role=status]');
  let returnFocus, scrollY = 0, frame = null, previousOverflow = '';
  const pause = suspended => document.getElementById('river-exploration')?.dispatchEvent(new CustomEvent('river:suspend', {detail:suspended}));
  function begin(kind, label) {
    if (panel.open) return false;
    returnFocus = document.activeElement?.shadowRoot?.activeElement || document.activeElement;
    scrollY = window.scrollY; previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    panel.dataset.mode = kind; title.textContent = label; content.replaceChildren(); status.textContent = '';
    panel.querySelector('button').textContent = kind === 'habitat' ? '返回探索' : embedded ? '返回场景' : '继续浏览';
    pause(true); window.speechSynthesis?.cancel(); panel.showModal();
    panel.querySelector('button').focus({preventScroll:true});
    return true;
  }
  function openHabitat(animal) {
    const chapter=document.getElementById('rainforest-residents');
    if(!chapter)return;
    const habitatFrame=chapter.querySelector('iframe');
    const query=new URLSearchParams();query.set('chapter','1');
    if(['macaw','jaguar','frog','morpho'].includes(animal))query.set('animal',animal);
    const desired=`biodiversity.html?${query}`;
    if(habitatFrame&&!habitatFrame.src.endsWith(desired))habitatFrame.src=desired;
    history.replaceState(null,'',animal?`?animal=${encodeURIComponent(animal)}#rainforest-residents`:'#rainforest-residents');
    chapter.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  }
  function openReference(button) {
    if (!begin('reference', '资料与观察')) return;
    const heading = document.createElement('h3');
    heading.textContent = button.dataset.refTitle || button.textContent;
    const paragraph = document.createElement('p');
    const context = button.closest('.species-info,.spec-body,.photo-attribution,p');
    paragraph.textContent = context?.querySelector('.description')?.textContent || context?.querySelector('#specText')?.textContent || context?.textContent || '本项为场景素材或研究资料的来源署名。';
    const source = document.createElement('p'); source.className = 'reference-source';
    source.textContent = '来源：' + button.dataset.refUrl;
    const note = document.createElement('p'); note.className = 'reference-note';
    note.textContent = '资料在此页展示；关闭后继续刚才的探索。场景为生态过程与形态的概念呈现。';
    content.append(heading, paragraph, source, note);
  }
  function requestClose() { if (panel.open) panel.close(); }
  panel.querySelector('button').addEventListener('click', requestClose);
  panel.addEventListener('click', event => {if(event.target === panel){const r=panel.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)requestClose();}});
  panel.addEventListener('close', () => {
    frame?.remove(); frame = null; content.replaceChildren();
    document.documentElement.style.overflow = previousOverflow;
    window.scrollTo({top:scrollY, behavior:'instant'}); pause(false);
    returnFocus?.focus({preventScroll:true});
  });
  addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame?.contentWindow) return;
    if (event.data?.type === 'amazon:close-habitat') requestClose();
  });
  document.addEventListener('click', event => {
    const path = event.composedPath();
    const reference = path.find(el => el?.matches?.('[data-ref-url]'));
    if (reference) {event.preventDefault();openReference(reference);return;}
    const anchor = path.find(el => el?.matches?.('a[href]'));
    if (!anchor) return;
    const url = new URL(anchor.getAttribute('href'), location.href);
    if (url.origin !== location.origin) {event.preventDefault();openReference({textContent:anchor.textContent,dataset:{refTitle:anchor.textContent,refUrl:url.href},closest:()=>anchor.parentElement});return;}
    if ((url.pathname.endsWith('/biodiversity.html') || url.hash==='#animal-observatory') && document.body.classList.contains('integrated-site')) {
      event.preventDefault();openHabitat(url.searchParams.get('animal'));
    } else if (embedded && anchor.classList.contains('return')) {
      event.preventDefault();window.parent.postMessage({type:'amazon:close-habitat'}, location.origin);
    }
  });
  if (location.hash === '#animal-observatory') openHabitat(new URLSearchParams(location.search).get('animal'));
})();
