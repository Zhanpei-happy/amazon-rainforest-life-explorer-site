import * as T from './vendor/three.module.min.js';
import {buildRainforest} from './rainforest-world.js';
import {buildRiverRootTree} from './river-root-tree.js?v=53';

const host=document.getElementById('river-exploration'),root=host?.shadowRoot||document,events=host||document;
const canvas=root.querySelector('#river-world'),app=root.querySelector('#experience'),status=root.querySelector('#scene-status');
let renderer,world,raf=0,disposed=false,inView=true,suspended=false,visible=!document.hidden;
const state={...app.dataset},reduced=matchMedia('(prefers-reduced-motion:reduce)');
let targetWater=Number(state.water)||.12,waterValue=targetWater,climate=0,clearing=0,yaw=0,last=0,sceneTime=0;
const camera=new T.PerspectiveCamera(48,1,.1,150),scene=new T.Scene();scene.background=new T.Color('#304b3c');scene.fog=new T.FogExp2('#304b3c',.018);
const aim=new T.Vector3(-1,.5,0),desiredAim=aim.clone(),desiredCamera=new T.Vector3(8,4,12),resources=[];
try{renderer=new T.WebGLRenderer({canvas,antialias:devicePixelRatio<2,powerPreference:'default'});}catch{fallback();}
function fallback(){
  app.dataset.renderer='fallback';status.textContent='简化场景 · 植物介绍与水位交互仍可使用';
  const surface=document.createElement('div');surface.className='fallback-water';surface.setAttribute('aria-hidden','true');app.prepend(surface);
  events.addEventListener('river:state',event=>surface.style.setProperty('--level',event.detail.water));
}
if(renderer){
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
  scene.add(new T.HemisphereLight('#e0eac2','#253824',1.8));const sun=new T.DirectionalLight('#ffe6ab',2.4);sun.position.set(-9,20,8);scene.add(sun);const fill=new T.DirectionalLight('#b1d9cb',.7);fill.position.set(8,6,4);scene.add(fill);
  camera.position.copy(desiredCamera);camera.lookAt(aim);
  const time={value:0};
  const waterMaterial=new T.MeshPhysicalMaterial({color:'#254e39',roughness:.37,metalness:0,clearcoat:.3,clearcoatRoughness:.3,transparent:true,opacity:.92,side:T.DoubleSide,envMapIntensity:.5});
  waterMaterial.onBeforeCompile=shader=>{
    shader.uniforms.uTime=time;shader.vertexShader='uniform float uTime;varying vec2 waterUV;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwaterUV=uv;transformed.z+=sin(position.x*1.4+uTime*.9)*.017+cos(position.y*1.7-uTime*.7)*.014;');
    shader.fragmentShader='uniform float uTime;varying vec2 waterUV;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat lines=pow(.5+.5*sin(waterUV.y*480.-uTime*1.4+sin(waterUV.x*110.)*2.),18.);diffuseColor.rgb+=vec3(.045,.065,.032)*lines;');
  };
  const flood=new T.Mesh(new T.PlaneGeometry(120,120,80,80),waterMaterial);flood.rotation.x=-Math.PI/2;flood.position.set(0,-1.3,-25);scene.add(flood);
  const riverGeometry=new T.PlaneGeometry(3.1,115,12,100),rp=riverGeometry.attributes.position;
  for(let i=0;i<rp.count;i++)rp.setX(i,rp.getX(i)+Math.sin(rp.getY(i)*.075)*1.2);riverGeometry.computeVertexNormals();
  const river=new T.Mesh(riverGeometry,waterMaterial);river.rotation.x=-Math.PI/2;river.position.set(0,-1.17,-30);scene.add(river);
  const pads=new T.Group();scene.add(pads);
  function leafMap(){
    const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');ctx.fillStyle='#47764a';ctx.fillRect(0,0,512,512);
    const gradient=ctx.createRadialGradient(256,256,15,256,256,258);gradient.addColorStop(0,'#82a651');gradient.addColorStop(.5,'#618d42');gradient.addColorStop(1,'#365e37');ctx.fillStyle=gradient;ctx.fillRect(0,0,512,512);
    let seed=54;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
    for(let i=0;i<1800;i++){ctx.fillStyle=rnd()>.5?'#a2b76813':'#142f2310';ctx.beginPath();ctx.ellipse(rnd()*512,rnd()*512,1+rnd()*6,1+rnd()*5,0,0,Math.PI*2);ctx.fill();}
    for(let i=0;i<32;i++){const a=i/32*Math.PI*2,x=256+Math.cos(a)*252,y=256+Math.sin(a)*252;ctx.strokeStyle='#b8c47466';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(256,256);ctx.lineTo(x,y);ctx.stroke();for(let j=2;j<8;j++){const r=j*30,px=256+Math.cos(a)*r,py=256+Math.sin(a)*r;ctx.lineWidth=.55;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(256+Math.cos(a+.07)*Math.min(254,r+45),256+Math.sin(a+.07)*Math.min(254,r+45));ctx.stroke();}}
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;resources.push(tex);return tex;
  }
  const padMat=new T.MeshStandardMaterial({map:leafMap(),color:'#cbdc9f',roughness:.57,side:T.DoubleSide});
  const rimMat=new T.MeshStandardMaterial({color:'#59814a',roughness:.72,side:T.DoubleSide});
  function pad(radius,x,z,angle){
    const g=new T.Group(),shape=new T.Shape(),gap=.045;
    shape.moveTo(0,0);for(let i=0;i<=100;i++){const a=gap+i/100*(Math.PI*2-gap*2);shape.lineTo(Math.cos(a)*radius,Math.sin(a)*radius);}shape.closePath();
    const geo=new T.ShapeGeometry(shape,80),uv=geo.attributes.uv,pos=geo.attributes.position;
    for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/(radius*2)+.5,pos.getY(i)/(radius*2)+.5);
    const disk=new T.Mesh(geo,padMat);disk.rotation.x=-Math.PI/2;g.add(disk);
    const rimPoints=[];for(let i=0;i<=100;i++){const a=gap+i/100*(Math.PI*2-gap*2);rimPoints.push(new T.Vector3(Math.cos(a)*radius,.07,Math.sin(a)*radius));}
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rimPoints),100,.07,6,false),rimMat));
    g.position.set(x,0,z);g.rotation.y=angle;pads.add(g);return g;
  }
  pad(1.4,0,2.2,.4);pad(.9,1.9,.6,2.3);pad(.72,-1.15,-.3,1.2);pad(.48,.9,-2.3,3.4);
  const stemMat=new T.MeshStandardMaterial({color:'#536139',roughness:.9});const stems=new T.Group();scene.add(stems);
  const stemMesh=new T.Mesh(new T.CylinderGeometry(.024,.035,3,8),stemMat);stemMesh.position.set(0,-1,2.2);stems.add(stemMesh);
  const focal=new T.Group();scene.add(focal);const loader=new T.TextureLoader();
  const bark=loader.load('./textures/bark_brown_02-color.jpg');bark.colorSpace=T.SRGBColorSpace;bark.wrapS=bark.wrapT=T.RepeatWrapping;bark.repeat.set(2,4);resources.push(bark);
  const normal=loader.load('./textures/bark_brown_02-normal.jpg');normal.wrapS=normal.wrapT=T.RepeatWrapping;normal.repeat.set(2,4);resources.push(normal);bark.anisotropy=normal.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const barkMat=new T.MeshStandardMaterial({map:bark,normalMap:normal,normalScale:new T.Vector2(.65,.65),roughness:.92,color:'#88936d'});
  focal.add(buildRiverRootTree(T,barkMat));
  // A leaf cluster uses the existing scanned leaf geometry, without identifying it as a species.
  const leaves=new T.Group();focal.add(leaves);let leafMaterial;
  fetch('./models/broadleaf/canopy-leaves.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(items=>{
    if(disposed)return;const tex=loader.load('./models/broadleaf/textures/potted_plant_02_leaves_diff_1k.jpg');tex.colorSpace=T.SRGBColorSpace;resources.push(tex);leafMaterial=new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,alphaTest:.35,roughness:.7,color:'#a5bc87'});
    for(let i=0;i<42;i++){const item=items[i%items.length],g=new T.BufferGeometry();for(const key of ['position','normal','uv'])g.setAttribute(key,new T.Float32BufferAttribute(item[key],key==='uv'?2:3));g.setIndex(item.index);const mesh=new T.Mesh(g,leafMaterial);const a=i*2.4;mesh.position.set(3+Math.cos(a)*(i%4*.5+.7),5.3+(i%7)*.39,-2+Math.sin(a)*1.5);mesh.rotation.set(-.7+i%3*.4,a,.25);mesh.scale.setScalar(1.4+i%3*.3);leaves.add(mesh);}
  }).catch(()=>{});
  // Specks suggest moisture and carbon exchange; the full particle story remains in forest.html.
  const p=new Float32Array(330*3);for(let i=0;i<p.length;i+=3){p[i]=Math.sin(i*12.13)*10;p[i+1]=Math.abs(Math.sin(i*4.42))*8;p[i+2]=-Math.abs(Math.cos(i*8.12))*22;}
  const motes=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(p,3)),new T.PointsMaterial({color:'#d4dfa5',size:.035,transparent:true,opacity:.3,depthWrite:false}));scene.add(motes);
  const sunbeam=new T.Mesh(new T.ConeGeometry(2.1,18,24,1,true),new T.MeshBasicMaterial({color:'#e7de9f',transparent:true,opacity:.035,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));sunbeam.position.set(-2,8,-7);sunbeam.rotation.z=-.4;scene.add(sunbeam);
  function resize(){const w=app.clientWidth,h=app.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();requestFrame();}
  function apply(next){Object.assign(state,next);targetWater=Number(state.water)||0;const plant=state.step==='water'?'roots':state.plant;
    if(state.step==='change'){desiredCamera.set(8,5.8,15);desiredAim.set(-1.3,1,-3);}
    else if(plant==='lily'){desiredCamera.set(7,5.5,10);desiredAim.set(-1.8,-.3,.6);}
    else if(plant==='roots'){desiredCamera.set(10,3.2,9);desiredAim.set(-.4,.9,-2);}
    else{desiredCamera.set(9,6.8,10);desiredAim.set(-.3,5,-2);}
    yaw=Number(state.yaw)||0;requestFrame();
  }
  function requestFrame(){if(!raf&&!disposed&&visible)raf=requestAnimationFrame(frame);}
  function frame(now){
    raf=0;if(disposed||!visible)return;const dt=Math.min(.05,last?(now-last)/1000:.016);last=now;const f=reduced.matches?1:1-Math.exp(-dt*3);
    const active=state.step!=='river';
    waterValue+=(targetWater-waterValue)*f;let desiredClimate=state.step==='change'&&state.pressure==='warming'?.85:0,desiredCut=state.step==='change'&&state.pressure==='clearing'?.9:0;climate+=(desiredClimate-climate)*f;clearing+=(desiredCut-clearing)*f;
    const level=state.step==='change'?(state.pressure==='warming'?-.12:.2):state.step==='water'?waterValue:.12;
    const waterY=-1.65+level*2.7;flood.position.y=waterY;river.position.y=Math.max(-1.17,waterY);pads.position.y=Math.max(-1.17,waterY)+.045;
    stemMesh.scale.y=Math.max(.1,(pads.position.y+2)/3);stemMesh.position.y=(-2+pads.position.y)/2;
    focal.scale.y=1-clearing*.94;leaves.visible=clearing<.4;if(leafMaterial)leafMaterial.color.setRGB(.65+climate*.3,.74-climate*.3,.53-climate*.35);
    if(!reduced.matches&&active)sceneTime+=dt;time.value=sceneTime;world?.update(climate,clearing,sceneTime);if(world?.environment&&scene.environment!==world.environment)scene.environment=world.environment;
    const position=desiredCamera.clone();position.x+=Math.sin(yaw)*3;position.z+=Math.cos(yaw)*2-2;camera.position.lerp(position,f);aim.lerp(desiredAim,f);camera.lookAt(aim);
    if(!reduced.matches){motes.rotation.y=sceneTime*.012;pads.rotation.z=Math.sin(sceneTime*.4)*.003;}motes.material.opacity=state.step==='change'?.36:.15;sunbeam.material.opacity=.035*(1-climate*.7);
    renderer.render(scene,camera);
    if(active&&!reduced.matches)requestFrame();else if(camera.position.distanceTo(position)>.005||Math.abs(waterValue-targetWater)>.001||Math.abs(climate-desiredClimate)>.001||Math.abs(clearing-desiredCut)>.001)requestFrame();
  }
  events.addEventListener('river:state',event=>apply(event.detail));
  events.addEventListener('river:suspend',event=>{suspended=event.detail;visible=inView&&!document.hidden&&!suspended;last=0;if(visible)requestFrame();else{cancelAnimationFrame(raf);raf=0;events.dispatchEvent(new Event('river:pause'));}});
  document.addEventListener('visibilitychange',()=>{visible=!document.hidden&&inView&&!suspended;last=0;if(visible)requestFrame();else{cancelAnimationFrame(raf);raf=0;}});
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();cancelAnimationFrame(raf);raf=0;app.dataset.renderer='fallback';status.textContent='三维场景暂停，请刷新恢复；科普与触摸导航仍可使用';});
  if(host){new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;visible=inView&&!document.hidden&&!suspended;last=0;if(visible)requestFrame();else{cancelAnimationFrame(raf);raf=0;events.dispatchEvent(new Event('river:pause'));}},{threshold:0}).observe(host);}
  addEventListener('resize',resize);reduced.addEventListener('change',requestFrame);
  app.dataset.renderer='webgl';status.textContent='';resize();apply(app.dataset);
  // Build the established dense forest only after first paint, keeping the map immediately responsive.
  buildRainforest(T,renderer,true).then(result=>{
    if(disposed){result.dispose();return;}world=result;scene.add(world.root);
    const clearView=()=>{const m=new T.Matrix4();world.root.traverse(o=>{if(!o.isInstancedMesh)return;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);const x=m.elements[12],z=m.elements[14];if((z>1&&x>-1)||(z>-4&&x>5)){m.scale(new T.Vector3(0,0,0));o.setMatrixAt(i,m);}}o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();});};
    clearView();world.root.addEventListener('change',()=>{clearView();requestFrame();});
    const ground=world.root.children.find(o=>o.isMesh&&o.geometry?.type==='PlaneGeometry');
    if(ground){const p=ground.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),d=Math.abs(x-Math.sin((y-55)*.075)*1.2);if(d<2.4)p.setZ(i,p.getZ(i)-Math.max(0,1-d/2.4)*.75);}p.needsUpdate=true;ground.geometry.computeVertexNormals();}
    status.textContent='';requestFrame();
  }).catch(error=>{console.warn('Rainforest could not load',error);status.textContent='部分森林细节未载入；水位与植物仍可探索';});
  addEventListener('pagehide',event=>{if(event.persisted)return;disposed=true;cancelAnimationFrame(raf);world?.dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});resources.forEach(r=>r.dispose());renderer.dispose();});
}
