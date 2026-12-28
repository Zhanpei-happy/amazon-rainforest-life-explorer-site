// Layered rainforest geometry; the HDR photograph supplies light, never a backdrop.
export async function buildRainforest(T,renderer,mobile){
  const root=new T.Group(),geometries=[],materials=[],textures=[],shaders=[];
  let detailsReady=false,disposed=false,envTexture=null,envTarget=null;
  const dry={value:0},cut={value:0},wind={value:0};
  let seed=8037;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},range=(a,b)=>a+(b-a)*random();
  const loader=new T.TextureLoader();
  function texture(file,repeat,color=false){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
    const ctx=canvas.getContext('2d');ctx.fillStyle=file.includes('normal')?'#8080ff':file.includes('roughness')?'#dddddd':'#758169';ctx.fillRect(0,0,1,1);
    const tex=new T.CanvasTexture(canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(...repeat);tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(color)tex.colorSpace=T.SRGBColorSpace;textures.push(tex);
    loader.loadAsync('./textures/'+file).then(loaded=>{
      if(disposed){loaded.dispose();return}
      loaded.wrapS=loaded.wrapT=T.RepeatWrapping;loaded.repeat.copy(tex.repeat);loaded.anisotropy=tex.anisotropy;loaded.colorSpace=tex.colorSpace;textures.push(loaded);
      // Texture dimensions are immutable after GPU upload; swap the resource.
      for(const material of materials)for(const key of ['map','normalMap','roughnessMap'])if(material[key]===tex){material[key]=loaded;material.needsUpdate=true}
      tex.dispose();root.dispatchEvent({type:'change'});
    }).catch(error=>console.warn('Forest texture unavailable',file,error));
    return tex;
  }
  const [bark,barkNormal,barkRough,floor,floorNormal,floorRough]=[
    texture('bark_brown_02-color.jpg',[2,4],true),texture('bark_brown_02-normal.jpg',[2,4]),texture('bark_brown_02-roughness.jpg',[2,4]),
    texture('forest_floor-color.jpg',[48,48],true),texture('forest_floor-normal.jpg',[48,48]),texture('forest_floor-roughness.jpg',[48,48])
  ];
  function reactive(material,leaf=false){
    material.onBeforeCompile=shader=>{
      shader.uniforms.uDry=dry;shader.uniforms.uCut=cut;shader.uniforms.uWind=wind;
      shader.vertexShader='attribute float aRemoval; varying float vRemoval; varying vec3 vForestWorld; uniform float uCut,uDry,uWind;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vRemoval=aRemoval;
        ${leaf?'transformed.z+=sin(position.y*4.+uWind)*position.y*.014; transformed.y*=1.-uDry*position.y*.18;':''}
      `).replace('#include <project_vertex>',`
        vec4 mvPosition=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          mvPosition=instanceMatrix*mvPosition;
        #endif
        float removal=smoothstep(aRemoval-.10,aRemoval+.16,uCut)*step(aRemoval,.98);
        mvPosition.y=mix(mvPosition.y,-1.3,removal);
        vForestWorld=(modelMatrix*mvPosition).xyz;
        mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;
      `);
      shader.fragmentShader='varying float vRemoval;varying vec3 vForestWorld;uniform float uDry,uCut;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        ${leaf?'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.45,.80,.35),uDry*.62);':'float moss=(1.-smoothstep(-.7,2.3,vForestWorld.y))*(.4+.25*sin(vForestWorld.x*4.+vForestWorld.z*7.));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.72,.35),moss);'}
      `);shaders.push(shader);
    };material.customProgramCacheKey=()=>leaf?'forest-leaf-v2':'forest-bark-v2';materials.push(material);return material;
  }
  const barkMat=reactive(new T.MeshStandardMaterial({map:bark,normalMap:barkNormal,normalScale:new T.Vector2(.8,.8),roughnessMap:barkRough,color:'#babaaa',roughness:1,envMapIntensity:.28}));
  // Veins and mottled cuticle are baked once, rather than drawn per leaf.
  function botanicalMap(){
    const w=128,h=256,data=new Uint8Array(w*h*4);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x/(w-1),v=y/(h-1),center=Math.abs(u-.5),rib=Math.exp(-center*190),side=Math.pow(Math.max(0,Math.cos((v-center*.44)*Math.PI*35)),20)*(1-center)*.21;
      const n=range(-.07,.07),tone=.74+Math.sin(v*3.14)*.22+n+rib*.18+side;
      const i=(y*w+x)*4;data[i]=Math.round(89*tone);data[i+1]=Math.round(125*tone);data[i+2]=Math.round(65*tone);data[i+3]=255;
    }
    const tex=new T.DataTexture(data,w,h,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;textures.push(tex);return tex;
  }
  const leafMat=reactive(new T.MeshPhysicalMaterial({map:botanicalMap(),side:T.DoubleSide,roughness:.82,clearcoat:.025,clearcoatRoughness:.8,color:'#c3c9ae',envMapIntensity:.25}),true);
  function leafGeometry(narrow=false){
    const p=[],uv=[],ix=[],rows=mobile?12:18,cols=6;
    for(let i=0;i<=rows;i++){
      const t=i/rows,shape=Math.pow(Math.sin(Math.PI*t),narrow?.55:.72)*(1+.035*Math.sin(t*37));
      for(let j=0;j<=cols;j++){
        const side=j/cols*2-1;
        p.push(side*shape*(narrow?.17:.36),t,Math.sin(t*Math.PI)*.10-t*t*.30+Math.pow(Math.abs(side),1.2)*shape*.095);
        uv.push(j/cols,t);
        if(i<rows&&j<cols){const a=i*(cols+1)+j;ix.push(a,a+1,a+cols+1,a+1,a+cols+2,a+cols+1)}
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
  }
  const lists={trunk:[],branch:[],root:[],leaf:[],palm:[],vine:[],distantTrunk:[],distantLeaf:[],tropicalBlade:[],fan:[],petiole:[]},dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
  function place(list,x,y,z,sx,sy,sz,rx,ry,rz,removal,color){dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();list.push({matrix:dummy.matrix.clone(),removal,color:new T.Color(color)})}
  function segment(list,a,b,r,removal,color){dummy.position.copy(a).add(b).multiplyScalar(.5);const dir=b.clone().sub(a);dummy.quaternion.setFromUnitVectors(up,dir.clone().normalize());dummy.scale.set(r,dir.length(),r);dummy.updateMatrix();list.push({matrix:dummy.matrix.clone(),removal,color:new T.Color(color)})}
  const treeLocations=[];
  for(let i=0;i<(mobile?58:88);i++){
    const z=i<10?range(0,8):range(-37,0),x=(i%2?1:-1)*range(i<10?3.3:2.9,i<10?8:18),height=range(9,17),radius=range(.23,.62);
    const clearing=x>-.6&&x<12&&z>-17&&z<8,removal=clearing?range(.15,.78):1.5;
    treeLocations.push({x,z,radius,height,removal});
    place(lists.trunk,x,height*.5-1,z,radius,height,radius,range(-.025,.025),range(0,6.28),range(-.035,.035),removal,'#c2c4ae');
    for(let j=0;j<5;j++){
      const a=j*6.28/5+range(-.2,.2),len=radius*range(3,5);
      // Keep the river view open around the trunks; buttress roots belong to
      // the separate root-study page and made this bank look overgrown.
      const angle=range(0,6.28),length=range(1.6,4.1),y=height*range(.53,.91);
      const end=new T.Vector3(x+Math.cos(angle)*length,y,z+Math.sin(angle)*length);
      segment(lists.branch,new T.Vector3(x,y-.9,z),end,radius*.4,removal,'#a9ac91');
      for(let k=0;k<(mobile?13:22);k++)place(lists.leaf,end.x+range(-1.5,1.5),end.y+range(-.6,1),end.z+range(-1.5,1.5),range(.55,1),range(.65,1.6),range(.65,1.6),range(-1.4,1.4),range(0,6.28),range(-1,1),removal,new T.Color().setHSL(range(.23,.30),range(.18,.35),range(.65,.88)));
    }
    if(i%3===0)place(lists.vine,x+.5,height*.25,z+.5,1,height*.55,1,0,range(0,6.28),range(-.06,.06),removal,'#7d885f');
  }
  // Uneven understory: broad leaves, young palms and several fern scales.
  for(let i=0;i<(mobile?108:160);i++){
    const x=(i%2?1:-1)*range(1.8,14),z=range(-29,7),size=range(.55,1.5),removal=x>0&&z>-17&&z<8?range(.2,.8):1.5;
    // Photogrammetry plants supply the near field; small curved pinnae sit farther away.
    if(z < -14 && i%4===0)for(let j=0;j<5;j++){
      const angle=j*6.28/5;
      for(let k=1;k<=10;k++){
        const length=k/10*size*1.6,xx=x+Math.sin(angle)*length,zz=z+Math.cos(angle)*length,yy=-.9+Math.sin(k/10*Math.PI*.85)*size*1.4;
        for(let side of [-1,1])place(lists.palm,xx,yy,zz,.65,size*.65*(1-k/13),1,1.2,angle+side*.85,side*.2,removal,'#a5b792');
      }
    }
  }
  // Successive overlapping bands close the sightline without a flat photo wall.
  const depthBands=[{front:-26,back:-49,count:mobile?24:39},{front:-43,back:-81,count:mobile?30:47},{front:-73,back:-130,count:mobile?34:55}];
  for(const [bandIndex,band]of depthBands.entries())for(let i=0;i<band.count;i++){
    const z=range(band.back,band.front),spread=19+bandIndex*9,x=range(-spread,spread),height=range(13,23),radius=range(.17,.46);
    place(lists.distantTrunk,x,height*.5-1,z,radius,height,radius,range(-.035,.035),range(0,6.28),range(-.035,.035),1.5,'#9eaf9d');
    for(let j=0;j<(mobile?12:21);j++){
      const a=range(0,6.28),r=range(.3,3.8);
      place(lists.distantLeaf,x+Math.sin(a)*r,height*range(.63,.94),z+Math.cos(a)*r,range(.8,1.4),range(1.2,2.5),1,range(-1.4,1.4),a,range(-.5,.5),1.5,'#91a98c');
    }
    if(i%3===0)for(let j=0;j<9;j++)place(lists.distantLeaf,x+range(-1.5,1.5),range(-.7,1),z+range(-1,1),.8,range(1,2.4),1,range(.6,1.3),range(0,6.28),range(-.3,.3),1.5,'#789879');
  }
  // Smaller plants occur in patches, with breathing space around the carbon core.
  const plantPatches=Array.from({length:mobile?23:32},(_,i)=>({x:(i%2?1:-1)*range(2.2,8),z:range(-25,3),size:range(.8,1.3)}));
  for(let i=0;i<(mobile?6:8);i++)plantPatches.push({x:Math.sin(i*1.9)*1.4,z:-9-i*3.6,size:range(.55,.8)});
  for(const [i,patch]of plantPatches.entries()){
    const removal=patch.x>0&&patch.z>-17?range(.2,.8):1.5;
    if(i%2===0){
      const height=range(1,2)*patch.size;
      segment(lists.petiole,new T.Vector3(patch.x,-1,patch.z),new T.Vector3(patch.x,height-.5,patch.z),.055,removal,'#7c905d');
      for(let j=0;j<6;j++){
        const angle=j*6.28/6+range(-.2,.2),reach=range(.3,.6),base=new T.Vector3(patch.x,height-.7,patch.z),tip=new T.Vector3(patch.x+Math.sin(angle)*reach,height-.5+range(-.2,.25),patch.z+Math.cos(angle)*reach);
        segment(lists.petiole,base,tip,.017,removal,'#8b9f67');
        place(lists.fan,tip.x,tip.y,tip.z,patch.size*.72,patch.size*.85,patch.size*.72,range(.55,1.05),angle,range(-.15,.15),removal,'#a7c09c');
      }
    }else{
      for(let j=0;j<7;j++){
        const angle=j*6.28/7+range(-.15,.15),height=range(.65,1.45)*patch.size,reach=range(.2,.6),tip=new T.Vector3(patch.x+Math.sin(angle)*reach,height-.5,patch.z+Math.cos(angle)*reach);
        segment(lists.petiole,new T.Vector3(patch.x,-.97,patch.z),tip,.025,removal,'#829265');
        place(lists.tropicalBlade,tip.x,tip.y,tip.z,range(1.2,1.8)*patch.size,range(1.5,2.3)*patch.size,1.8,range(.55,1.15),angle,range(-.2,.2),removal,'#b3c5a0');
      }
    }
  }
  function fanGeometry(){
    const p=[],uv=[],ix=[],segments=64,rows=9;
    for(let i=0;i<=rows;i++)for(let j=0;j<=segments;j++){
      const v=i/rows,a=(j/segments-.5)*2.55,edge=.92+.08*Math.cos(a*18),r=v*edge,x=Math.sin(a)*r,y=Math.cos(a)*r;
      p.push(x,y,Math.sin(v*Math.PI)*.16+Math.cos(a*18)*v*.024);uv.push(j/segments,v);
      if(i<rows&&j<segments){const n=i*(segments+1)+j;ix.push(n,n+1,n+segments+1,n+1,n+segments+2,n+segments+1)}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
  }
  function trunkGeometry(){
    const g=new T.CylinderGeometry(.58,1,1,mobile?24:36,24),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(z,x),base=Math.pow(Math.max(0,.25-y),3)*1.8;
      const r=1+Math.sin(a*7+y*15)*.035+Math.cos(a*11-y*7)*.024+base*(.6+.4*Math.cos(a*5));p.setXYZ(i,x*r+Math.sin(y*4)*.045,y,z*r);
    }g.computeVertexNormals();return g;
  }
  function rootGeometry(){
    const p=[],uv=[],ix=[];
    for(let i=0;i<=18;i++){
      const t=i/18,x=t,z=Math.sin(t*Math.PI)*.055,y=Math.pow(1-t,2)*.64;
      p.push(x,0,z-.025,x,y,z,x,0,z+.025);uv.push(t,0,t,1,t,0);
      if(i<18){let a=i*3;ix.push(a,a+3,a+1,a+3,a+4,a+1,a+1,a+4,a+2,a+4,a+5,a+2)}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
  }
  function instances(g,material,data){
    geometries.push(g);const mesh=new T.InstancedMesh(g,material,data.length),removal=new Float32Array(data.length);
    data.forEach((v,i)=>{mesh.setMatrixAt(i,v.matrix);mesh.setColorAt(i,v.color);removal[i]=v.removal});g.setAttribute('aRemoval',new T.InstancedBufferAttribute(removal,1));mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;root.add(mesh);return mesh;
  }
  instances(trunkGeometry(),barkMat,lists.trunk);
  instances(new T.CylinderGeometry(.3,1,1,18,7),barkMat,lists.branch);
  const distantBark=barkMat.clone();distantBark.color.set('#889e8e');reactive(distantBark);
  instances(new T.CylinderGeometry(.55,1,1,12,8),distantBark,lists.distantTrunk);
  instances(leafGeometry(),leafMat,lists.distantLeaf);
  instances(fanGeometry(),leafMat,lists.fan);
  const proceduralBlades=instances(leafGeometry(),leafMat,lists.tropicalBlade);
  instances(new T.CylinderGeometry(.6,1,1,8,2),barkMat,lists.petiole);
  const proceduralCanopy=instances(leafGeometry(),leafMat,lists.leaf);instances(leafGeometry(true),leafMat,lists.palm);
  const curve=new T.CatmullRomCurve3(Array.from({length:19},(_,i)=>new T.Vector3(Math.sin(i*.63)*.11,i/18,Math.cos(i*.52)*.1)));
  instances(new T.TubeGeometry(curve,40,.025,6,false),barkMat,lists.vine);
  const floorGeo=new T.PlaneGeometry(260,260,mobile?100:160,mobile?100:160),fp=floorGeo.attributes.position;
  for(let i=0;i<fp.count;i++){const x=fp.getX(i),y=fp.getY(i);fp.setZ(i,Math.sin(x*.36)*Math.cos(y*.29)*.12+Math.sin(x*1.1+y*.6)*.05)}floorGeo.computeVertexNormals();geometries.push(floorGeo);
  const floorMat=new T.MeshStandardMaterial({map:floor,normalMap:floorNormal,normalScale:new T.Vector2(.75,.75),roughnessMap:floorRough,color:'#8d9b78',roughness:1,envMapIntensity:.35});materials.push(floorMat);
  const ground=new T.Mesh(floorGeo,floorMat);ground.rotation.x=-Math.PI/2;ground.position.set(0,-1.04,-55);root.add(ground);
  const clearcut=new T.Group();root.add(clearcut);
  const woodData=new Uint8Array(128*128*4);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const xx=(x-61)/64,yy=(y-66)/64,a=Math.atan2(yy,xx),r=Math.hypot(xx,yy)+Math.sin(a*5)*.014;
    const rings=Math.pow(Math.max(0,Math.cos(r*125+Math.sin(a*3)*.5)),8),n=range(-5,5),i=(y*128+x)*4;
    woodData[i]=174-rings*30+n;woodData[i+1]=139-rings*28+n;woodData[i+2]=87-rings*20+n;woodData[i+3]=255;
  }
  const woodMap=new T.DataTexture(woodData,128,128,T.RGBAFormat);woodMap.needsUpdate=true;woodMap.colorSpace=T.SRGBColorSpace;textures.push(woodMap);
  const stumpGeo=new T.CylinderGeometry(.85,1,.48,36,6),ringGeo=new T.CircleGeometry(.85,48),cutMat=new T.MeshStandardMaterial({map:woodMap,color:'#c1ae87',roughness:.95});geometries.push(stumpGeo,ringGeo);materials.push(cutMat);
  const stumpMat=new T.MeshStandardMaterial({map:bark,normalMap:barkNormal,roughness:1,color:'#8c8970'});materials.push(stumpMat);
  for(const tree of treeLocations.filter(t=>t.removal<1)){
    const group=new T.Group();group.position.set(tree.x,-.98,tree.z);group.userData.threshold=tree.removal;
    const stump=new T.Mesh(stumpGeo,stumpMat);stump.scale.set(tree.radius,.8,tree.radius);stump.position.y=.16;group.add(stump);
    const ring=new T.Mesh(ringGeo,cutMat);ring.rotation.x=-Math.PI/2;ring.scale.setScalar(tree.radius);ring.position.y=.355;group.add(ring);
    const log=new T.Mesh(new T.CylinderGeometry(tree.radius*.5,tree.radius*.8,tree.height*.45,24,6),[stumpMat,cutMat,cutMat]);geometries.push(log.geometry);log.rotation.z=Math.PI/2;log.rotation.y=range(-.7,.7);log.position.set(tree.height*.16,tree.radius*.7,range(-.5,.5));group.add(log);clearcut.add(group);
  }
  // Scanned details stream into the already-visible scene.
  (async()=>{
  const [{GLTFLoader},{RGBELoader}]=await Promise.all([import('./vendor/GLTFLoader.js'),import('./vendor/RGBELoader.js')]);
  const assets=await Promise.allSettled([new GLTFLoader().loadAsync('./models/fern/fern.gltf'),new RGBELoader().loadAsync('./textures/rainforest-trail.hdr'),new GLTFLoader().loadAsync('./models/broadleaf/plant.gltf'),fetch('./models/broadleaf/canopy-leaves.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()})]);
  if(disposed)return;
  if(assets[0].status==='fulfilled'){
    let index=0;assets[0].value.scene.traverse(source=>{
      if(!source.isMesh)return;
      const data=[];for(let i=0;i<(mobile?48:70);i++){
        const patch=plantPatches[(i+index*3)%plantPatches.length],x=patch.x+range(-1.2,1.2),z=patch.z+range(-1.1,1.1),s=range(.8,2.1)*patch.size;
        dummy.position.set(x,-.99,z);dummy.rotation.set(0,range(0,6.28),0);dummy.scale.setScalar(s);dummy.updateMatrix();data.push({matrix:dummy.matrix.clone(),removal:x>0&&z>-17&&z<8?range(.2,.8):1.5,color:new T.Color('#c2c8ae')});
      }
      const mat=reactive(source.material.clone(),true);mat.envMapIntensity=.4;mat.roughness=.78;mat.color.set('#b6c2a0');
      for(const key of ['map','normalMap','roughnessMap','metalnessMap'])if(mat[key])textures.push(mat[key]);
      instances(source.geometry.clone(),mat,data);index++;
    });
  }else console.warn('Fern model could not load',assets[0].reason);
  if(assets[2].status==='fulfilled'){
    assets[2].value.scene.traverse(source=>{
      if(!source.isMesh||!source.material.name.includes('leaves'))return;
      const data=[];
      const hostTrees=treeLocations.filter(tree=>tree.z< -4&&tree.z> -26);
      for(let i=0;i<(mobile?86:136);i++){
        const patch=plantPatches[i%plantPatches.length],epiphyte=i%5===0,host=hostTrees[i%hostTrees.length];
        const x=epiphyte?host.x+host.radius*.75:patch.x+range(-1,1),z=epiphyte?host.z+.18:patch.z+range(-1,1),s=epiphyte?range(1.5,2.5):range(1.9,3.2);
        dummy.position.set(x,epiphyte?range(2.1,4.2):-.98,z);dummy.rotation.set(epiphyte?.7:range(-.1,.1),range(0,6.28),0);dummy.scale.setScalar(s);dummy.updateMatrix();
        data.push({matrix:dummy.matrix.clone(),removal:x>0&&z>-17&&z<8?range(.2,.8):1.5,color:new T.Color('#c4c8b5')});
      }
      const mat=reactive(source.material.clone(),true);mat.envMapIntensity=.25;mat.roughness=.8;mat.color.set('#b9c4a5');
      for(const key of ['map','normalMap','roughnessMap','metalnessMap'])if(mat[key])textures.push(mat[key]);
      instances(source.geometry.clone(),mat,data);
      if(assets[3].status==='fulfilled'){
        root.remove(proceduralCanopy,proceduralBlades);
        assets[3].value.forEach((leaf,i)=>{
          const geometry=new T.BufferGeometry();
          for(const key of ['position','normal','uv'])geometry.setAttribute(key,new T.Float32BufferAttribute(leaf[key],key==='uv'?2:3));
          geometry.setIndex(leaf.index);
          instances(geometry,mat,lists.leaf.filter((_,j)=>j%assets[3].value.length===i));
          instances(geometry.clone(),mat,lists.tropicalBlade.filter((_,j)=>j%assets[3].value.length===i));
        });
      }
    });
  }else console.warn('Broad leaves could not load',assets[2].reason);
  if(assets[1].status==='fulfilled'){
    envTexture=assets[1].value;envTexture.mapping=T.EquirectangularReflectionMapping;
    const pmrem=new T.PMREMGenerator(renderer);envTarget=pmrem.fromEquirectangular(envTexture);pmrem.dispose();
  }else console.warn('Rainforest light could not load',assets[1].reason);
  detailsReady=true;root.dispatchEvent({type:'change'});
  })().catch(error=>console.warn('Detailed forest loading failed',error));
  let lastCut=-1;
  return {root,get environment(){return envTarget?.texture},get detailsReady(){return detailsReady},
    update(climate,clearing,time){
      dry.value=climate;cut.value=clearing;wind.value=time*.6;
      floorMat.color.setRGB(.43+climate*.08,.48-climate*.11,.35-climate*.14);
      if(Math.abs(lastCut-clearing)>.001){lastCut=clearing;clearcut.children.forEach(group=>{const n=T.MathUtils.smoothstep(clearing,group.userData.threshold-.08,group.userData.threshold+.15);group.scale.setScalar(Math.max(.0001,n));group.visible=n>.001})}
    },
    dispose(){disposed=true;geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());new Set(textures).forEach(t=>t.dispose());envTexture?.dispose();envTarget?.dispose()}
  };
}
