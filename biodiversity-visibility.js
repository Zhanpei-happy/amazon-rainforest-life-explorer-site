// Clear only foliage that projects over the selected animal and lies in front of it.
export function createAnimalReveal(T,root,renderer){
  const uniforms={uAnimalReveal:{value:0},uAnimalWindow:{value:new T.Vector4(.5,.5,.1,.2)},uAnimalDepth:{value:0},uAnimalViewport:{value:new T.Vector2(1,1)}};
  const installed=new Set(),size=new T.Vector2(),point=new T.Vector3(),viewPoint=new T.Vector3();
  function refresh(){root.traverse(object=>{
    if(!object.isMesh)return;
    const foliage=object.userData.baseFoliage||object.userData.flatFronds||/leaf|leaves|fern|understory|frond/i.test(object.name);
    if(!foliage)return;
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
      if(installed.has(material))continue;installed.add(material);
      const compile=material.onBeforeCompile,key=material.customProgramCacheKey.bind(material);
      material.onBeforeCompile=function(shader,render){
        compile.call(this,shader,render);Object.assign(shader.uniforms,uniforms);
        shader.vertexShader='varying float vAnimalFoliageDepth;\n'+shader.vertexShader;
        shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvAnimalFoliageDepth=-mvPosition.z;');
        shader.fragmentShader='varying float vAnimalFoliageDepth;uniform float uAnimalReveal,uAnimalDepth;uniform vec4 uAnimalWindow;uniform vec2 uAnimalViewport;\n'+shader.fragmentShader;
        shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
          if(uAnimalReveal>0.001&&vAnimalFoliageDepth<uAnimalDepth){
            vec2 subject=(gl_FragCoord.xy/uAnimalViewport-uAnimalWindow.xy)/max(uAnimalWindow.zw,vec2(.001));
            float mask=1.-smoothstep(.82,1.08,max(abs(subject.x),abs(subject.y)));
            float dither=mod(gl_FragCoord.x+gl_FragCoord.y*3.,4.)*.25;
            if(mask*uAnimalReveal>dither+.001)discard;
          }
          #include <alphatest_fragment>
        `);
      };
      material.customProgramCacheKey=()=>key()+'-animal-clearance-v54';material.needsUpdate=true;
    }
  });}
  function update(camera,bounds,active,dt){
    uniforms.uAnimalReveal.value+=(Number(active)-uniforms.uAnimalReveal.value)*(1-Math.exp(-dt*14));
    if(!active||!bounds||bounds.isEmpty())return;
    renderer.getDrawingBufferSize(size);uniforms.uAnimalViewport.value.copy(size);camera.updateMatrixWorld();
    let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity,depth=0;
    for(const x of[bounds.min.x,bounds.max.x])for(const y of[bounds.min.y,bounds.max.y])for(const z of[bounds.min.z,bounds.max.z]){
      point.set(x,y,z);viewPoint.copy(point).applyMatrix4(camera.matrixWorldInverse);depth=Math.max(depth,-viewPoint.z);point.project(camera);
      left=Math.min(left,point.x*.5+.5);right=Math.max(right,point.x*.5+.5);bottom=Math.min(bottom,point.y*.5+.5);top=Math.max(top,point.y*.5+.5);
    }
    uniforms.uAnimalWindow.value.set((left+right)*.5,(bottom+top)*.5,(right-left)*.58+.025,(top-bottom)*.56+.025);
    uniforms.uAnimalDepth.value=depth+.15;
  }
  refresh();return{refresh,update};
}
