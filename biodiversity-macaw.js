import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.mjs';
import {disposeModel} from './biodiversity-jaguar.js?v=30';

export function fitMacaw(model){
  model.updateMatrixWorld(true);const box=new T.Box3().setFromObject(model),height=box.max.y-box.min.y;if(!Number.isFinite(height)||height<=0)throw new Error('Empty macaw model');
  const scale=2.5/height,root=new T.Group();root.name='Owner supplied scarlet macaw';root.add(model);root.scale.setScalar(scale);
  // Align the foot pads, rather than the long tail, with the existing perch.
  const foot=new T.Vector3(.022,.035,.05),perch=new T.Vector3(0,-.35,-.08);root.position.copy(perch).addScaledVector(foot,-scale);
  root.userData.source='tripo_convert_c57857ae-02bc-46f0-9efa-cc5db49cf447.glb';root.userData.perchAnchor=perch;
  model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material]){m.metalness=0;m.roughness=.7;m.envMapIntensity=.45;if(m.map)m.map.anisotropy=4;}});
  return root;
}
export async function loadMacaw(world,renderer,closed=()=>false){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),asset=await loader.loadAsync(new URL('./models/macaw/macaw.glb',import.meta.url).href);
  if(closed()){disposeModel(asset.scene);return false;}
  try{world.setMacawModel(fitMacaw(asset.scene));renderer.shadowMap.needsUpdate=true;return true;}catch(error){disposeModel(asset.scene);throw error;}
}
