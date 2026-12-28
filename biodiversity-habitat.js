import {riverCenter,riverWidth,terrainHeight} from './biodiversity-landscape.js?v=46';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

/* Reference-led, full-volume forest: buttresses, epiphytes and a layered understory. */
export function buildReferenceHabitat(T,mobile=false){
  const root=new T.Group();root.name='Reference rainforest habitat';
  const geometries=new Set(),materials=new Set(),textures=new Set(),batches=[],staticBark=[],staticVines=[],forestBark=[],crownAnchors=[];let disposed=false,envTarget=null,leafDetail=null,palmHosts=[],crownsReady=false,seed=81963;
  const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296),range=(a,b)=>a+(b-a)*rnd(),G=g=>(geometries.add(g),g),M=m=>(materials.add(m),m),dummy=new T.Object3D();
  const mat=(color,extra={})=>M(new T.MeshStandardMaterial({color,roughness:.61,...extra}));
  const bark=mat('#6b7050',{roughness:.94}),vine=mat('#405127',{roughness:.92}),green=mat('#5a7c2b',{side:T.DoubleSide,roughness:.47}),mossMat=mat('#6a812e',{side:T.DoubleSide,roughness:.95});
  const orchidPink=mat('#d86bb4',{side:T.DoubleSide,roughness:.43}),orchidWhite=mat('#e9dfc9',{side:T.DoubleSide,roughness:.47}),orchidLip=mat('#952968',{side:T.DoubleSide,roughness:.4}),pollen=mat('#d8b945');
  function ribbon(kind){
    const p=[],uv=[],ix=[],colors=[];
    for(let i=0;i<=20;i++){const t=i/20,width=(kind==='moss'?.06:kind==='spear'?.10:.20)*Math.pow(Math.sin(Math.PI*t),.7),color=new T.Color();
      if(kind==='rosette')color.lerpColors(new T.Color('#ac4b24'),new T.Color('#607c27'),Math.pow(t,.65));else if(kind==='spear')color.lerpColors(new T.Color('#8c2635'),new T.Color('#e35c38'),t);else color.set('#ffffff');
      for(let j=0;j<3;j++){const x=(j-1)*width,y=kind==='spear'?t*.95:kind==='moss'?t:Math.sin(t*Math.PI)*.45-.08*t,z=kind==='spear'?t*.32:kind==='moss'?t*t*.20:t*1.25;p.push(x,y+Math.abs(x)*.26,z);uv.push(j/2,t);colors.push(color.r*(j===1?.91:1),color.g*(j===1?.91:1),color.b*(j===1?.91:1));}
      if(i<20)for(let j=0;j<2;j++){const a=i*3+j;ix.push(a,a+3,a+1,a+1,a+3,a+4);}
    }
    const g=G(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ix);g.computeVertexNormals();return g;
  }
  function batch(geometry,material,name){const b={geometry,material,name,items:[]};batches.push(b);return b;}
  function place(b,pos,scale=[1,1,1],rot=[0,0,0],color='#ffffff'){dummy.position.set(...pos);dummy.scale.set(...scale);dummy.rotation.set(...rot);dummy.updateMatrix();b.items.push({matrix:dummy.matrix.clone(),color:new T.Color(color)});}
  const rosette=batch(ribbon('rosette'),mat('#ffffff',{vertexColors:true,side:T.DoubleSide,roughness:.45}),'red bromeliad rosettes'),spear=batch(ribbon('spear'),mat('#ffffff',{vertexColors:true,side:T.DoubleSide,roughness:.4}),'bromeliad inner bracts'),moss=batch(ribbon('moss'),mossMat,'epiphytic moss');
  const heart=new T.Shape();heart.moveTo(0,0);heart.bezierCurveTo(-.1,-.12,-.6,.05,-.45,.4);heart.quadraticCurveTo(-.3,.8,0,1);heart.quadraticCurveTo(.3,.8,.45,.4);heart.bezierCurveTo(.6,.05,.1,-.12,0,0);
  const tinyLeaf=G(new T.ShapeGeometry(heart,12)),leafPositions=tinyLeaf.attributes.position;for(let i=0;i<leafPositions.count;i++)leafPositions.setZ(i,Math.sin(leafPositions.getY(i)*Math.PI)*.12+Math.abs(leafPositions.getX(i))*.18);tinyLeaf.computeVertexNormals();
  const epiphytes=batch(tinyLeaf,green,'climbing epiphyte leaves');
  function tube(points,r,collection=staticVines){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));collection.push(new T.TubeGeometry(curve,Math.max(16,points.length*7),r,mobile?5:7,false));}
  function bromeliad(x,y,z,s=1,red=false){
    if(y<0){if(Math.abs(x-riverCenter(z))<riverWidth(z)+s)x=riverCenter(z)+(x<riverCenter(z)?-1:1)*(riverWidth(z)+s+.15);y=terrainHeight(x,z)+.07;}
    for(let i=0;i<12;i++)place(rosette,[x,y,z],[s*range(.8,1),s,s],[range(-.05,.15),i*Math.PI*2/12,0],red?'#e6b5b4':'#ffffff');
    for(let i=0;i<7;i++)place(spear,[x,y+.03,z],[s*.85,s*range(.65,1),s],[0,i*Math.PI*2/7,0],red?'#d48ac5':'#ffffff');
  }
  function rootSweep(points,radius,tip){
    const curve=new T.CatmullRomCurve3(points),segments=mobile?36:52,sides=mobile?10:14,frames=curve.computeFrenetFrames(segments,false),p=[],uv=[],ix=[];
    for(let i=0;i<=segments;i++){const t=i/segments,c=curve.getPointAt(t),r=tip+radius*Math.pow(1-t,1.25);
      for(let j=0;j<=sides;j++){const a=j/sides*Math.PI*2,ridge=1+.065*Math.sin(a*7+t*19)+.025*Math.sin(a*13-t*31),v=c.clone().addScaledVector(frames.normals[i],Math.cos(a)*r*ridge).addScaledVector(frames.binormals[i],Math.sin(a)*r*ridge);
        p.push(v.x,v.y,v.z);uv.push(j/sides,t*curve.getLength()*.8);if(i<segments&&j<sides){const n=i*(sides+1)+j;ix.push(n,n+1,n+sides+1,n+1,n+sides+2,n+sides+1);}}
    }const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();geo.userData.grounded=true;staticBark.push(geo);
  }
  function trunk(x,z,height,radius){
    const p=[],uv=[],ix=[],radial=28,levels=30;
    for(let i=0;i<=levels;i++){const t=i/levels,r=radius*(1-.33*t+Math.exp(-t*22)*.7),cx=x+Math.sin(t*4)*.13,cz=z+Math.sin(t*3)*.12;
      for(let j=0;j<=radial;j++){const a=j/radial*Math.PI*2,rr=r*(1+.075*Math.sin(a*7+t*6)+.035*Math.sin(a*13));p.push(cx+Math.cos(a)*rr,-.63+t*height,cz+Math.sin(a)*rr);uv.push(j/radial,t*height*.6);if(i<levels&&j<radial){const n=i*(radial+1)+j;ix.push(n,n+1,n+radial+1,n+1,n+radial+2,n+radial+1);}}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();staticBark.push(g);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4+range(-.17,.17),length=range(2.2,3.8),points=[];
      for(let i=0;i<=16;i++){const t=i/16,bend=Math.sin(t*Math.PI)*.20*Math.sin(j*2.3),px=x+Math.cos(a)*(.36+t*length)-Math.sin(a)*bend,pz=z+Math.sin(a)*(.36+t*length)+Math.cos(a)*bend;
        points.push(new T.Vector3(px,terrainHeight(px,pz)+radius*.38*Math.pow(1-t,1.3)+radius*1.2*Math.exp(-t*7)-.06*t*t,pz));}
      rootSweep(points,radius*.32,.008);
      for(const sign of [-1,1]){const t=.36+range(0,.18),origin=points[Math.round(t*16)],a2=a+sign*range(.35,.8),span=length*range(.38,.58),fork=[];
        for(let i=0;i<=10;i++){const u=i/10,px=origin.x+Math.cos(a2)*span*u,pz=origin.z+Math.sin(a2)*span*u;fork.push(new T.Vector3(px,terrainHeight(px,pz)+.07*(1-u)+Math.max(0,origin.y-terrainHeight(origin.x,origin.z))*(1-u)**3-.025*u,pz));}
        rootSweep(fork,radius*.115,.003);
      }
    }
    for(let j=0;j<(mobile?5:9);j++){const a=j/9*Math.PI*2,pts=[];for(let i=0;i<=20;i++){const t=i/20,angle=a+t*1.1;pts.push([x+Math.cos(angle)*(radius+.025),-.4+t*height*.76,z+Math.sin(angle)*(radius+.025)]);}tube(pts,range(.014,.032));}
    for(let i=0;i<(mobile?110:210);i++){const y=range(-.3,height*.82),a=range(0,Math.PI*2),r=radius*(1-.33*(y+.63)/height)+.05;place(moss,[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[range(.5,1.8),range(.12,.38),range(.5,1.8)],[range(-.9,-.1),-a,range(-1.2,1.2)],new T.Color().setHSL(range(.18,.26),.35,range(.45,.67)));}
    for(let i=0;i<(mobile?20:34);i++){const y=range(.6,8),a=range(-.3,3.2),r=radius+.10;place(epiphytes,[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[range(.12,.23),range(.20,.37),.025],[range(-.2,.25),a,range(-.7,.7)],i%3===0?'#a7b65d':'#8ba959');}
  }
  trunk(-5.4,-.8,14,.64);trunk(5.5,-6.7,15,.55);
  for(const [x,z,r] of [[-5.4,-.8,.64],[5.5,-6.7,.55]])for(let k=0;k<6;k++){
    const p=[],uv=[],ix=[],a=k*Math.PI/3+.15;
    for(let i=0;i<=16;i++){const t=i/16,d=r*.65+t*2.3,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d,soil=terrainHeight(px,pz)+.025,crest=soil+1.65*Math.pow(1-t,2.1);
      for(let j=0;j<3;j++){const side=j-1,offset=side*.09*(1-t*.6);p.push(px-Math.sin(a)*offset,j===1?crest:soil,pz+Math.cos(a)*offset);uv.push(t*2,j/2);}
      if(i<16)for(let j=0;j<2;j++){const n=i*3+j;ix.push(n,n+3,n+1,n+1,n+3,n+4);}
    }const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();geo.userData.grounded=true;staticBark.push(geo);
  }
  // Mid-distance trees have continuous tapered forks instead of uniform poles.
  function sweptBranch(points,radius,tipRatio=.12){
    const curve=new T.CatmullRomCurve3(points),segments=mobile?24:36,radial=mobile?12:20,frames=curve.computeFrenetFrames(segments,false),p=[],uv=[],ix=[],length=curve.getLength();
    for(let i=0;i<=segments;i++){const t=i/segments,center=curve.getPointAt(t),r=radius*(1-t*(1-tipRatio))*(1+.22*Math.exp(-t*24));for(let j=0;j<=radial;j++){const a=j/radial*Math.PI*2,ridge=1+.045*Math.sin(a*9+t*13)+.025*Math.sin(a*17-t*21),v=center.clone().addScaledVector(frames.normals[i],Math.cos(a)*r*ridge).addScaledVector(frames.binormals[i],Math.sin(a)*r*ridge);p.push(v.x,v.y,v.z);uv.push(j/radial*2,t*length*.65);if(i<segments&&j<radial){const n=i*(radial+1)+j;ix.push(n,n+1,n+radial+1,n+1,n+radial+2,n+radial+1);}}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();forestBark.push(g);
  }
  const treeCount=mobile?54:82;
  for(let i=0;i<treeCount;i++){
    const row=i%5,side=i%2?1:-1,x=i<18?side*range(row===0?5.2:1.8,row===0?10:12):i%3===0?range(-32,32):side*range(13,30),z=i<18?range(-13-row*4,-9-row*4):i%3===0?range(-54,-28):range(-35,12),height=range(12,22),radius=range(.3,.7),leanX=range(-.8,.8),leanZ=range(-.6,.6),origin=new T.Vector3(x,-.63,z);
    const top=new T.Vector3(x+leanX,height-.63,z+leanZ);sweptBranch([origin,new T.Vector3(x-.12,height*.27,z+.15),new T.Vector3(x+leanX*.55,height*.63,z+leanZ*.4),top],radius,.22);crownAnchors.push(top);
    for(let j=0;j<3;j++){const a=j*Math.PI*2/3+range(-.5,.5),startY=height*(.40+j*.12),start=new T.Vector3(x+leanX*.45,startY,z+leanZ*.4),reach=range(1.7,3.3),end=new T.Vector3(x+Math.cos(a)*reach,startY+range(1.4,2.7),z+Math.sin(a)*reach),mid=start.clone().lerp(end,.55).add(new T.Vector3(0,-.25,0));sweptBranch([start,mid,end],radius*range(.28,.43),.07);crownAnchors.push(end);
      const fork=end.clone().add(new T.Vector3(Math.cos(a+.8)*.9,.8,Math.sin(a+.8)*.9));sweptBranch([mid,mid.clone().lerp(fork,.55),fork],radius*.15,.04);crownAnchors.push(fork);
    }
    for(let j=0;j<3;j++){const a=j*Math.PI*2/3,tip=new T.Vector3(x+Math.cos(a)*radius*3,-.61,z+Math.sin(a)*radius*3);sweptBranch([origin.clone().add(new T.Vector3(0,radius,0)),origin.clone().lerp(tip,.6).add(new T.Vector3(0,.12,0)),tip],radius*.3,.07);}
    if(i%2===0)tube([[x,8,z],[x+.18,6.5,z+.1],[x-.1,4.7,z+.3]],.012);
  }
  tube([[-5.4,8,-.8],[-3,8.8,-2],[-.8,7.8,-4],[2.2,8.0,-6],[5.5,9,-6.7]],.17,staticBark);
  for(let i=0;i<(mobile?20:38);i++){const x=range(-7,8),z=range(-13,-3),top=range(8,13),bottom=range(2.6,6.1);tube([[x,top,z],[x+.12,top-2,z+.14],[x-.16,bottom+1.2,z+.28],[x+.1,bottom,z+.4]],range(.008,.02));}
  for(const p of [[-5.1,5.9,.05,1,true],[-4.8,1.4,-.1,.9,false],[5.3,4.4,-6.0,1,true],[5.9,1.8,-6,.72,true],[-.5,-.56,2.2,.88,false],[-3,-.56,-4.5,.7,true],[6.7,-.56,-4.5,.85,false],[.1,-.56,-9,.6,false]])bromeliad(...p);
  function petalGeometry(){const p=[],uv=[],ix=[],rings=6,segments=18;for(let r=0;r<=rings;r++){const t=r/rings;for(let j=0;j<=segments;j++){const a=j/segments*Math.PI*2;p.push(Math.cos(a)*t*.65,Math.sin(a)*t,t*t*.20+Math.cos(a)*.03);uv.push(.5+Math.cos(a)*t*.5,.5+Math.sin(a)*t*.5);if(r<rings&&j<segments){const n=r*(segments+1)+j;ix.push(n,n+1,n+segments+1,n+1,n+segments+2,n+segments+1);}}}const g=G(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;}
  const petal=petalGeometry(),pink=batch(petal,orchidPink,'pink orchid petals'),white=batch(petal,orchidWhite,'ivory orchid petals'),lips=batch(petal,orchidLip,'orchid lips'),centers=batch(G(new T.SphereGeometry(1,10,8)),pollen,'orchid pollen columns');
  function orchid(x,y,z,size,whiteFlower=false){const b=whiteFlower?white:pink;for(let i=0;i<5;i++){const a=i*Math.PI*2/5;place(b,[x+Math.cos(a)*size*.6,y+Math.sin(a)*size*.6,z],[size*.62,size*.74,size],[.12,Math.sin(a)*.16,a-Math.PI/2]);}place(lips,[x,y-size*.43,z+size*.16],[size*.45,size*.55,size],[.35,0,0]);place(centers,[x,y,z+size*.17],[size*.09,size*.15,size*.13]);}
  for(const [x,y,z,whiteFlowers]of [[-5,3.5,.05,false],[-4.7,4.4,-.1,true],[5.2,5.7,-6,false],[5.8,8.5,-6.4,true],[-2.8,6,-7,false],[7,2.4,-9,true]]){
    tube([[x-.25,y-.5,z-.12],[x,y,z],[x+.6,y+.25,z+.2],[x+1.1,y-.1,z+.35]],.013);
    for(let i=0;i<(mobile?5:8);i++)orchid(x+i*.14,y+Math.sin(i*.48)*.22,z+i*.035,range(.13,.20),whiteFlowers);
  }
  const bractGeo=ribbon('spear'),bracts=batch(bractGeo,mat('#e74e20',{side:T.DoubleSide,roughness:.43}),'heliconia bracts');
  for(const [x,z,height]of [[-6.6,1.4,2.8],[-3.3,-3.8,3.3],[6.6,-4,3.5],[8,-8,2.7]]){tube([[x,-.6,z],[x+.05,height*.5,z],[x+.16,height,z]],.025);for(let i=0;i<7;i++)place(bracts,[x+.1,height-i*.24,z+.1],[.95,.53,.9],[0,i%2?.7:-.7,i%2?-1.05:1.05],i%2?'#ef823a':'#dc4b25');}
  function merge(list,material,name){
    for(const geo of list)if(!geo.userData.grounded){const p=geo.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),t=Math.max(0,Math.min(1,(1.5-y)/1.8));p.setY(i,y+(terrainHeight(p.getX(i),p.getZ(i))+.63)*t);}}
    const g=G(mergeGeometries(list,false));for(const old of list)old.dispose();g.computeVertexNormals();const mesh=new T.Mesh(g,material);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  }
  merge(staticBark,bark,'reference buttressed trees');merge(forestBark,bark,'detailed branching background');merge(staticVines,vine,'hanging lianas');
  for(const b of batches){const m=new T.InstancedMesh(b.geometry,b.material,b.items.length);m.name=b.name;b.items.forEach((v,i)=>{m.setMatrixAt(i,v.matrix);m.setColorAt(i,v.color)});m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere();m.castShadow=true;m.receiveShadow=true;root.add(m);}
  function ownTexture(t,srgb=false,repeat=1){textures.add(t);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=8;return t;}
  async function enrich(renderer,closed=()=>false,ground,base=new URL('.',import.meta.url)){
    const url=p=>new URL(p,base).href;
    async function texture(path){if(typeof createImageBitmap==='function'){const bitmap=await new T.ImageBitmapLoader().setOptions({imageOrientation:'flipY'}).loadAsync(url(path));const t=new T.Texture(bitmap);t.flipY=false;t.needsUpdate=true;return t;}return new T.TextureLoader().loadAsync(url(path));}
    const assets=await Promise.allSettled([
      ...['bark_brown_02-color.jpg','bark_brown_02-normal.jpg','bark_brown_02-roughness.jpg','forest_floor-color.jpg','forest_floor-normal.jpg','forest_floor-roughness.jpg'].map(f=>texture('textures/'+f)),
      new GLTFLoader().loadAsync(url('models/fern/fern.gltf')),new GLTFLoader().loadAsync(url('models/broadleaf/plant.gltf')),fetch(url('models/broadleaf/canopy-leaves.json')).then(r=>{if(!r.ok)throw new Error('Canopy details unavailable');return r.json();})
    ]);
    if(disposed||closed()){for(const a of assets)if(a.status==='fulfilled'){if(a.value.isTexture){a.value.dispose();a.value.source?.data?.close?.();}else a.value.scene?.traverse(o=>{o.geometry?.dispose();for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){for(const t of Object.values(m))if(t?.isTexture){t.dispose();t.source?.data?.close?.();}m.dispose();}});}return false;}
    for(let i=0;i<6;i++)if(assets[i].status==='fulfilled')ownTexture(assets[i].value,i===0||i===3,i<3?1:40);
    for(const [i,key]of [[0,'map'],[1,'normalMap'],[2,'roughnessMap']])if(assets[i].status==='fulfilled')bark[key]=assets[i].value;
    bark.color.set('#a4a18b');bark.normalScale.set(.72,.72);bark.needsUpdate=true;
    root.parent?.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.name==='detailed rainforest bark'||m?.name==='detailed distant bark'){m.map=bark.map;m.normalMap=bark.normalMap;m.roughnessMap=bark.roughnessMap;m.normalScale.set(.8,.8);m.color.set(m.name==='detailed distant bark'?'#87947d':'#a09b83');m.roughness=.92;m.needsUpdate=true;}});
    if(ground){for(const [i,key]of [[3,'map'],[4,'normalMap'],[5,'roughnessMap']])if(assets[i].status==='fulfilled')ground.material[key]=assets[i].value;ground.material.color.set('#a3ae83');ground.material.normalScale.set(.65,.65);ground.material.needsUpdate=true;}
    function scanned(asset,fern){
      asset.scene.updateMatrixWorld(true);let variant=0;asset.scene.traverse(source=>{
        if(!source.isMesh||(!fern&&!source.material.name.includes('leaves')))return;
        const geometry=G(source.geometry.clone().applyMatrix4(source.matrixWorld)),material=M(source.material.clone());material.color.set(fern?'#a4b679':'#a3b78c');material.roughness=fern?.64:.46;material.alphaTest=.48;material.side=T.DoubleSide;material.envMapIntensity=.45;
        for(const t of Object.values(material))if(t?.isTexture)textures.add(t);
        const count=fern?(mobile?24:36):(mobile?44:68),mesh=new T.InstancedMesh(geometry,material,count);mesh.name=fern?'photogrammetry ferns':'scanned broadleaf understory';
        for(let i=0;i<count;i++){
          let x=(i%2?1:-1)*range(3.8,10),z=range(-12,3),y=-.57,s;
          if(i>count*.55){x=range(-7,7);z=range(-17,-9);}s=fern?range(1.5,2.6):range(1.35,2.8);
          if(fern&&i<5){x=range(-3.1,2);z=range(1.1,4.3);s=range(1.4,2.0);}
          if(!fern&&i>=count-(mobile?8:12)){x=range(-12,12);z=range(-28,-16);y=-.57;s=range(2.4,3.8);}
          if(i>count*.65){x=i%2?(i%4===1?-1:1)*range(11,27):range(-28,28);z=i%2?range(-30,9):range(-48,-24);y=-.57;s=fern?range(2,3):range(2.8,4.2);}
          if(y<0&&z<10&&z>-35&&Math.abs(x-riverCenter(z))<riverWidth(z)+.8)x=riverCenter(z)+(x<riverCenter(z)?-1:1)*(riverWidth(z)+.9);if(y<0)y=terrainHeight(x,z)+.06;dummy.position.set(x,y,z);dummy.rotation.set(0,range(0,Math.PI*2),0);dummy.scale.setScalar(s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color().setHSL(range(.20,.26),.12,range(.77,.94)));
        }
        mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
        // Fern assets are ground plants. Keep them on the forest floor; the palm hosts
        // already have their own fronds, and lifting full ferns made them float in the sky.
        variant++;
        if(!fern&&assets[8].status==='fulfilled')assets[8].value.forEach((leaf,k)=>{
          const geo=G(new T.BufferGeometry());for(const key of ['position','normal','uv'])geo.setAttribute(key,new T.Float32BufferAttribute(leaf[key],key==='uv'?2:3));geo.setIndex(leaf.index);
          if(!leafDetail)leafDetail={material,geometries:[]};leafDetail.geometries[k]=G(geo.clone().rotateX(-Math.PI/2).translate(0,.5,0));
        });
      });
    }
    if(assets[6].status==='fulfilled')scanned(assets[6].value,true);if(assets[7].status==='fulfilled')scanned(assets[7].value,false);
    renderer.shadowMap.needsUpdate=true;
    if(renderer.isWebGLRenderer){try{const {RGBELoader}=await import('./vendor/RGBELoader.js'),hdr=await new RGBELoader().loadAsync(url('textures/rainforest-trail.hdr'));if(disposed||closed()){hdr.dispose();return false;}textures.add(hdr);hdr.mapping=T.EquirectangularReflectionMapping;const pmrem=new T.PMREMGenerator(renderer);envTarget=pmrem.fromEquirectangular(hdr);pmrem.dispose();}catch(error){console.warn('Rainforest environment light unavailable',error);}}
    return assets[6].status==='fulfilled'&&assets[7].status==='fulfilled'&&assets[8].status==='fulfilled';
  }
  return{root,enrich,setPalmHosts(hosts){palmHosts=hosts},get crownAnchors(){return crownAnchors},get crownsReady(){return crownsReady},get leafDetail(){return leafDetail},get environment(){return envTarget?.texture},stats:{trees:2+treeCount,crowns:crownAnchors.length,bromeliads:8,orchidClusters:6},dispose(){disposed=true;envTarget?.dispose();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures){t.dispose();t.source?.data?.close?.();}}};
}
