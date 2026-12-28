// The close tree is deliberately a clean trunk; the former buttress-root mesh
// made the riverbank read like a land-plant cross-section instead of a flooded
// Amazon forest. Roots are explored in the dedicated habitat chapter instead.
export function buildRiverRootTree(T,material){
  const group=new T.Group();group.name='flooded forest clean trunk';
  const geometry=new T.CylinderGeometry(.58,.98,9.2,28,14);
  const position=geometry.attributes.position;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i),a=Math.atan2(z,x);
    const wobble=1+.028*Math.sin(a*7+y*1.7)+.016*Math.sin(a*13-y*3.1);
    position.setXYZ(i,x*wobble+Math.sin(y*2.4)*.025,y,z*wobble);
  }
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,material);mesh.name='clean rounded trunk without roots';mesh.position.y=3.4;mesh.castShadow=true;mesh.receiveShadow=true;
  group.add(mesh);group.userData.rootCount=0;
  return group;
}
