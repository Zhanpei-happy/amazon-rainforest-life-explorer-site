import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.mjs';

export function fitJaguar(model){
  model.updateMatrixWorld(true);const motion={value:0};
  model.traverse(o=>{if(!o.isMesh)return;const previous=o.geometry,geometry=previous.clone(),p=previous.attributes.position,positions=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){positions[i*3]=p.getX(i);positions[i*3+1]=p.getY(i);positions[i*3+2]=p.getZ(i);}geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.applyMatrix4(o.matrixWorld);o.geometry=geometry;previous.dispose();o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.setScalar(1);o.updateMatrix();
    for(const m of Array.isArray(o.material)?o.material:[o.material]){m.onBeforeCompile=shader=>{shader.uniforms.uJaguarMotion=motion;const helpers=`uniform float uJaguarMotion;float jaguarHead(vec3 p){return smoothstep(.16,.32,p.x)*smoothstep(-.08,.04,p.y);}mat3 jaguarTurn(){float a=sin(uJaguarMotion*.55)*.045+sin(uJaguarMotion*.23)*.018;return mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));}\n`;shader.vertexShader=helpers+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=mix(objectNormal,jaguarTurn()*objectNormal,jaguarHead(position));').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat torso=smoothstep(-.34,-.13,position.x)*(1.-smoothstep(.12,.29,position.x))*smoothstep(-.16,.04,position.y);transformed.y+=sin(uJaguarMotion*1.65)*.0035*torso;transformed.z+=sign(position.z)*sin(uJaguarMotion*1.65)*.0025*torso;vec3 pivot=vec3(.27,.10,0.);transformed=mix(transformed,jaguarTurn()*(transformed-pivot)+pivot,jaguarHead(position));');};m.customProgramCacheKey=()=> 'living-jaguar-v1';m.needsUpdate=true;}
  });
  model.updateMatrixWorld(true);const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  const length=Math.max(size.x,size.z);if(!Number.isFinite(length)||length<=0)throw new Error('Empty jaguar model');
  const scale=3.45/length,fitted=new T.Group();fitted.name='User supplied Tripo jaguar';fitted.add(model);fitted.scale.setScalar(scale);fitted.position.set(-center.x*scale,-.07-box.min.y*scale,-center.z*scale);
  fitted.userData.source='tripo_convert_782be9d2-cdac-4d23-b660-f60021cebc26.glb';
  fitted.userData.motion=motion;
  model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material]){m.roughness=Math.max(.72,m.roughness??.9);m.metalness=0;if(m.map)m.map.anisotropy=4;}});
  return fitted;
}
export function disposeModel(model){
  const geometries=new Set(),materials=new Set(),textures=new Set();model.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){materials.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t);}});
  for(const t of textures){t.dispose();t.source?.data?.close?.();}for(const m of materials)m.dispose();for(const g of geometries)g.dispose();
}
export async function loadJaguar(world,renderer,closed=()=>false){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),asset=await loader.loadAsync(new URL('./models/jaguar/jaguar.glb',import.meta.url).href);
  if(closed()){disposeModel(asset.scene);return false;}
  try{world.setJaguarModel(fitJaguar(asset.scene));renderer.shadowMap.needsUpdate=true;return true;}catch(error){disposeModel(asset.scene);throw error;}
}
