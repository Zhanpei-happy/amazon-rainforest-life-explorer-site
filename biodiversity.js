import {createAnimalReveal} from './biodiversity-visibility.js?v=54';
import * as T from './vendor/three.module.min.js';
import {buildBiodiversity} from './biodiversity-world.js?v=74';

const canvas=document.querySelector('#habitat'),status=document.querySelector('#scene-status'),reset=document.querySelector('#overview'),buttons=[...document.querySelectorAll('[data-animal]')],motion=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:960px), (pointer:coarse)').matches;
const info={
  roots:{name:"根系，沿地势延伸。",latin:"ROOTS / FOREST FLOOR",description:"从树干基部到逐渐变细的侧根，观察分叉、入土连接，以及土丘、浅沟与洼地的高低变化。",url:"https://www.worldwildlife.org/places/amazon/"},
  overview:{name:'生命，在此交织。',latin:'AMAZON RAINFOREST',description:'穿过阔叶、棕榈与藤蔓，寻找雨林里的动物。选择一位居民，让镜头带你靠近。',url:'https://www.worldwildlife.org/places/amazon/'},
  macaw:{name:'金刚鹦鹉',latin:'Ara macao',description:'红色羽毛间藏着金黄与蓝色。它用强壮的弯喙打开坚果和种子，在林冠与河流附近活动。',url:'https://www.rainforest-alliance.org/species/macaw/'},
  jaguar:{name:'美洲豹',latin:'Panthera onca',description:'亚马逊雨林是这种大型猫科动物的重要栖息地。玫瑰状斑纹，让它融入林间斑驳的光影。',url:'https://www.fws.gov/species/jaguar-panthera-onca'},
  frog:{name:'亚马逊乳蛙',latin:'Trachycephalus resinifictrix',description:'树栖的雨林居民，宽大的趾垫帮助它攀附枝叶。繁殖时，它会利用树洞等处的积水。',url:'https://www.sfzoodocents.org/notebook/FactSheets/AMPHIBIA/FrogAmazonMilk.pdf'},
  morpho:{name:'蓝闪蝶',latin:'Morpho spp.',description:'翅面的微细结构反射出闪烁的蓝色。合起翅膀时，褐色的翅背又让它隐入森林背景。',url:'https://www.nhm.ac.uk/discover/spotlight-blue-morpho.html'}
};
const requestedAnimal=new URLSearchParams(location.search).get('animal');
const initialAnimal=['macaw','jaguar','frog','morpho'].includes(requestedAnimal)?requestedAnimal:'overview';
let renderer,world,scene,camera,frame=0,last=0,time=0,disposed=false,failed=false,selected='overview',settling=false,suspended=false,reveal;const jaguarBounds=new T.Box3();
const target={focus:new T.Vector3(),yaw:0,pitch:0,distance:15},current={focus:new T.Vector3(),yaw:0,pitch:0,distance:15},pointers=new Map(),raycaster=new T.Raycaster(),ndc=new T.Vector2();let drag=null,pinch=0;
const clamp=T.MathUtils.clamp;
function showInfo(id){selected=id;document.body.dataset.animal=id;document.querySelector('.species-info').scrollTop=0;document.querySelector('#terrain-view').setAttribute('aria-pressed',String(id==='roots'));const item=info[id];document.querySelector('#species-name').textContent=item.name;document.querySelector('#latin').textContent=item.latin;document.querySelector('#description').textContent=item.description;document.querySelector('#category').textContent=id==='overview'?'走进物种多样性':'亚马逊雨林居民';const source=document.querySelector('#species-source');source.dataset.refUrl=item.url;source.dataset.refTitle=item.name;source.textContent=id==='overview'?'了解雨林生态':id==='roots'?'地形与根系说明':'了解这位居民';buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.animal===id)));}
function focus(id){showInfo(id);if(!world||failed)return;frameCamera();const view=world.views[id];target.focus.copy(view.target);target.yaw=view.yaw;target.pitch=view.pitch;target.distance=view.distance;settling=true;if(motion.matches)copyTarget();wake();}
function copyTarget(){current.focus.copy(target.focus);for(const k of ['yaw','pitch','distance'])current[k]=target[k];settling=false;}
function fallback(){if(failed)return;failed=true;cancelAnimationFrame(frame);frame=0;document.body.classList.add('is-fallback');status.hidden=false;status.textContent='当前设备暂不能显示3D，仍可选择下方动物查看物种资料。';document.querySelector('#hint').textContent='选择动物，了解雨林居民';reset.disabled=true;}
function wake(){if(!frame&&!disposed&&!failed&&!document.hidden&&!suspended)frame=requestAnimationFrame(draw);}
function draw(now){frame=0;if(disposed||failed||document.hidden||suspended)return;const dt=Math.min(.06,last?(now-last)/1000:1/30);last=now;time+=dt;const mix=motion.matches?1:1-Math.exp(-dt*6);current.focus.lerp(target.focus,mix);for(const k of ['yaw','pitch','distance'])current[k]+=(target[k]-current[k])*mix;settling=current.focus.distanceToSquared(target.focus)>.00001||['yaw','pitch','distance'].some(k=>Math.abs(current[k]-target[k])>.0005);const cp=Math.cos(current.pitch);camera.position.set(current.focus.x+Math.sin(current.yaw)*cp*current.distance,current.focus.y+Math.sin(current.pitch)*current.distance,current.focus.z+Math.cos(current.yaw)*cp*current.distance);camera.lookAt(current.focus);world.update(time,motion.matches);camera.updateMatrixWorld();reveal?.update(camera,world.getJaguarBounds(jaguarBounds),selected==='jaguar',dt);try{renderer.render(scene,camera);status.hidden=true}catch(error){console.warn('Rainforest renderer unavailable',error);fallback();return}if(!motion.matches||settling)wake();}
function frameCamera(){
  const w=canvas.clientWidth,h=canvas.clientHeight;camera.aspect=w/h;
  if(w<=960&&h>w){const top=document.querySelector('.species-info').getBoundingClientRect().top,readingTop=top>h*.25?top:h*.58,center=Math.max(h*.23,Math.min(h*.37,(readingTop+76)*.5));camera.fov=h<740?68:62;camera.setViewOffset(w,h,0,h*.5-center,w,h);}
  else{camera.fov=mobile?58:selected==='overview'?56:50;camera.clearViewOffset();if(selected==='jaguar')camera.setViewOffset(w,h,-w*.10,0,w,h);}
  camera.updateProjectionMatrix();
}
function resize(){if(!renderer||failed)return;renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);frameCamera();wake();}
// Keep yaw unbounded so animal views can orbit continuously through full turns.
function moveCamera(dx,dy){target.yaw-=dx*.005;target.pitch=clamp(target.pitch+dy*.004,-1.2,1.2);if(motion.matches)copyTarget();wake();}
function zoom(ratio){target.distance=clamp(target.distance*ratio,2.2,world?.views.overview.distance??16);if(motion.matches)copyTarget();wake();}
if(mobile){document.querySelector('#hint').textContent='单指环绕360°观察 · 双指缩放 · 选择动物';canvas.setAttribute('aria-label','三维雨林。点击下方动物按钮定位；单指拖动可连续环绕360度观察，双指捏合缩放，回到全景按钮恢复视角。');}
buttons.forEach(b=>{
  b.addEventListener('click',event=>{
    if(window.parent!==window){
      // The integrated chapter is an iframe. Send the choice to the parent
      // instead of relying on target=_top navigation from a srcdoc document.
      event.preventDefault();
      // srcdoc has an opaque origin ("null"), so a concrete target origin
      // throws. The parent validates the exact iframe source and allowlisted ID.
      window.parent.postMessage({type:'amazon:open-animal',animal:b.dataset.animal},'*');
      return;
    }
    focus(b.dataset.animal);
  });
});reset.addEventListener('click',()=>focus('overview'));document.querySelector('#terrain-view').addEventListener('click',()=>focus('roots'));
canvas.addEventListener('pointerdown',e=>{if(failed||e.button>0)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');if(pointers.size===1)drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};else{if(drag)drag.moved=true;const p=[...pointers.values()];pinch=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>=2){const p=[...pointers.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);if(pinch>0&&d>0)zoom(pinch/d);pinch=d;return}if(drag){if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>7)drag.moved=true;moveCamera(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;}});
function release(e){const tap=e.type==='pointerup'&&pointers.size===1&&drag&&!drag.moved;pointers.delete(e.pointerId);if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(!pointers.size){canvas.classList.remove('dragging');drag=null;pinch=0;}else{const p=[...pointers.values()][0];drag={x:p.x,y:p.y,startX:p.x,startY:p.y,moved:true};pinch=0;}if(tap&&world&&!failed){const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);scene.updateMatrixWorld(true);raycaster.setFromCamera(ndc,camera);const hit=raycaster.intersectObjects(world.hits,false)[0];if(hit)focus(hit.object.userData.animal);}}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('wheel',e=>{if(failed)return;e.preventDefault();const factor=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;zoom(Math.exp(clamp(e.deltaY*factor,-300,300)*.001));},{passive:false});
canvas.addEventListener('keydown',e=>{if(failed)return;let handled=true;switch(e.key){case'ArrowLeft':moveCamera(-30,0);break;case'ArrowRight':moveCamera(30,0);break;case'ArrowUp':moveCamera(0,-20);break;case'ArrowDown':moveCamera(0,20);break;case'+':case'=':zoom(.9);break;case'-':zoom(1.1);break;case'Escape':focus('overview');break;default:handled=false}if(handled)e.preventDefault();});
addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){cancelAnimationFrame(frame);frame=0;}else wake();});motion.addEventListener('change',()=>{last=0;if(motion.matches)copyTarget();wake();});
addEventListener('message',event=>{if(event.origin!==location.origin||event.source!==window.parent||window.parent===window||event.data?.type!=='amazon:chapter-visibility')return;suspended=!event.data.visible;last=0;if(suspended){cancelAnimationFrame(frame);frame=0;}else wake();});
addEventListener('pagehide',e=>{if(e.persisted)return;disposed=true;cancelAnimationFrame(frame);world?.dispose();renderer?.dispose();});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});
addEventListener('error',event=>{if(event.error||event.filename?.includes('biodiversity'))fallback();});
addEventListener('unhandledrejection',()=>fallback());
try{
  renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'low-power',stencil:false,preserveDrawingBuffer:false});renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.25:1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  scene=new T.Scene();scene.background=new T.Color('#405a3e');scene.fog=new T.Fog('#405a3e',30,78);camera=new T.PerspectiveCamera(mobile?62:50,1,.1,110);
  scene.add(new T.HemisphereLight('#e3edbf','#173827',1.35));const sun=new T.DirectionalLight('#ffe2a4',3.6);sun.position.set(-7,14,8);sun.target.position.set(0,0,-5);sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048);Object.assign(sun.shadow.camera,{left:-18,right:18,top:22,bottom:-18,near:.5,far:80});sun.shadow.normalBias=.035;sun.shadow.bias=-.00015;sun.shadow.camera.updateProjectionMatrix();scene.add(sun,sun.target);const rim=new T.DirectionalLight('#99cdb1',.8);rim.position.set(8,5,-7);scene.add(rim);
  world=buildBiodiversity(T,mobile);scene.add(world.root);reveal=createAnimalReveal(T,world.root,renderer);focus(initialAnimal);copyTarget();resize();
  setTimeout(()=>{if(!disposed&&!failed&&!status.hidden){suspended=false;wake();if(!frame)fallback();}},8000);
  const morphoStatus=document.querySelector('#morpho-status');morphoStatus.hidden=false;morphoStatus.textContent='蓝闪蝶正在进入场景…';
  import('./biodiversity-morpho.js?v=34').then(({loadMorpho})=>loadMorpho(world,renderer,()=>disposed||failed)).then(loaded=>{if(!loaded||disposed||failed)return;document.body.dataset.morpho='ready';morphoStatus.hidden=true;if(selected==='morpho')focus('morpho');wake();}).catch(error=>{if(disposed||failed)return;morphoStatus.textContent='蓝闪蝶模型暂未加载，请刷新重试。';console.warn('Morpho model unavailable',error);});
  const macawStatus=document.querySelector('#macaw-status');macawStatus.hidden=false;macawStatus.textContent='金刚鹦鹉正在进入场景…';
  import('./biodiversity-macaw.js?v=33').then(({loadMacaw})=>loadMacaw(world,renderer,()=>disposed||failed)).then(loaded=>{if(!loaded||disposed||failed)return;document.body.dataset.macaw='ready';macawStatus.hidden=true;if(selected==='macaw')focus('macaw');wake();}).catch(error=>{if(disposed||failed)return;macawStatus.textContent='鹦鹉模型暂未加载，请刷新重试。';console.warn('Macaw model unavailable',error);});
  const frogStatus=document.querySelector('#frog-status');frogStatus.hidden=false;frogStatus.textContent='亚马逊乳蛙正在进入场景…';
  import('./biodiversity-frog.js?v=38').then(({loadFrog})=>loadFrog(world,renderer,()=>disposed||failed)).then(loaded=>{if(!loaded||disposed||failed)return;document.body.dataset.frog='ready';frogStatus.hidden=true;if(selected==='frog')focus('frog');wake();}).catch(error=>{if(disposed||failed)return;frogStatus.textContent='乳蛙模型暂未加载，请刷新重试。';console.warn('Frog model unavailable',error);});
  world.habitat.enrich(renderer,()=>disposed||failed,world.root.getObjectByName('forest floor')).then(ready=>{if(disposed||failed)return;if(ready){world.refineUnderstory();reveal?.refresh();world.landscape.matchGround(world.root.getObjectByName('forest floor').material);renderer.shadowMap.needsUpdate=true;}if(world.habitat.environment){scene.environment=world.habitat.environment;scene.environmentIntensity=.4;}wake();}).catch(error=>console.warn('Detailed habitat textures unavailable',error));
  const modelStatus=document.querySelector('#model-status');modelStatus.hidden=false;modelStatus.textContent='美洲豹正在走入雨林…';document.body.dataset.jaguar='loading';
  import('./biodiversity-jaguar.js?v=30').then(({loadJaguar})=>loadJaguar(world,renderer,()=>disposed||failed)).then(loaded=>{if(!loaded||disposed||failed)return;document.body.dataset.jaguar='ready';modelStatus.hidden=true;if(selected==='jaguar')focus('jaguar');wake();}).catch(error=>{if(disposed||failed)return;document.body.dataset.jaguar='fallback';modelStatus.textContent='美洲豹模型暂未加载，请刷新重试。';console.warn('Jaguar model unavailable',error);});
}catch(error){console.warn('Rainforest scene unavailable',error);fallback();}
