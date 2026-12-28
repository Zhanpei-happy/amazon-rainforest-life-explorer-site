import {buildLandscape,terrainHeight,riverCenter,riverWidth} from './biodiversity-landscape.js?v=46';
import {buildReferenceHabitat} from './biodiversity-habitat.js?v=74';
/* A real 3D botanical diorama: curved foliage, flowers, and four animals. */
export function buildBiodiversity(T,mobile=false){
  const root=new T.Group();root.name='Amazon botanical diorama';const geos=new Set(),mats=new Set(),textures=new Set(),wind={value:0},understoryRefinements=[];let seed=42719;
  const habitat=buildReferenceHabitat(T,mobile),landscape=buildLandscape(T,mobile);root.add(habitat.root,landscape.root);
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296),range=(a,b)=>a+(b-a)*random(),G=g=>(geos.add(g),g),M=m=>(mats.add(m),m);
  const material=(color,extra={})=>M(new T.MeshStandardMaterial({color,roughness:.83,...extra}));
  const sphere=G(new T.SphereGeometry(1,mobile?20:28,mobile?12:18)),cylinder=G(new T.CylinderGeometry(1,1,1,12)),cone=G(new T.ConeGeometry(1,1,16));
  const dummy=new T.Object3D(),up=new T.Vector3(0,1,0),families=[];
  function mesh(parent,geo,mat,pos,scale=[1,1,1],rotation=[0,0,0]){const m=new T.Mesh(geo,mat);m.position.set(...pos);m.scale.set(...scale);m.rotation.set(...rotation);parent.add(m);return m}
  function oval(parent,mat,pos,scale,rotation){return mesh(parent,sphere,mat,pos,scale,rotation)}
  function rod(parent,a,b,r,mat){const p=new T.Vector3(...a),q=new T.Vector3(...b),m=mesh(parent,cylinder,mat,[0,0,0]);m.position.copy(p).add(q).multiplyScalar(.5);m.quaternion.setFromUnitVectors(up,q.clone().sub(p).normalize());m.scale.set(r,p.distanceTo(q),r);return m}
  function tube(parent,points,r,mat){return mesh(parent,G(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(16,points.length*6),r,7,false)),mat,[0,0,0])}
  function pixels(w,h,fn){const data=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=fn(x/w,y/h);data.set([...c.map(v=>Math.max(0,Math.min(255,Math.round(v)))),255],(y*w+x)*4)}const tex=new T.DataTexture(data,w,h,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;textures.add(tex);return tex}
  function leafTexture(kind){return pixels(128,256,(u,v)=>{const x=Math.abs(u-.5),rib=Math.exp(-x*180),vein=Math.pow(Math.max(0,Math.cos((v-x*.65)*Math.PI*30)),28),grain=(random()-.5)*9;
    let base=kind===0?[98,135,48]:kind===1?[34,104,57]:kind===2?[61,109,53]:[94,39,57];
    const mottled=Math.sin(u*35+Math.sin(v*32)*2)*Math.sin(v*67+u*11);
    if(kind===0&&x<.12+.045*Math.sin(v*30))base=[142,163,69];
    if(kind===2&&mottled>.22)base=[139,155,94];if(kind===3&&x>.28)base=[145,59,79];
    const light=.86+.15*Math.sin(v*Math.PI)+rib*.29+vein*.13;return base.map(c=>c*light+grain)})}
  function bladeGeometry(holes=false,lance=false){const shape=new T.Shape(),half=lance?.15:.43;shape.moveTo(0,0);for(let i=1;i<=32;i++){const t=i/32,s=Math.pow(Math.sin(Math.PI*t),lance?.62:.72)*(holes?1-.14*Math.pow(Math.max(0,Math.sin(t*22)),4):1);shape.lineTo(-half*s,t)}for(let i=31;i>=0;i--){const t=i/32,s=Math.pow(Math.sin(Math.PI*t),lance?.62:.72)*(holes?1-.14*Math.pow(Math.max(0,Math.sin(t*22)),4):1);shape.lineTo(half*s,t)}shape.closePath();
    if(holes)for(const y of [.28,.43,.58,.72])for(const sign of [-1,1]){const p=new T.Path(),x=sign*(.15+.04*Math.sin(y*4));p.absellipse(x,y,.042,.062,sign*.35,Math.PI*2+sign*.35,true,.22*sign);shape.holes.push(p)}
    const geo=G(new T.ShapeGeometry(shape,14)),p=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,Math.sin(y*Math.PI)*.10-y*y*.20+Math.abs(x)*Math.abs(x)*.45);uv.setXY(i,x/(half*2)+.5,y)}geo.computeVertexNormals();return geo}
  const broad=bladeGeometry(),monstera=bladeGeometry(true),lance=bladeGeometry(false,true);
  function foliageMaterial(kind){const m=material('#ffffff',{map:leafTexture(kind),side:T.DoubleSide,roughness:.49});m.onBeforeCompile=shader=>{shader.uniforms.uBreeze=wind;shader.vertexShader='uniform float uBreeze;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z += sin(uBreeze*.65+position.y*5.)*.009*position.y*position.y;')};m.customProgramCacheKey=()=>`bio-leaf-${kind}`;return m}
  const leaves=[foliageMaterial(0),foliageMaterial(1),foliageMaterial(2),foliageMaterial(3)],stem=material('#4c6740'),bark=material('#52644a'),darkBark=material('#294b3d');
  for(const m of [bark,darkBark]){m.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    #ifdef USE_INSTANCING
      float barkHeight=length(instanceMatrix[1].xyz)*.65;
      #ifdef USE_MAP
        vMapUv*=vec2(2.,barkHeight);
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv*=vec2(2.,barkHeight);
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv*=vec2(2.,barkHeight);
      #endif
    #endif`);};m.customProgramCacheKey=()=> 'detailed-bark-metre-v1';}
  function batch(geo,mat){const entries=[];families.push({geo,mat,entries});return entries}
  function place(list,pos,scale,rotation=[0,0,0],color='#ffffff'){dummy.position.set(...pos);dummy.scale.set(...scale);dummy.rotation.set(...rotation);dummy.updateMatrix();list.push({matrix:dummy.matrix.clone(),color:new T.Color(color)})}
  const trunkGeometry=G(new T.CylinderGeometry(.67,1.08,1,mobile?20:32,18)),trunkPositions=trunkGeometry.attributes.position;for(let i=0;i<trunkPositions.count;i++){const x=trunkPositions.getX(i),y=trunkPositions.getY(i),z=trunkPositions.getZ(i),a=Math.atan2(z,x),r=1+.065*Math.sin(a*7+y*9)+.028*Math.sin(a*17+y*21);trunkPositions.setXYZ(i,x*r+Math.sin(y*3)*.03,y,z*r+Math.cos(y*4)*.025);}trunkGeometry.computeVertexNormals();bark.name='detailed rainforest bark';darkBark.name='detailed distant bark';
  const bladeBatches=[batch(broad,leaves[0]),batch(monstera,leaves[1]),batch(broad,leaves[2]),batch(lance,leaves[3])],stems=batch(cylinder,stem),trunks=batch(trunkGeometry,bark),farTrunks=batch(trunkGeometry,darkBark);
  function batchRod(list,a,b,r){const p=new T.Vector3(...a),q=new T.Vector3(...b);dummy.position.copy(p).add(q).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(up,q.clone().sub(p).normalize());dummy.scale.set(r,p.distanceTo(q),r);dummy.updateMatrix();list.push({matrix:dummy.matrix.clone(),color:new T.Color('#ffffff')})}
  function plant(x,z,size,kind,count=7){if(z>-35&&z<10&&Math.abs(x-riverCenter(z))<riverWidth(z)+.7)x=riverCenter(z)+(x<riverCenter(z)?-1:1)*(riverWidth(z)+.85);const y=terrainHeight(x,z)+.08;for(let i=0;i<count;i++){const a=i/count*Math.PI*2+range(-.2,.2),h=size*range(.36,.75),spread=size*range(.25,.5),base=[x+Math.cos(a)*spread,y+h,z+Math.sin(a)*spread];batchRod(stems,[x,y,z],base,size*.013);place(bladeBatches[kind],base,[size*range(.75,1.05),size*range(.8,1.25),size],[range(-.7,-.12),a,range(-.8,.8)],new T.Color().setHSL(range(.19,.26),range(.18,.28),range(.72,.89)))}}
  // Dense framing plants leave a central glade clear for the animals.
  // Keep the foreground legible: a few intentional plant groups, with breathing room between them.
  for(const p of [[-5,1.8,2.8,1],[-3.7,2,2.1,2],[5.6,1,2.4,1],[5.3,-1.4,3.8,0],[-5.8,-1.1,3.7,0],[-2.8,-.6,1.8,3],[4.1,2,1.25,2],[.2,2.7,1.7,1],[6.4,-5,4.1,0],[-6.9,-4.5,4,1]])plant(...p,mobile?3:4);
  for(let i=0;i<(mobile?24:34);i++){const x=range(-12,12),z=range(-17,-4);if(Math.hypot(x-2.7,z+3.3)<2.5)continue;plant(x,z,range(.9,2.7),i%4,mobile?2:3)}
  // The fern/palm frond is one curved 3D surface, instanced around the glade.
  function frondGeometry(){const p=[],uv=[],ix=[];for(let i=1;i<=17;i++){const y=i/18,s=Math.pow(Math.sin(Math.PI*y),.55)*.53;for(const sign of [-1,1]){const start=p.length/3;p.push(sign*.008,y,Math.sin(y*3.14)*.07,sign*s,y+.10,.11-y*y*.22,sign*(s*.91),y+.16,.13-y*y*.22,sign*.01,y+.04,.08);uv.push(.5,y,.5+sign*.49,y,.5+sign*.44,y+.05,.5,y+.04);ix.push(start,start+1,start+2,start,start+2,start+3)}}const g=G(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
  const fronds=batch(frondGeometry(),leaves[1]),palmHosts=[];
  for(let i=0;i<(mobile?9:14);i++){let x=(i%2?1:-1)*range(4.3,11);const z=range(-13,2),height=range(4.2,7.2);if(Math.abs(x-riverCenter(z))<riverWidth(z)+.6)x=riverCenter(z)+(x<riverCenter(z)?-1:1)*(riverWidth(z)+.8);palmHosts.push({x,z,height});batchRod(trunks,[x,terrainHeight(x,z),z],[x+.12,height,z],.07);for(let j=0;j<(mobile?3:4);j++)place(fronds,[x,height,z],[1.55,2.0,1.8],[-.9,j*Math.PI*2/8,range(-.6,.6)])}
  habitat.setPalmHosts(palmHosts);
  const distantCanopyAnchors=[];
  for(let i=0;i<(mobile?24:44);i++){
    const x=range(-24,24),z=range(-55,-34),height=range(10,17),radius=range(.14,.38);
    place(i<8?trunks:farTrunks,[x,height*.5-.6,z],[radius,height,radius],[range(-.025,.025),range(0,6.28),range(-.045,.045)]);
    distantCanopyAnchors.push([x,height,z]);
    for(let j=0;j<4;j++){
      const a=j*Math.PI*.5+range(-.28,.28),reach=range(1.8,3.2),end=[x+Math.cos(a)*reach,height+range(-.2,1.25),z+Math.sin(a)*reach];
      batchRod(farTrunks,[x,height*.82,z],end,radius*.26);distantCanopyAnchors.push(end);
    }
  }
  // A second, closer tree row closes the bright gap above the central clearing.
  for(let i=0;i<(mobile?28:52);i++){
    const x=range(-22,22),z=range(-34,-20),height=range(6.5,10.5),radius=range(.18,.42);
    place(farTrunks,[x,height*.48,z],[radius,height,radius],[range(-.025,.025),range(0,6.28),range(-.045,.045)]);
    distantCanopyAnchors.push([x,height,z]);
    for(let j=0;j<5;j++){
      const a=j*Math.PI*.4+range(-.22,.22),reach=range(2.1,3.8),end=[x+Math.cos(a)*reach,height+range(-.25,1.05),z+Math.sin(a)*reach];
      batchRod(farTrunks,[x,height*.82,z],end,radius*.24);distantCanopyAnchors.push(end);
    }
  }
  // Build canopy clusters around real branch tips, matching the tree crown rhythm of the river scene.
  const canopyLeaves=batch(broad,leaves[1]),canopyAnchors=habitat.crownAnchors.filter(a=>a.y>7&&a.y<23&&Math.abs(a.x)<36&&a.z>-60&&a.z<8);
  for(let row=0;row<5;row++){
    const z=-22-row*2.8,y=9.4+Math.sin(row*.8)*.65;
    for(let column=-7;column<=7;column++){
      const x=column*3.05+Math.sin(row+column)*.35,anchor=[x,y+range(-.55,.55),z+range(-.65,.65)];
      if(column<7)batchRod(farTrunks,anchor,[x+3.05,y+range(-.2,.2),z+range(-.2,.2)],.055);
      for(let leaf=0;leaf<(mobile?12:20);leaf++){const a=range(0,Math.PI*2),r=range(.1,1.85);place(canopyLeaves,[anchor[0]+Math.cos(a)*r,anchor[1]+range(-.5,.6),anchor[2]+Math.sin(a)*r],[range(.42,.7),range(.72,1.12),range(.5,.82)],[range(-.5,.2),a,range(-.5,.5)]);}
    }
  }
  for(const anchor of canopyAnchors)for(let i=0;i<(mobile?10:18);i++)place(canopyLeaves,[anchor.x+range(-.62,.62),anchor.y+range(-.28,.38),anchor.z+range(-.62,.62)],[range(.38,.66),range(.68,1.08),range(.48,.82)],[range(-.5,.15),range(0,6.28),range(-.55,.55)]);
  // Fill the distant crown continuously; leaves stay within each tree's upper crown volume.
  for(const [x,y,z]of distantCanopyAnchors)for(let i=0;i<(mobile?30:44);i++){const a=range(0,Math.PI*2),r=range(.15,2.55);place(canopyLeaves,[x+Math.cos(a)*r,y+range(-.85,.9),z+Math.sin(a)*r],[range(.42,.72),range(.72,1.18),range(.5,.86)],[range(-.5,.2),a,range(-.5,.5)]);}
  for(let i=0;i<(mobile?10:16);i++){const x=(i%2?1:-1)*range(4.5,8),z=range(-11,-2);tube(root,[[x,9,z],[x+.3,6,z+.2],[x-.1,4,z+.6],[x+.15,2.2,z+.3]],.025,stem)}
  const petalGeo=G(new T.SphereGeometry(1,16,10)),petalMat=material('#ffffff',{roughness:.92}),petals=batch(petalGeo,petalMat),centers=batch(sphere,material('#d5b35e'));
  function bloom(x,y,z,size,color){if(Math.abs(x-riverCenter(z))<riverWidth(z)+1.1)x=riverCenter(z)+riverWidth(z)+1.2;batchRod(stems,[x,terrainHeight(x,z)+.03,z],[x,y,z],.018);for(let j=0;j<5;j++){const a=j*Math.PI*2/5;place(petals,[x+Math.cos(a)*size*.45,y+Math.sin(a)*size*.45,z],[size*.36,size*.65,size*.14],[0,0,a-Math.PI/2],color)}place(centers,[x,y,z+.045],[size*.15,size*.15,size*.12]);}
  for(let i=0;i<(mobile?15:25);i++){const side=i%2?1:-1,x=side*range(3.8,6.4),z=range(-1,2),height=range(.25,1.6);bloom(x,height,z,range(.20,.36),i%3===0?'#dfbfa5':i%3===1?'#d87569':'#c45443')}
  // Pendant coral bracts echo the reference's warm flowers.
  for(const [x,z,h]of [[4.6,-1.8,4.2],[-4.8,-3.8,3.5]]){batchRod(stems,[x,-.6,z],[x,h,z],.035);for(let i=0;i<7;i++)place(petals,[x+Math.sin(i*2)*.23,h-i*.24,z+.13],[.15,.34,.12],[0,0,i%2?.7:-.7],i%2?'#e6a08a':'#cf6757')}
  for(const {geo,mat,entries}of families){if(!entries.length)continue;const m=new T.InstancedMesh(geo,mat,entries.length);entries.forEach((entry,i)=>{m.setMatrixAt(i,entry.matrix);m.setColorAt(i,entry.color)});m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere();root.add(m);if(entries===fronds)m.userData.flatFronds=true;const kind=[broad,monstera,lance].indexOf(geo);if(kind>=0){m.userData.baseFoliage=true;understoryRefinements.push({mesh:m,kind});}}
  const terrain=G(new T.PlaneGeometry(110,110,mobile?160:240,mobile?160:240)),terrainVertices=terrain.attributes.position;for(let i=0;i<terrainVertices.count;i++){const remap=v=>Math.sign(v)*Math.pow(Math.abs(v)/55,1.55)*55,x=remap(terrainVertices.getX(i)),y=remap(terrainVertices.getY(i)),z=-10-y;terrainVertices.setXYZ(i,x,y,terrainHeight(x,z)+.63);terrain.attributes.uv.setXY(i,x/110+.5,y/110+.5);}terrain.computeVertexNormals();const ground=mesh(root,terrain,material('#294b35'),[0,-.63,-10],[1,1,1],[-Math.PI/2,0,0]);ground.name='forest floor';ground.receiveShadow=true;landscape.cutGround(ground);
  // Soft 3D sun shafts descend through the canopy into the animal clearing.
  const shaftGeo=G(new T.CylinderGeometry(.035,1,1,24,1,true));
  const shaftMat=M(new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uColor:{value:new T.Color('#ead995')}},vertexShader:`varying vec2 vUv;varying vec3 vNormal;varying vec3 vView;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vNormal=normalize(normalMatrix*normal);vView=-mv.xyz;gl_Position=projectionMatrix*mv;}`,fragmentShader:`uniform vec3 uColor;varying vec2 vUv;varying vec3 vNormal;varying vec3 vView;void main(){float edge=pow(abs(dot(normalize(vNormal),normalize(vView))),2.);float ends=smoothstep(0.,.16,vUv.y)*(1.-smoothstep(.73,1.,vUv.y));gl_FragColor=vec4(uColor,edge*ends*.055);}`}));
  const sunOrigin=new T.Vector3(-5.8,11.5,5.5);
  for(let i=0;i<(mobile?4:7);i++){const a=sunOrigin.clone().add(new T.Vector3(range(-1.8,1.8),range(-.8,.8),range(-2,2))),b=new T.Vector3(range(-.5,5),-.6,range(-4,1.5)),ray=a.clone().sub(b),beam=mesh(root,shaftGeo,shaftMat,[0,0,0]);beam.name='canopy sunlight shaft';beam.position.copy(a).add(b).multiplyScalar(.5);beam.quaternion.setFromUnitVectors(up,ray.clone().normalize());beam.scale.set(range(.35,.8),ray.length(),range(.35,.8));}
  const dustPositions=[];for(let i=0;i<(mobile?100:200);i++)dustPositions.push(range(-3.5,5),range(.1,7),range(-8,2));
  const dustGeo=G(new T.BufferGeometry());dustGeo.setAttribute('position',new T.Float32BufferAttribute(dustPositions,3));
  const dustMat=M(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uTime:wind},vertexShader:`uniform float uTime;varying float vAlpha;void main(){vec3 p=position;p.x+=sin(uTime*.13+position.y)*.08;p.y+=sin(uTime*.2+position.x)*.07;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(24./max(1.,-mv.z),1.,3.5);vAlpha=.22;}`,fragmentShader:`varying float vAlpha;void main(){float a=1.-smoothstep(.12,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(.94,.85,.57,a*vAlpha);}`}));
  const sunDust=new T.Points(dustGeo,dustMat);sunDust.name='sunlit forest pollen';root.add(sunDust);
  const entities=[],hits=[];const hitMat=M(new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
  function entity(id,name,pos,r){const group=new T.Group();group.name=name;group.position.set(...pos);root.add(group);const hit=mesh(group,sphere,hitMat,[0,.2,0],[r,r,r]);hit.userData.animal=id;hits.push(hit);const e={id,group,home:new T.Vector3(...pos)};entities.push(e);return e}
  const red=material('#ce4d3f'),yellow=material('#dcb95a'),blue=material('#306c9e'),black=material('#172b28'),cream=material('#d9d0ae'),eye=material('#060f0b'),gold=material('#bcad58');
  // Scarlet macaw: curved beak, pale face, blue/yellow folded wings, long tail.
  const macaw=entity('macaw','金刚鹦鹉',[-3.45,4.15,-3.7],.88),bird=macaw.group;
  rod(root,[-5,3.78,-4.15],[-2.5,3.76,-3.55],.08,bark);oval(bird,red,[0,.30,0],[.32,.62,.30],[-.12,0,0]);macaw.head=new T.Group();macaw.head.position.set(0,.91,.06);bird.add(macaw.head);
  oval(macaw.head,red,[0,0,0],[.29,.29,.27]);for(const sign of [-1,1]){oval(macaw.head,cream,[sign*.21,-.015,.13],[.09,.17,.15]);oval(macaw.head,eye,[sign*.267,.065,.15],[.025,.025,.018])}
  oval(macaw.head,cream,[0,-.02,.29],[.17,.17,.17],[.25,0,0]);mesh(macaw.head,cone,black,[0,-.19,.38],[.12,.25,.11],[Math.PI,0,0]);
  for(const sign of [-1,1]){oval(bird,yellow,[sign*.25,.28,-.02],[.13,.41,.24],[0,0,sign*.15]);for(let i=0;i<4;i++)oval(bird,blue,[sign*(.25+i*.025),-.02-i*.08,-.05],[.065,.35,.10],[0,0,sign*.13]);rod(bird,[sign*.11,-.20,0],[sign*.14,-.37,.08],.026,black);for(let j=0;j<3;j++)rod(bird,[sign*.14,-.37,.08],[sign*.14+(j-1)*.055,-.40,.23],.014,black)}
  for(let i=-1;i<=1;i++)oval(bird,i===0?red:blue,[i*.085,-.78,-.20],[.055,.75,.045],[.2,0,i*.07]);
  // Rosettes are generated in the material, including the small central markings.
  const rosettes=pixels(256,128,(u,v)=>{const x=u*13,y=v*6,cx=Math.floor(x),cy=Math.floor(y),dx=x-cx-.5+Math.sin(cy*3+cx)*.08,dy=y-cy-.5,r=Math.hypot(dx,dy),ring=r>.22&&r<.34&&(Math.sin(Math.atan2(dy,dx)*3+cx)>-.65),dot=Math.hypot(dx-.04,dy+.02)<.07;return ring||dot?[45,44,29]:[190+Math.sin(v*12)*14,150+Math.sin(u*20)*10,72]});
  const fur=material('#d6bd91',{map:rosettes}),muzzle=material('#c9bf95');const jaguar=entity('jaguar','美洲豹',[2.65,-.56,-3.15],1.35),cat=jaguar.group;cat.rotation.y=-.16;
  oval(cat,fur,[0,.70,0],[1.05,.40,.37]);oval(cat,fur,[-.68,.79,0],[.43,.38,.35]);oval(cat,fur,[-1.02,.89,.02],[.34,.30,.30]);oval(cat,muzzle,[-1.26,.78,.08],[.23,.15,.25]);oval(cat,black,[-1.43,.82,.09],[.07,.05,.10]);
  for(const z of [-.23,.23]){oval(cat,fur,[-1.00,1.15,z],[.13,.14,.08]);oval(cat,black,[-1.03,1.19,z+.018],[.08,.075,.03]);oval(cat,gold,[-1.20,1.0,z*1.15],[.04,.037,.016]);oval(cat,eye,[-1.21,1.0,z*1.18],[.012,.025,.009]);for(const x of [-.65,.65]){oval(cat,fur,[x,.37,z],[.16,.40,.16],[0,0,x>0?-.12:.08]);oval(cat,muzzle,[x-.07,.06,z+.02],[.23,.11,.17])}}
  jaguar.tail=new T.Group();jaguar.tail.position.set(.85,.76,-.1);cat.add(jaguar.tail);tube(jaguar.tail,[[0,0,0],[.55,-.08,-.1],[.95,-.30,-.04],[1.15,-.19,.1]],.055,fur);
  // Milk frog perched on a broad leaf: banded body and enlarged toe pads.
  const band=pixels(128,128,(u,v)=>Math.sin(v*18+Math.sin(u*7)*1.4)>.08?[54,73,58]:[191,208,164]);const frogMat=material('#d9e4c2',{map:band});const frog=entity('frog','亚马逊乳蛙',[-1.38,1.68,.65],.48),f=frog.group;f.scale.setScalar(1.15);
  const support=mesh(root,broad,leaves[0],[-1.85,1.5,1.45],[1.5,1.6,1.5],[-Math.PI/2+.16,.1,-.12]);support.name='milk frog leaf perch';rod(root,[-2.15,-.58,1.1],[-1.85,1.5,1.45],.035,stem);
  oval(f,frogMat,[0,.08,0],[.24,.16,.30]);oval(f,frogMat,[0,.15,.22],[.25,.15,.19]);for(const sign of [-1,1]){oval(f,frogMat,[sign*.17,.27,.25],[.09,.10,.09]);oval(f,gold,[sign*.17,.29,.322],[.06,.065,.025]);oval(f,eye,[sign*.17,.30,.344],[.015,.044,.009]);oval(f,frogMat,[sign*.28,0,-.12],[.17,.11,.23],[0,sign*.8,0]);rod(f,[sign*.19,.10,.12],[sign*.32,-.08,.28],.04,frogMat);for(let i=0;i<3;i++){const x=sign*(.26+i*.05);rod(f,[sign*.32,-.08,.28],[x,-.09,.42+i*.015],.015,frogMat);oval(f,frogMat,[x,-.09,.42+i*.015],[.029,.017,.029])}}
  const wingShape=new T.Shape();wingShape.moveTo(0,0);wingShape.bezierCurveTo(-.16,.37,-.67,.62,-.76,.37);wingShape.bezierCurveTo(-.91,.03,-.63,-.10,-.54,-.12);wingShape.bezierCurveTo(-.68,-.40,-.29,-.49,-.15,-.29);wingShape.quadraticCurveTo(-.02,-.10,0,0);
  const wingGeo=G(new T.ShapeGeometry(wingShape,18)),wingBlue=material('#268cc1',{side:T.FrontSide,metalness:.12,roughness:.55}),wingBrown=material('#6e6044',{side:T.BackSide});
  const butterflies=[];
  function butterfly(id,pos,scale){const e=entity(id,'蓝闪蝶',pos,.72),g=e.group;g.scale.setScalar(scale);e.wings=[];for(const sign of [-1,1]){const pivot=new T.Group();g.add(pivot);pivot.scale.x=sign;mesh(pivot,wingGeo,black,[0,0,0]);mesh(pivot,wingGeo,wingBlue,[-.018,0,.008],[.91,.91,1]);mesh(pivot,wingGeo,wingBrown,[0,0,-.01]);e.wings.push(pivot)}oval(g,black,[0,-.04,.02],[.035,.24,.035]);for(const sign of [-1,1])tube(g,[[sign*.02,.13,.03],[sign*.07,.28,.02],[sign*.11,.31,.01]],.006,black);e.phase=range(0,6.28);butterflies.push(e);return e}
  const morpho=butterfly('morpho',[.4,2.8,-.1],.95);if(!mobile)butterfly('morpho',[-3,2,-3],.55);
  const views={roots:{target:new T.Vector3(-4.8,-.05,-1.0),distance:3.8,yaw:2.4,pitch:.40},overview:{target:new T.Vector3(0,3.3,-3),distance:12.8,yaw:0,pitch:.10},macaw:{target:new T.Vector3(-3.45,4.65,-3.7),distance:mobile?6.3:5.2,yaw:.12,pitch:.04},jaguar:{target:new T.Vector3(2.35,.42,-3.15),distance:mobile?7:5.3,yaw:.08,pitch:.12},frog:{target:new T.Vector3(-1.38,1.85,.65),distance:mobile?3.5:3.0,yaw:0,pitch:.16},morpho:{target:new T.Vector3(.4,2.8,-.1),distance:mobile?4:3.6,yaw:0,pitch:.04}};
  root.traverse(o=>{if(o.isMesh&&o!==ground&&!o.material.transparent&&!o.userData.noShadow){o.castShadow=true;o.receiveShadow=true;}});
  function setJaguarModel(model){
    const hit=hits.find(o=>o.userData.animal==='jaguar');for(const child of [...cat.children])if(child!==hit)cat.remove(child);cat.add(model);cat.rotation.y=-Math.PI/2;jaguar.imported=true;jaguar.model=model;jaguar.motion=model.userData.motion;
    model.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){mats.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t);}});
    model.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(model),height=bounds.max.y-bounds.min.y;hit.position.set(0,height*.5-.07,0);hit.scale.set(1.85,height*.65,.85);bounds.getCenter(views.jaguar.target);views.jaguar.target.y+=.15;views.jaguar.distance=mobile?4.3:4.1;views.jaguar.yaw=0;views.jaguar.pitch=.10;
  }
  function setMacawModel(model){
    const hit=hits.find(o=>o.userData.animal==='macaw');for(const child of [...bird.children])if(child!==hit)bird.remove(child);bird.rotation.y=-.22;bird.add(model);macaw.imported=true;
    model.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){mats.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t);}});
    hit.position.set(-.05,-.4,-.03);hit.scale.set(.65,1.4,.55);views.macaw.target.set(bird.position.x,bird.position.y-.12,bird.position.z);views.macaw.distance=mobile?6:4.8;
  }
  function setFrogModel(model){
    const hit=hits.find(o=>o.userData.animal==='frog');for(const child of [...frog.group.children])if(child!==hit)frog.group.remove(child);frog.group.scale.setScalar(1);support.updateWorldMatrix(true,false);const seat=new T.Raycaster(new T.Vector3(-1.6,3,.78),new T.Vector3(0,-1,0)).intersectObject(support)[0];frog.group.position.set(-1.6,seat?seat.point.y+.09:1.68,.78);frog.group.add(model);frog.imported=true;frog.motion=model.userData.motion;
    model.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){mats.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t);}});
    model.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(model);box.getCenter(views.frog.target);views.frog.target.y+=.04;views.frog.distance=mobile?2.7:2.2;views.frog.yaw=0;views.frog.pitch=.16;hit.position.set(0,.19,0);hit.scale.set(.56,.40,.56);
  }
  function setMorphoModel(prototype,decorate){
    for(const b of butterflies){const hit=hits.find(o=>o.parent===b.group);for(const child of [...b.group.children])if(child!==hit)b.group.remove(child);const model=decorate(prototype.clone(true),b.phase);b.group.add(model);b.imported=true;b.motion=model.userData.morphoTime;b.still=model.userData.morphoStill;
      hit.position.set(0,0,0);hit.scale.set(.9,.65,.82);model.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){mats.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t);}});
    }
  }
  return{root,views,hits,entities,habitat,landscape,getJaguarBounds(box){if(!jaguar.model)return box.makeEmpty();jaguar.model.updateWorldMatrix(true,true);return box.setFromObject(jaguar.model);},setJaguarModel,setMacawModel,setFrogModel,setMorphoModel,refineUnderstory(){const detail=habitat.leafDetail;if(!detail?.geometries.length)return false;for(const {mesh,kind}of understoryRefinements){mesh.geometry=detail.geometries[kind%detail.geometries.length];mesh.material=detail.material;mesh.computeBoundingSphere();}if(habitat.crownsReady)root.traverse(o=>{if(o.userData.flatFronds)o.visible=false;});root.userData.foliageRefined=true;return true;},update(t,still=false){landscape.update(t,still);wind.value=still?0:t;if(jaguar.motion)jaguar.motion.value=still?0:t;if(frog.motion)frog.motion.value=still?0:t;if(macaw.imported)bird.rotation.z=still?0:Math.sin(t*.8)*.008;for(const b of butterflies)if(b.imported){b.motion.value=still?0:t;b.still.value=still?1:0;}if(still)return;if(!macaw.imported)macaw.head.rotation.y=Math.sin(t*.65)*.12;if(!jaguar.imported)jaguar.tail.rotation.y=Math.sin(t*.5)*.13;if(!frog.imported)frog.group.scale.y=1.15+Math.sin(t*1.9)*.013;for(const b of butterflies){b.group.position.set(b.home.x+Math.sin(t*.55+b.phase)*.48,b.home.y+Math.sin(t*.8+b.phase)*.28,b.home.z+Math.cos(t*.6+b.phase)*.24);b.group.rotation.z=Math.sin(t*.5+b.phase)*.12;if(!b.imported){b.wings[0].rotation.y=.25+Math.sin(t*6+b.phase)*.9;b.wings[1].rotation.y=-.25-Math.sin(t*6+b.phase)*.9}}},dispose(){landscape.dispose();habitat.dispose();for(const t of textures){t.dispose();t.source?.data?.close?.();}for(const m of mats)m.dispose();for(const g of geos)g.dispose()},stats:{plants:families.reduce((n,f)=>n+f.entries.length,0),animals:4}};
}
