import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.mjs';
import {disposeModel} from './biodiversity-jaguar.js?v=30';

export function fitFrog(model){
  const turn=new T.Group();turn.add(model);turn.rotation.y=-Math.PI/2+.2;turn.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(turn),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),span=Math.max(size.x,size.z);
  if(!Number.isFinite(span)||span<=0)throw new Error('Empty frog model');
  const root=new T.Group(),scale=.92/span,motion={value:0};root.name='Owner supplied Amazon milk frog';root.add(turn);root.scale.setScalar(scale);root.position.set(-center.x*scale,-.09-box.min.y*scale,-center.z*scale);
  root.userData.source='青蛙3d模型.glb';root.userData.motion=motion;
  model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material]){
    m.metalness=0;m.roughness=.72;m.envMapIntensity=.45;if(m.map)m.map.anisotropy=4;
    m.onBeforeCompile=shader=>{shader.uniforms.uFrogTime=motion;shader.vertexShader='uniform float uFrogTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat torso=smoothstep(.14,.28,position.y)*(1.-smoothstep(.18,.36,position.x));transformed.y+=sin(uFrogTime*1.9)*.0013*torso;');};
    m.customProgramCacheKey=()=> 'milk-frog-breathing-v1';m.needsUpdate=true;
  }});
  return root;
}

export async function loadFrog(world,renderer,closed=()=>false){
  const asset=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('./models/frog/frog.glb',import.meta.url).href);
  if(closed()){disposeModel(asset.scene);return false;}
  try{world.setFrogModel(fitFrog(asset.scene));renderer.shadowMap.needsUpdate=true;return true;}catch(error){disposeModel(asset.scene);throw error;}
}
