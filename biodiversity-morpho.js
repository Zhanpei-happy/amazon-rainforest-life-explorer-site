import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.mjs';
import {disposeModel} from './biodiversity-jaguar.js?v=30';

export function fitMorpho(scene){
  scene.updateMatrixWorld(true);const body=new T.Group(),turn=new T.Matrix4().makeRotationY(-Math.PI/2);
  scene.traverse(o=>{if(!o.isMesh)return;const previous=o.geometry,geometry=previous.clone(),p=previous.attributes.position,data=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){data[i*3]=p.getX(i);data[i*3+1]=p.getY(i);data[i*3+2]=p.getZ(i);}geometry.setAttribute('position',new T.Float32BufferAttribute(data,3));geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(turn,o.matrixWorld));const mesh=new T.Mesh(geometry,o.material);mesh.castShadow=true;mesh.receiveShadow=true;body.add(mesh);previous.dispose();});
  const box=new T.Box3().setFromObject(body),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());if(!Number.isFinite(size.x)||size.x<=0)throw new Error('Empty morpho model');
  const root=new T.Group(),scale=1.5/size.x;root.name='Owner supplied blue morpho';root.add(body);root.scale.setScalar(scale);root.position.copy(center).multiplyScalar(-scale);root.userData.source='蓝色蝴蝶3d模型.glb';return root;
}

export function animateMorpho(root,phase){
  const time={value:0},still={value:0},offset={value:phase};root.userData.morphoTime=time;root.userData.morphoStill=still;
  root.traverse(o=>{if(!o.isMesh)return;const originals=Array.isArray(o.material)?o.material:[o.material],clones=originals.map(material=>{
    const m=material.clone();m.side=T.DoubleSide;m.metalness=.05;m.roughness=.48;m.envMapIntensity=.55;if(m.map)m.map.anisotropy=4;
    m.onBeforeCompile=shader=>{shader.uniforms.uMorphoTime=time;shader.uniforms.uMorphoStill=still;shader.uniforms.uMorphoPhase=offset;
      shader.vertexShader=`uniform float uMorphoTime;uniform float uMorphoStill;uniform float uMorphoPhase;
      float wingMask(vec3 p){float span=abs(p.x);return smoothstep(.020,.075,span)*max(smoothstep(.10,.16,span),1.-smoothstep(.40,.49,p.y));}
      mat3 wingTurn(vec3 p){float flap=mix(.25+sin(uMorphoTime*6.+uMorphoPhase)*.9,0.,uMorphoStill);float a=-sign(p.x)*flap;return mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));}
      `+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=mix(objectNormal,wingTurn(position)*objectNormal,wingMask(position));').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=mix(transformed,wingTurn(position)*transformed,wingMask(position));');
    };m.customProgramCacheKey=()=> 'morpho-wing-hinges-v1';return m;
  });o.material=Array.isArray(o.material)?clones:clones[0];});
  return root;
}

export async function loadMorpho(world,renderer,closed=()=>false){
  const asset=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('./models/morpho/morpho.glb',import.meta.url).href);
  if(closed()){disposeModel(asset.scene);return false;}
  const prototype=fitMorpho(asset.scene);try{world.setMorphoModel(prototype,animateMorpho);renderer.shadowMap.needsUpdate=true;return true;}catch(error){disposeModel(prototype);throw error;}
}
