/* Procedural 3D rainforest. Carbon, camera and audio share a 72 BPM clock. */
(async () => {
  const section=document.getElementById('carbon-journey');
  let canvas=document.getElementById('carbonJourneyCanvas');
  if(!section||!canvas)return;
  const stage=section.querySelector('.carbon-stage'),button=section.querySelector('.carbon-sound'),label=section.querySelector('.carbon-sound-label'),status=section.querySelector('.carbon-audio-status');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let T,renderer;
  try{
    T=await import('./vendor/three.module.min.js');
    renderer=new T.WebGLRenderer({canvas,antialias:devicePixelRatio<2,powerPreference:'high-performance'});
  }catch(error){
    console.warn('3D unavailable; using simplified carbon animation.',error);
    const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;
    button.disabled=true;label.textContent='简化场景';stage.dataset.renderer='fallback';
    const script=document.createElement('script');script.src='carbon-journey.js';document.body.append(script);return;
  }
  stage.dataset.renderer='webgl';
  const mobile=matchMedia('(max-width:760px)').matches;
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
  const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
  let seed=8037;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},range=(a,b)=>mix(a,b,random());
  const scene=new T.Scene();scene.background=new T.Color('#253a32');scene.fog=new T.FogExp2('#253a32',.027);
  const camera=new T.PerspectiveCamera(55,1,.1,170);
  // Quarter points follow the four chapters: enter, orbit, sweep, then crane out.
  const cameraRoute=new T.CatmullRomCurve3([
    new T.Vector3(-1.8,3.5,17),new T.Vector3(-.5,2.4,8.7),
    new T.Vector3(2.8,3,4.5),new T.Vector3(-2.6,4.8,6.8),new T.Vector3(9,9.2,14.5)
  ],false,'centripetal');
  const focusRoute=new T.CatmullRomCurve3([
    new T.Vector3(-1.5,2,-1.4),new T.Vector3(-.9,2.1,-.8),
    new T.Vector3(0,2.15,-.6),new T.Vector3(0,2,-2),new T.Vector3(1.8,.9,-6)
  ],false,'centripetal');
  const cameraFocus=new T.Vector3(),lensStops=[60,52,49,57,66];
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1.5:1.75));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
  scene.add(new T.HemisphereLight('#d4e3d0','#283629',1.35));
  const sun=new T.DirectionalLight('#f0eaca',2.5);sun.position.set(-4,13,-8);scene.add(sun);
  const rim=new T.DirectionalLight('#a2c4b4',.6);rim.position.set(5,4,5);scene.add(rim);
  const heartLight=new T.PointLight('#cbff8a',4,8,2);heartLight.position.set(0,2.4,0);scene.add(heartLight);
  const {buildRainforest}=await import('./rainforest-world.js');
  const world=await buildRainforest(T,renderer,mobile);scene.add(world.root);world.root.addEventListener('change',()=>{updateScroll();wake()});
  if(world.environment){scene.environment=world.environment;scene.environmentIntensity=.7}
  world.update(0,0,0);
  const count=mobile?8000:16000,positions=new Float32Array(count*3),seeds=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    const a=range(0,Math.PI*2),y=range(-1,1),radius=Math.cbrt(random()),r=Math.sqrt(1-y*y)*radius;
    positions[i*3]=Math.cos(a)*r;positions[i*3+1]=y*radius;positions[i*3+2]=Math.sin(a)*r;
    seeds[i*3]=random();seeds[i*3+1]=random();seeds[i*3+2]=random();
  }
  const particleGeo=new T.BufferGeometry();particleGeo.setAttribute('position',new T.BufferAttribute(positions,3));particleGeo.setAttribute('aSeed',new T.BufferAttribute(seeds,3));
  const uniforms={uTime:{value:0},uGather:{value:0},uAbsorb:{value:0},uRelease:{value:0},uCut:{value:0},uBeat:{value:0},uPixel:{value:renderer.getPixelRatio()},uPointer:{value:new T.Vector2(-10,-10)},uStill:{value:motion.matches?1:0}};
  const particleMat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 aSeed;uniform float uTime,uGather,uAbsorb,uRelease,uCut,uBeat,uPixel,uStill;uniform vec2 uPointer;varying float vAlpha,vWarm;
    void main(){
      float spread=mix(3.8,.78,uGather)*mix(1.,.61,uAbsorb);vec3 p=position*spread;
      float angle=uTime*.12*(1.-uStill)+uGather*1.3+aSeed.x*.2;p.xz=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p.xz;
      float flow=uTime*.4*(1.-uStill)+aSeed.x*6.283;
      p+=vec3(sin(flow+p.y*2.),cos(flow*.7+p.x),sin(flow*.8))*mix(.15,.025,uGather);
      p*=mix(.34,1.,step(.65,aSeed.z));
      p*=1.+uBeat*.105*uGather*(1.-uRelease)*(1.-uStill);
      p+=normalize(position+vec3(.001))*uRelease*(1.1+aSeed.y*2.8);
      p+=vec3(0.,2.25,0.);
      vec3 plume=vec3((aSeed.x-.15)*10.,-.6+mod(aSeed.y*5.+uTime*.38*(1.-uStill),5.),-aSeed.z*11.);
      p=mix(p,plume,uCut*.85);
      vec4 mv=modelViewMatrix*vec4(p,1.);vec4 clip=projectionMatrix*mv;
      vec2 diff=clip.xy/clip.w-uPointer;float push=(1.-smoothstep(0.,.24,length(diff)))*(1.-uStill);
      mv.xy+=normalize(diff+vec2(.0001))*push*.12;gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp((.018+aSeed.y*.027)*310./max(.2,-mv.z)*uPixel,1.,7.*uPixel);
      vAlpha=(.34+aSeed.x*.5)*(1.+uBeat*.22)*smoothstep(0.,1.,-mv.z);vWarm=uRelease;
    }`,
    fragmentShader:`varying float vAlpha,vWarm;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float alpha=(exp(-d*d*5.)+.12*(1.-d))*vAlpha;gl_FragColor=vec4(mix(vec3(.65,1.,.35),vec3(1.,.43,.13),vWarm),alpha);}`
  });
  const particles=new T.Points(particleGeo,particleMat);particles.frustumCulled=false;scene.add(particles);
  const dustGeo=new T.BufferGeometry(),dustPositions=new Float32Array((mobile?160:350)*3);
  for(let i=0;i<dustPositions.length;i+=3){dustPositions[i]=range(-13,13);dustPositions[i+1]=range(-.5,9);dustPositions[i+2]=range(-30,8)}
  dustGeo.setAttribute('position',new T.BufferAttribute(dustPositions,3));
  const dustMat=new T.PointsMaterial({color:'#c1e5a5',size:.025,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending});const dust=new T.Points(dustGeo,dustMat);scene.add(dust);
  const chapters=[...section.querySelectorAll('.carbon-chapter')],progress=section.querySelector('.carbon-hud-line span'),number=section.querySelector('.carbon-step'),heartbeat=section.querySelector('.carbon-heartbeat');
  const period=60/72,origin=performance.now()/1000;
  let visible=false,scroll=0,smooth=0,raf=0,lastTime=0,width=1,disposed=false,chapterIndex=-1;
  let audio=null,master=null,noise=null,audioEnabled=false,nextBeat=null,soundBusy=false;
  function thump(at,gain,frequency){
    const osc=audio.createOscillator(),env=audio.createGain(),filter=audio.createBiquadFilter();
    osc.type='sine';osc.frequency.setValueAtTime(frequency,at);osc.frequency.exponentialRampToValueAtTime(35,at+.16);
    env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(gain,at+.013);env.gain.exponentialRampToValueAtTime(.0001,at+.24);
    filter.type='lowpass';filter.frequency.value=180;osc.connect(filter).connect(env).connect(master);osc.start(at);osc.stop(at+.26);
    osc.onended=()=>{osc.disconnect();env.disconnect();filter.disconnect()};
    const tap=audio.createBufferSource(),tapGain=audio.createGain(),tapFilter=audio.createBiquadFilter();tap.buffer=noise;tapFilter.type='lowpass';tapFilter.frequency.value=260;
    tapGain.gain.setValueAtTime(.0001,at);tapGain.gain.exponentialRampToValueAtTime(gain*.16,at+.008);tapGain.gain.exponentialRampToValueAtTime(.0001,at+.09);
    tap.connect(tapFilter).connect(tapGain).connect(master);tap.start(at);tap.stop(at+.1);tap.onended=()=>{tap.disconnect();tapGain.disconnect();tapFilter.disconnect()};
  }
  function scheduleAudio(t,intensity){
    if(!audioEnabled||!audio||audio.state!=='running')return;
    master.gain.setTargetAtTime(visible&&!document.hidden?intensity*.55:0,audio.currentTime,.07);
    if(!visible||document.hidden){nextBeat=null;return}
    if(nextBeat===null||nextBeat*period<t-.05)nextBeat=Math.ceil(t/period);
    while(nextBeat*period<t+.13){const at=audio.currentTime+Math.max(.005,nextBeat*period-t);thump(at,.75,88);thump(at+.16,.46,66);nextBeat++}
  }
  button.addEventListener('click',async()=>{
    if(soundBusy)return;soundBusy=true;
    try{
      if(!audio){
        const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw new Error('Audio unavailable');
        audio=new Audio();master=audio.createGain();master.gain.value=0;
        const limiter=audio.createDynamicsCompressor();limiter.threshold.value=-15;limiter.ratio.value=8;master.connect(limiter).connect(audio.destination);
        noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.12),audio.sampleRate);const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      }
      if(audioEnabled){audioEnabled=false;master.gain.setTargetAtTime(0,audio.currentTime,.025);await audio.suspend()}
      else{await audio.resume();audioEnabled=true;nextBeat=null}
      button.setAttribute('aria-pressed',String(audioEnabled));label.textContent=audioEnabled?'关闭音效':'开启心跳音效';status.textContent=audioEnabled?'心跳音效已开启':'心跳音效已关闭';wake();
    }catch(error){status.textContent='当前浏览器无法播放音效';label.textContent='音效不可用';button.disabled=true;console.warn(error)}finally{soundBusy=false}
  });
  function wake(){if(visible&&!disposed&&!raf)raf=requestAnimationFrame(draw)}
  function updateScroll(){
    const r=section.getBoundingClientRect();scroll=clamp(-r.top/Math.max(1,section.offsetHeight-innerHeight));visible=r.bottom>0&&r.top<innerHeight&&!document.hidden;
    if(!visible){if(master&&audio)master.gain.setTargetAtTime(0,audio.currentTime,.035);nextBeat=null;lastTime=0}wake();
  }
  function resize(){width=Math.max(1,stage.clientWidth);const height=Math.max(1,stage.clientHeight);camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height,false);updateScroll()}
  function draw(now){
    raf=0;if(!visible||disposed)return;
    const delta=lastTime?Math.min(.05,(now-lastTime)/1000):1/60;lastTime=now;smooth=mix(smooth,scroll,motion.matches?1:1-Math.exp(-delta*8));
    const p=smooth,t=now/1000-origin,early=Math.min(.68,p*1.36),gather=ease(early/.33),absorb=ease((early-.33)/.3),climate=ease((p-.5)/.22),clearing=ease((p-.75)/.22),release=climate*.72+clearing*.28,phase=(t%period)/period;
    const beat=Math.exp(-Math.pow(phase/.065,2))+.62*Math.exp(-Math.pow((phase-.192)/.052,2)),shake=motion.matches?0:beat*gather*(1-release);
    uniforms.uTime.value=motion.matches?0:t;uniforms.uGather.value=gather;uniforms.uAbsorb.value=absorb;uniforms.uRelease.value=release;uniforms.uCut.value=clearing;uniforms.uBeat.value=motion.matches?0:beat;uniforms.uStill.value=motion.matches?1:0;
    cameraRoute.getPoint(p,camera.position);focusRoute.getPoint(p,cameraFocus);
    if(width<760)cameraFocus.x+=1.1*(1-ease(p/.5));
    const leg=Math.min(3,Math.floor(p*4)),lens=mix(lensStops[leg],lensStops[leg+1],ease(p*4-leg));
    if(motion.matches){camera.position.set(.8,3,10);cameraFocus.set(0,2,-3)}
    camera.position.x+=Math.sin(t*48)*shake*.018;camera.position.y+=Math.cos(t*55)*shake*.012;
    camera.lookAt(cameraFocus);camera.fov=(motion.matches?58:lens)+(width<760?6:0)-shake*.22;camera.updateProjectionMatrix();
    heartLight.intensity=.9+shake*1.5;heartLight.color.set(release>.2?'#ffb66b':'#cbff8a');dust.rotation.y=motion.matches?0:Math.sin(t*.07)*.03;
    world.update(climate,clearing,motion.matches?0:t);sun.color.setRGB(1,.96-climate*.17,.82-climate*.35);sun.intensity=2.5+clearing*.7;
    if(world.environment&&scene.environment!==world.environment){scene.environment=world.environment;scene.environmentIntensity=.7}
    stage.dataset.details=world.detailsReady?'ready':'loading';
    stage.dataset.chapter=String(Math.min(4,Math.floor(p*4)+1));
    scene.fog.color.copy(new T.Color('#253a32').lerp(new T.Color('#76654b'),climate*.53));scene.fog.density=.027-climate*.003;scene.background.copy(scene.fog.color);renderer.render(scene,camera);heartbeat.style.setProperty('--beat',String(motion.matches?0:beat));
    const current=Math.min(3,Math.floor(p*4));
    if(chapterIndex!==current){chapterIndex=current;chapters.forEach((el,i)=>{el.classList.toggle('active',i===current);el.setAttribute('aria-hidden',String(i!==current))});number.textContent='0'+(current+1)+' / 04'}
    progress.style.width=p*100+'%';scheduleAudio(t,mix(.2,1,gather)*(1-release*.65));if(!motion.matches||audioEnabled||Math.abs(scroll-smooth)>.001)wake();
  }
  canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();uniforms.uPointer.value.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);wake()});
  canvas.addEventListener('pointerleave',()=>{uniforms.uPointer.value.set(-10,-10);wake()});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();visible=false;if(audio&&master)master.gain.setTargetAtTime(0,audio.currentTime,.025);status.textContent='场景已暂停，请刷新以恢复'});
  const onVisibility=()=>{updateScroll();if(document.hidden&&audio)audio.suspend();else if(audioEnabled&&audio)audio.resume().catch(()=>{})};
  addEventListener('resize',resize,{passive:true});addEventListener('scroll',updateScroll,{passive:true});document.addEventListener('visibilitychange',onVisibility);motion.addEventListener('change',wake);
  addEventListener('pagehide',e=>{if(e.persisted){if(audio)audio.suspend();return}disposed=true;cancelAnimationFrame(raf);if(audio)audio.close();renderer.dispose();world.dispose();[particleGeo,dustGeo].forEach(g=>g.dispose());[particleMat,dustMat].forEach(m=>m.dispose())});
  addEventListener('pageshow',updateScroll);resize();updateScroll();
})();
