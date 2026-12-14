// Only the fitted front view has a known, unobstructed line of sight to
// the vibrating column and screen. Orbiting, inspecting or adjusting the
// physical setup restores the ordinary perspective/depth pass.
export function standingBackdrop(T, column, screen, apparatus){
  let image,quad,dirty=true,revision=0;
  const dynamic=1;
  const include=o=>o.layers.enable(dynamic);
  function create(scene){
    column.traverse(include);
    screen.layers.enable(dynamic);
    scene.traverse(o=>{if(o.isLight)o.layers.enable(dynamic);});
    quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:{backgroundFrame:{value:null}},
      vertexShader:'void main(){gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader:'uniform sampler2D backgroundFrame;void main(){gl_FragColor=texelFetch(backgroundFrame,ivec2(gl_FragCoord.xy),0);}',
      depthWrite:false,depthTest:false,toneMapped:false
    }));
    quad.layers.set(dynamic);
    quad.renderOrder=-100;
    quad.frustumCulled=false;
    scene.add(quad);
  }
  return {
    invalidate(){dirty=true;},
    draw(renderer,scene,camera,fitted,drag,version){
      const {width,height}=renderer.domElement;
      const probe=drag==='sw-probe'||drag==='sw-ruler'||drag==='sw-plot';
      // The 3D classroom is more expensive than the live column at every
      // resolution. Reuse its lit surfaces for both media while stationary.
      if(!fitted||!apparatus.getMotion().running||(drag&&!probe)){
        dirty=true;
        renderer.render(scene,camera);
        return;
      }
      if(!quad)create(scene);
      if(!image||image.image.width!==width||image.image.height!==height){
        image?.dispose();
        image=new T.FramebufferTexture(width,height);
        quad.material.uniforms.backgroundFrame.value=image;
        dirty=true;
      }
      if(dirty||revision!==version||renderer.shadowMap.needsUpdate){
        // Use the display-encoded, multisample-resolved studio at native
        // resolution. No pixels cross the CPU/GPU boundary.
        const visible=screen.visible;
        column.visible=screen.visible=false;
        try{
          renderer.render(scene,camera);
          renderer.copyFramebufferToTexture(image);
        }finally{
          column.visible=true;screen.visible=visible;
        }
        revision=version;dirty=false;
      }
      const mask=camera.layers.mask;
      camera.layers.set(dynamic);
      try{renderer.render(scene,camera);}
      finally{camera.layers.mask=mask;}
    },
    dispose(){
      image?.dispose();
      if(quad){quad.removeFromParent();quad.material.dispose();quad.geometry.dispose();}
    }
  };
}
