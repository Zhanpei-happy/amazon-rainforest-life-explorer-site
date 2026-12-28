export const riverCenter=z=>4.8-2.2*Math.sin((z+1)*.16);
export const riverWidth=z=>1.04+.20*Math.sin(z*.11+.4);
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
export function terrainHeight(x,z){
  const glade=smooth(.65,1.6,Math.hypot((x-2.65)/2.5,(z+3.15)/2.7)),bank=z>-35&&z<10?smooth(riverWidth(z)+.75,riverWidth(z)+3,Math.abs(x-riverCenter(z))):1;
  const hills=.28*Math.sin(x*.42)*Math.cos(z*.29)+.14*Math.sin(x*.94+z*.37)+.28*Math.exp(-((x+5)**2+(z+8)**2)/34)-.17*Math.exp(-((x-6)**2+(z+17)**2)/27);
  const berm=.23*Math.exp(-Math.pow((Math.abs(x-riverCenter(z))-riverWidth(z)-1.6)/1.25,2));
  const roots=.48*Math.exp(-((x+5.4)**2+(z+.8)**2)/2.8)+.42*Math.exp(-((x-5.5)**2+(z+6.7)**2)/3.1);
  const hummocks=.26*Math.sin(x*1.6+Math.sin(z*.8)) * Math.cos(z*1.15)+.085*Math.sin(x*3.8-z*2.5);
  const swale=-.28*Math.exp(-Math.pow((x+1.3-Math.sin(z*.48)*.75)/.65,2));
  return -.63+(hills*1.9+berm+roots+hummocks+swale)*glade*bank;
}

export function buildLandscape(T,mobile=false){
  const root=new T.Group();root.name='River and open canopy sky';const geometries=new Set(),materials=new Set(),textures=new Set(),flow={value:0},G=g=>(geometries.add(g),g),M=m=>(materials.add(m),m);
  const skyGeo=G(new T.SphereGeometry(82,32,20));
  const skyMat=M(new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new T.Color('#779eae')},horizon:{value:new T.Color('#aabfae')}},vertexShader:`varying vec3 vDirection;void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 top;uniform vec3 horizon;varying vec3 vDirection;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}void main(){vec3 d=normalize(vDirection);float h=smoothstep(0.,.9,d.y);vec3 color=mix(horizon,top,h);vec2 p=d.xz/(max(.12,d.y)+.28)*3.;float n=noise(p)*.62+noise(p*2.13)*.26+noise(p*4.1)*.12;float cloud=smoothstep(.56,.77,n)*smoothstep(.08,.32,d.y);color=mix(color,vec3(.86,.9,.83),cloud*.65);float glow=pow(max(0.,dot(d,normalize(vec3(-.35,.75,-.55)))),18.);color+=vec3(.16,.12,.055)*glow;gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`}));
  const sky=new T.Mesh(skyGeo,skyMat);sky.name='rainforest sky dome';sky.userData.noShadow=true;sky.position.z=-10;sky.renderOrder=-1000;root.add(sky);
  const normalData=new Uint8Array(128*128*4);for(let y=0;y<128;y++)for(let x=0;x<128;x++){const a=x/128*Math.PI*2,b=y/128*Math.PI*2,n=new T.Vector3(Math.sin(a*4+b)*.23,Math.cos(b*5+a*2)*.20,1).normalize(),i=(y*128+x)*4;normalData.set([(n.x*.5+.5)*255,(n.y*.5+.5)*255,(n.z*.5+.5)*255,255],i);}
  const normals=new T.DataTexture(normalData,128,128,T.RGBAFormat);normals.wrapS=normals.wrapT=T.RepeatWrapping;normals.repeat.set(5,24);normals.needsUpdate=true;normals.magFilter=T.LinearFilter;normals.minFilter=T.LinearFilter;textures.add(normals);
  function strip(kind,side=1){const p=[],uv=[],colors=[],ix=[],steps=mobile?100:180,rows=kind==='water'?8:4;
    for(let i=0;i<=steps;i++){const z=10-i/steps*45,x=riverCenter(z),w=riverWidth(z);for(let j=0;j<=rows;j++){const t=j/rows,offset=kind==='water'?(t*2-1)*w:side*(w+t*.75),y=kind==='water'?-.73:T.MathUtils.lerp(-.77,terrainHeight(x+offset,z)+.02,smooth(0,1,t))+Math.sin(t*Math.PI)*.06;p.push(x+offset,y,z);uv.push(kind==='water'?t:(x+offset)/110+.5,kind==='water'?i/steps:z/110+.5);const shade=.76+.17*Math.sin(z*2.1+t*6);colors.push(shade,shade,shade);if(i<steps&&j<rows){const n=i*(rows+1)+j;ix.push(n,n+1,n+rows+1,n+1,n+rows+2,n+rows+1);}}}
    const g=G(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ix);g.computeVertexNormals();return g;
  }
  const waterMat=M(new T.MeshPhysicalMaterial({color:'#5a6040',normalMap:normals,normalScale:new T.Vector2(.30,.30),roughness:.19,metalness:.02,clearcoat:.75,clearcoatRoughness:.22,envMapIntensity:.9,side:T.DoubleSide}));
  waterMat.onBeforeCompile=shader=>{shader.uniforms.uRiverTime=flow;shader.vertexShader='uniform float uRiverTime;varying vec2 vFlowUv;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFlowUv=uv;transformed.y+=(sin(position.z*1.7-uRiverTime*1.8)*.009+cos(position.z*2.6-uRiverTime*2.3)*.004)*sin(uv.x*3.14159);');shader.fragmentShader='uniform float uRiverTime;varying vec2 vFlowUv;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat streak=pow(.5+.5*sin(vFlowUv.y*190.-uRiverTime*3.+sin(vFlowUv.x*45.)*.7),10.);diffuseColor.rgb+=vec3(.022,.030,.019)*streak;');};waterMat.customProgramCacheKey=()=> 'flowing-rainforest-water-v2';
  const water=new T.Mesh(strip('water'),waterMat);water.name='winding rainforest river';water.receiveShadow=true;root.add(water);
  const bankMat=M(new T.MeshStandardMaterial({color:'#6e7050',roughness:.94,vertexColors:true,side:T.DoubleSide}));for(const side of [-1,1]){const bank=new T.Mesh(strip('bank',side),bankMat);bank.name='natural river bank';bank.receiveShadow=true;root.add(bank);}
  let seed=8723;const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296),rocks=new T.InstancedMesh(G(new T.SphereGeometry(1,10,7)),M(new T.MeshStandardMaterial({color:'#6e7760',roughness:.95})),mobile?42:84),dummy=new T.Object3D();
  for(let i=0;i<rocks.count;i++){const z=4-rnd()*34,side=i%2?1:-1;dummy.position.set(riverCenter(z)+side*(riverWidth(z)+.08+rnd()*.5),-.61,z);dummy.rotation.set(rnd(),rnd()*6.28,rnd());dummy.scale.set(.08+rnd()*.14,.025+rnd()*.05,.05+rnd()*.13);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);rocks.setColorAt(i,new T.Color().setHSL(.17+rnd()*.07,.12,.35+rnd()*.2));}rocks.name='riverbank stones';rocks.instanceMatrix.needsUpdate=true;rocks.instanceColor.needsUpdate=true;rocks.castShadow=true;rocks.receiveShadow=true;rocks.computeBoundingSphere();root.add(rocks);
  // Leaf litter uses small folded surfaces and varied earth tones, rather than a flat floor.
  const litterGeo=G(new T.PlaneGeometry(1,1,2,2)),lp=litterGeo.attributes.position;
  for(let i=0;i<lp.count;i++)lp.setZ(i,Math.abs(lp.getX(i))*.16);litterGeo.computeVertexNormals();
  const litter=new T.InstancedMesh(litterGeo,M(new T.MeshStandardMaterial({color:'#ffffff',roughness:1,side:T.DoubleSide})),mobile?850:1500);
  for(let i=0;i<litter.count;i++){let x=(rnd()-.5)*27,z=6-rnd()*34;if(Math.abs(x-riverCenter(z))<riverWidth(z)+.1)x=riverCenter(z)+(x<riverCenter(z)?-1:1)*(riverWidth(z)+.4+rnd());dummy.position.set(x,terrainHeight(x,z)+.018,z);dummy.rotation.set(-Math.PI/2+(rnd()-.5)*.22,0,rnd()*6.28);dummy.scale.set(.07+rnd()*.14,.12+rnd()*.2,1);dummy.updateMatrix();litter.setMatrixAt(i,dummy.matrix);litter.setColorAt(i,new T.Color().setHSL(.065+rnd()*.07,.23+rnd()*.2,.15+rnd()*.12));}
  litter.name='layered forest leaf litter';litter.instanceMatrix.needsUpdate=true;litter.instanceColor.needsUpdate=true;litter.computeBoundingSphere();litter.receiveShadow=true;root.add(litter);
  const logMat=M(new T.MeshStandardMaterial({color:'#554a32',roughness:.98}));
  for(const [x,z,a]of [[-7,-5,.9],[9,-14,-.6],[-4,-18,1.2]]){const log=new T.Mesh(G(new T.CylinderGeometry(.12,.22,3.8,16,10)),logMat);log.name='fallen riverbank timber';log.position.set(x,terrainHeight(x,z)+.18,z);log.rotation.set(Math.PI/2,0,a);log.castShadow=true;log.receiveShadow=true;root.add(log);}
  function cutGround(ground){ground.material.onBeforeCompile=shader=>{shader.vertexShader='varying vec3 vRiverGround;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRiverGround=(modelMatrix*vec4(transformed,1.)).xyz;');shader.fragmentShader='varying vec3 vRiverGround;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      float riverX=4.8-2.2*sin((vRiverGround.z+1.)*.16);float riverW=1.04+.20*sin(vRiverGround.z*.11+.4);if(vRiverGround.z<10.&&vRiverGround.z>-35.&&abs(vRiverGround.x-riverX)<riverW+.18)discard;`);};ground.material.customProgramCacheKey=()=> 'carved-rainforest-river-v1';ground.material.needsUpdate=true;}
  return{root,cutGround,matchGround(material){for(const key of ['map','normalMap','roughnessMap'])if(material[key])bankMat[key]=material[key];bankMat.color.copy(material.color);bankMat.needsUpdate=true;},update(t,still=false){flow.value=still?0:t;normals.offset.set(still?0:t*.009,still?0:-t*.018);},dispose(){for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();}};
}
