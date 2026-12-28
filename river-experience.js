(() => {
  'use strict';
  const host=document.getElementById('river-exploration'), root=host?.shadowRoot||document, events=host||document;
  const $=s=>root.querySelector(s), $$=s=>[...root.querySelectorAll(s)];
  const steps=['river','plants','water','change'], app=$('#experience'),dialog=$('#knowledge');
  const state={step:'river',plant:'lily',water:.12,pressure:'healthy',yaw:0};
  const sources={water:'https://en.aguasamazonicas.org/wetlands/wetlands-types/flooded-forests',lily:'https://www.nparks.gov.sg/florafaunaweb/flora/2/5/2545',kew:'https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A605776-1/general-information',people:'https://www.amazonteam.org/storytelling-maps/',mapping:'https://www.amazonteam.org/mapping-with-indigenous-and-local-communities-to-help-protect-the-amazon/',carbon:'https://www.nature.com/articles/s41586-021-03629-6',drought:'https://science.nasa.gov/earth/climate-change/nasa-finds-amazon-drought-leaves-long-legacy-of-damage/'};
  const plants={
    lily:{latin:'Victoria amazonica',title:'一片叶，<br>浮起一个世界。',summary:'王莲在平静浅水中展开浮叶。靠近叶缘，观察这张绿色圆盘的结构。',tag:'浮叶 · 叶缘 · 叶脉',note:'认识亚马逊王莲',text:'亚马逊王莲是一种浮叶水生植物。叶片的边缘向上翻起，边缘缺口有助于排走叶面上的水。它的花在夜间开放，第一晚呈白色，第二晚转为粉色。场景着重呈现浮叶结构，未模拟完整开花过程。',source:sources.lily,sourceName:'新加坡国家公园局 · 王莲物种资料'},
    roots:{latin:'SEASONALLY FLOODED FOREST',title:'树根之下，<br>另一片森林。',summary:'部分亚马逊森林会随季节涨水而被淹。树根与林地的可见程度，随水位一起改变。',tag:'树干 · 根系 · 季节水线',note:'认识季节性淹水林',text:'亚马逊的淹水林具有不同的植物群落。淹水深度、持续时间与森林年龄等因素，影响群落的组成与多样性。并非所有雨林植物都适合长期淹水；画面中的树根为生态结构示意，不对应特定物种的耐淹阈值。',source:sources.water,sourceName:'Amazon Waters · 亚马逊淹水林'},
    canopy:{latin:'LEAVES / WATER / CARBON',title:'叶片之间，<br>水与碳在流动。',summary:'抬头看看林冠。植物通过光合作用吸收二氧化碳，也通过蒸腾参与森林的水分循环。',tag:'林冠 · 蒸腾 · 光合吸收',note:'叶片如何连接水与碳',text:'叶片通过气孔进行气体交换。光合作用吸收二氧化碳，蒸腾则将水分带回大气。高温与干旱压力可能削弱森林吸碳能力；具体响应取决于物种、环境与压力持续时间。此处的叶片是场景素材，不作为物种鉴定依据。',source:sources.drought,sourceName:'NASA · 干旱与亚马逊吸碳能力'}
  };
  let info='plant',tab='science',returnFocus=null,utterance=null,gesture=null;
  function announce(text){$('#app-status').textContent=text;}
  function emit(){Object.assign(app.dataset,{step:state.step,plant:state.plant,water:String(state.water),pressure:state.pressure,yaw:String(state.yaw)});events.dispatchEvent(new CustomEvent('river:state',{detail:{...state}}));}
  function stopAudio(){if('speechSynthesis'in window)speechSynthesis.cancel();utterance=null;$('#read-aloud').setAttribute('aria-pressed','false');$('#read-aloud').textContent='播放科普朗读';}
  function route(step,push=true){
    if(!steps.includes(step))step='river';
    const changed=state.step!==step;state.step=step;app.dataset.step=step;
    $$('.screen').forEach(el=>{el.hidden=el.id!==step;el.inert=el.hidden;});
    $$('.journey-bar [data-go]').forEach(b=>{if(b.dataset.go===step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
    $('#back').disabled=step==='river';$('#next').textContent=step==='change'?'继续看森林':'下一站';
    if(!host&&push&&location.hash!==`#${step}`)history.pushState(null,'',`#${step}`);
    if(changed){stopAudio();if(dialog.open)dialog.close();announce(['河流与生命','发现植物','感受水位','看见变化'][steps.indexOf(step)]);}
    emit();
  }
  function selectPlant(name,enter=false){
    if(!plants[name])return;state.plant=name;const p=plants[name];$('#plant-title').innerHTML=p.title;$('#plant-latin').textContent=p.latin;$('#plant-summary').textContent=p.summary;$('#plant-tag').textContent=p.tag;
    $$('[data-select]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.select===name)));
    if(enter)route('plants');else emit();
  }
  function setWater(v){
    state.water=Math.max(0,Math.min(1,v));const at=state.water<.3?0:state.water<.72?1:2;
    const labels=['退水期','涨水期','高水期'];$('#water-state').textContent=labels[at];$('#water-slider').setAttribute('aria-valuenow',String(Math.round(state.water*100)));$('#water-slider').setAttribute('aria-valuetext',labels[at]);
    $('#water-copy').textContent=['退水时，林地与树根露出。季节性淹水林并非一年到头都在水下。','水位上升，林下空间逐渐被水覆盖。不同植物对淹水的适应方式并不相同。','高水期，部分林下空间成为水域。淹水深度与持续时间会影响这里的植物群落。'][at];
    $$('[data-level]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===at)));app.style.setProperty('--water-level',state.water);emit();
  }
  function pressure(name){
    if(!['healthy','warming','clearing'].includes(name))return;state.pressure=name;app.dataset.pressure=name;
    const texts={healthy:['回看刚才的河岸。选择一种环境压力，比较水分、植被与碳循环的变化。','水 · 植物 · 碳','留住连续的森林，<br>也留住生命之间的连接。'],warming:['持续高温和干旱可能抑制光合吸收、增加树木死亡。森林的吸碳能力因此可能减弱。','升温 · 缺水 · 吸收承压','水分退去，<br>叶片承受更多压力。'],clearing:['砍伐减少持续吸碳的树木。残留生物质的分解或燃烧释放储存的碳，也扰动水分循环。','林冠破碎 · 储碳损失','河道依然蜿蜒，<br>两岸的连接正在消失。']};
    $('#change-copy').textContent=texts[name][0];$('#pressure-label').textContent=texts[name][1];$('#pressure-note').innerHTML=texts[name][2];$$('[data-pressure]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pressure===name)));emit();
  }
  const link=(url,text)=>/^https?:/.test(url)?`<span class="source-citation">资料来源：${text}</span>`:`<a href="${url}">${text}</a>`;
  function renderInfo(){
    stopAudio();$('#audio-status').textContent='';$('#knowledge').scrollTop=0;
    $$('.knowledge-tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
    $('.knowledge-tabs').hidden=info==='sources';$('.audio-panel').hidden=tab==='people'||info==='sources';
    if(tab==='people'&&info!=='sources'){
      $('#knowledge-kicker').textContent='PEOPLE / PLACES / STORIES';$('#knowledge-title').textContent='这条河，也承载着人的记忆。';
      $('#knowledge-content').innerHTML=`<p>从认识一株植物，走向认识生活在森林里的人。社区成员对地点的命名、口述历史与绘制的地图，让森林呈现出生活与记忆的维度。</p><h3>认识一位讲述者</h3><p>Keeng Kumu 是一位 Waiwai 原住民制图专家。Amazon Conservation Team 的公开故事地图介绍了他的人生与行旅。社区成员的讲述与参与式制图，帮助记录他们与森林的联系。</p>${link(sources.people,'ACT · Keeng Kumu 公开故事')}<h3>听见真实的声音</h3><p>此处整理公开故事的背景资料。目前未收录获授权的原住民录音，科普朗读使用普通话合成语音。故事中的地点与本页概念河岸不代表同一实地。</p>${link(sources.mapping,'ACT · 社区地图与口述历史项目')}`;return;
    }
    $('#knowledge-kicker').textContent=info==='sources'?'RESEARCH / CREDITS':'FIELD NOTES / 科学观察';
    if(info==='plant'){
      const p=plants[state.plant];$('#knowledge-title').textContent=p.note;$('#knowledge-content').innerHTML=`<p>${p.text}</p>${link(p.source,p.sourceName)}<p class="caption">三维模型为形态与生态过程的概念呈现，不是实地扫描或实时监测。</p>`;
    }else if(info==='water'){
      $('#knowledge-title').textContent='森林也有随水位变化的季节';$('#knowledge-content').innerHTML=`<p>亚马逊部分沿岸森林会发生季节性淹水。森林群落与水的关系，受到淹水深度、持续时间等因素影响。手指控制的是一次概念性的水位变化，不是灾害模拟，也不能据此判断所有植物的生存状况。</p>${link(sources.water,'Amazon Waters · 淹水林的生态特征')}`;
    }else if(info==='metric-water'){
      $('#knowledge-title').textContent='水分，重新回到森林';$('#knowledge-content').innerHTML=`<p>概览中的“约一半”，沿用原页面所引综述对亚马逊降水中蒸散水分再循环比例的估计。树木把水分带回大气，水汽再参与降水。这是流域尺度的概括，不代表每一处河岸或每一个季节都相同。</p>${link('https://doi.org/10.1126/science.abo5003','Albert 等 · 亚马逊生态变化综述')}`;
    }else if(info==='metric-carbon'){
      $('#knowledge-title').textContent='森林与土壤，储存着碳';$('#knowledge-content').innerHTML=`<p>概览中的 180±30 GtC，沿用原页面所引综述对亚马逊森林与土壤储碳的估计。1 GtC 是十亿吨碳。这里表示储存的碳量，不是每年吸收的碳量。继续进入森林变化与碳循环章节，观察储碳和持续吸收为何会受到压力。</p>${link('https://doi.org/10.1126/science.abo5003','Albert 等 · 亚马逊生态变化综述')}`;
    }else if(info==='carbon'){
      $('#knowledge-title').textContent='从一片叶，看见碳循环';$('#knowledge-content').innerHTML=`<p>树木在生长中吸收并储存碳。持续高温与干旱可能降低森林吸碳能力。砍伐则直接减少树木，生物质分解或燃烧也会释放碳。两种压力的作用机制不同，可以回到场景中分别比较。</p>${link(sources.carbon,'Gatti 等 · 森林砍伐、气候变化与碳源')}<br>${link(sources.drought,'NASA · 干旱造成的长期影响')}`;
    }else{
      $('#knowledge-title').textContent='沿河探索的资料与说明';$('#knowledge-content').innerHTML=`<p>河道形态取自用户提供的亚马逊卫星参考图；热点位置、三维植物、季节水位与压力情景均为叙事与机制示意。物种数据、照片署名及模型来源保留在本页的资料章节。</p><ul><li>${link(sources.water,'Amazon Waters · 季节性淹水林')}</li><li>${link(sources.lily,'NParks · 亚马逊王莲')}</li><li>${link(sources.kew,'Kew · 王莲分类与形态')}</li><li>${link(sources.people,'ACT · 原住民故事地图')}</li><li>${link(sources.carbon,'Gatti 等 · 森林碳源研究')}</li><li>${link(sources.drought,'NASA · 干旱与吸碳能力')}</li></ul><p>${link('#forest-data','沿河数据与原有森林研究')} · ${link('#sources','完整素材署名与研究资料')} · ${link('#rainforest-residents','进入雨林居民章节')}</p>`;
    }
  }
  function openInfo(kind){info=kind==='people'?'plant':kind;tab=kind==='people'?'people':'science';returnFocus=root.activeElement||document.activeElement;renderInfo();dialog.showModal();}
  $$('[data-go]').forEach(b=>b.addEventListener('click',()=>route(b.dataset.go)));
  $$('[data-plant]').forEach(b=>b.addEventListener('click',()=>selectPlant(b.dataset.plant,true)));
  $$('[data-select]').forEach(b=>b.addEventListener('click',()=>selectPlant(b.dataset.select)));
  $$('[data-level]').forEach(b=>b.addEventListener('click',()=>setWater(Number(b.dataset.level))));
  $$('[data-pressure]').forEach(b=>b.addEventListener('click',()=>pressure(b.dataset.pressure)));
  $$('[data-info]').forEach(b=>b.addEventListener('click',()=>openInfo(b.dataset.info)));
  $$('[data-tab]').forEach(b=>b.addEventListener('click',()=>{tab=b.dataset.tab;renderInfo();}));
  $('#open-sources')?.addEventListener('click',()=>openInfo('sources'));
  $('#back').addEventListener('click',()=>route(steps[Math.max(0,steps.indexOf(state.step)-1)]));
  $('#next').addEventListener('click',()=>{if(host&&state.step==='change'){document.getElementById('forest-story').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});return;}route(steps[(steps.indexOf(state.step)+1)%steps.length]);});
  $('.close-dialog').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{stopAudio();returnFocus?.focus();});
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
  $('#read-aloud').addEventListener('click',()=>{
    if(utterance){stopAudio();$('#audio-status').textContent='朗读已停止';return;}
    if(!('speechSynthesis'in window)||!('SpeechSynthesisUtterance'in window)){$('#audio-status').textContent='此浏览器不支持语音朗读，可直接阅读上方完整文字。';return;}
    const voices=speechSynthesis.getVoices(),voice=voices.find(v=>/^zh/.test(v.lang));
    if(!voice){$('#audio-status').textContent='设备暂未提供中文语音，可阅读上方完整文字。';return;}
    const text=[...$('#knowledge-content').querySelectorAll('p')].map(p=>p.textContent).join(' ');utterance=new SpeechSynthesisUtterance(text);utterance.lang='zh-CN';utterance.voice=voice;utterance.rate=.9;
    $('#read-aloud').setAttribute('aria-pressed','true');$('#read-aloud').textContent='停止朗读';$('#audio-status').textContent='正在播放普通话科普朗读';
    utterance.onend=()=>{stopAudio();$('#audio-status').textContent='朗读结束';};utterance.onerror=()=>{stopAudio();$('#audio-status').textContent='语音暂时不可用，可阅读上方完整文字。';};speechSynthesis.speak(utterance);
  });
  root.addEventListener('click',event=>{
    const anchor=event.target.closest('a[href^="#"]');if(!anchor||!host)return;
    const destination=document.getElementById(anchor.getAttribute('href').slice(1));if(!destination)return;
    event.preventDefault();if(dialog.open)dialog.close();
    destination.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  });
  const waterGesture=$('#water-slider');
  app.addEventListener('pointerdown',event=>{
    if(event.target.closest('button,a,dialog,header,footer,.story-copy,.portrait-guide')||event.isPrimary===false)return;
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,startWater:state.water,startYaw:state.yaw,water:state.step==='water'&&!!event.target.closest('#water-gesture'),target:event.target};event.target.setPointerCapture?.(event.pointerId);
  });
  app.addEventListener('pointermove',event=>{
    if(!gesture||event.pointerId!==gesture.id)return;
    if(gesture.water)setWater(gesture.startWater+(gesture.y-event.clientY)/Math.max(150,innerHeight*.5));
    else if(state.step==='plants'){state.yaw=Math.max(-.65,Math.min(.65,gesture.startYaw+(event.clientX-gesture.x)/innerWidth*2));emit();}
  });
  app.addEventListener('pointerup',event=>{
    if(!gesture||event.pointerId!==gesture.id)return;const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
    if(!gesture.water&&state.step!=='plants'&&Math.abs(dx)>85&&Math.abs(dx)>Math.abs(dy)*1.5)route(steps[Math.max(0,Math.min(3,steps.indexOf(state.step)+(dx<0?1:-1)))]);gesture=null;
  });
  app.addEventListener('pointercancel',()=>{gesture=null;});
  waterGesture.addEventListener('keydown',event=>{const keys={ArrowUp:.08,ArrowRight:.08,ArrowDown:-.08,ArrowLeft:-.08};if(event.key in keys){event.preventDefault();event.stopPropagation();setWater(state.water+keys[event.key]);}else if(event.key==='Home'||event.key==='End'){event.preventDefault();setWater(event.key==='Home'?0:1);}});
  root.addEventListener('keydown',event=>{if(dialog.open||event.target.closest('button,a,[role=slider]'))return;if(event.key==='ArrowRight')route(steps[Math.min(3,steps.indexOf(state.step)+1)]);if(event.key==='ArrowLeft')route(steps[Math.max(0,steps.indexOf(state.step)-1)]);});
  $('#fullscreen')?.addEventListener('click',async()=>{
    try{if(document.fullscreenElement){await document.exitFullscreen();return;}if(app.requestFullscreen){await app.requestFullscreen();if(screen.orientation?.lock)try{await screen.orientation.lock('landscape');}catch{}}else announce('请旋转手机至横屏；当前浏览器不支持网页全屏。');}catch{announce('请旋转手机至横屏继续体验。');}
  });
  document.addEventListener('fullscreenchange',()=>{if($('#fullscreen'))$('#fullscreen').textContent=document.fullscreenElement?'退出全屏':'横屏全屏';});
  $('#portrait-continue')?.addEventListener('click',()=>{$('#portrait-guide')?.classList.add('dismissed');try{sessionStorage.setItem('river-portrait','continue');}catch{}});
  try{if(sessionStorage.getItem('river-portrait'))$('#portrait-guide')?.classList.add('dismissed');}catch{}
  const fromHash=()=>{const hash=location.hash.slice(1);if(hash==='sources'){route('river',false);openInfo('sources');}else route(steps.includes(hash)?hash:hash==='forest-data'?'plants':'river',false);};
  if(!host){addEventListener('popstate',fromHash);addEventListener('hashchange',fromHash);}events.addEventListener('river:pause',()=>{stopAudio();gesture=null;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAudio();gesture=null;}});addEventListener('pagehide',stopAudio);
  selectPlant('lily');setWater(.12);pressure('healthy');if(host)route('river',false);else fromHash();
})();
