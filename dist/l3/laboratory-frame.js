// Reuse the resolved framebuffer only for an unobstructed, fixed view.
// An orbit, a camera adjustment or a change of equipment forces a fresh pass.
export function motionLayer(T){
  let image,quad,dirty=true,revision=0;
  const dynamic=1;
  let foreground=[];
  const include=o=>o.layers.enable(dynamic),exclude=o=>o.layers.disable(dynamic);
  function create(scene){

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
    draw(renderer,scene,camera,objects,version=0){
      const {width,height}=renderer.domElement;
      if(!objects){
        dirty=true;
        renderer.render(scene,camera);
        return;
      }
      if(objects!==foreground){
        for(const object of foreground)object.traverse(exclude);
        foreground=objects;
        for(const object of foreground)object.traverse(include);
        dirty=true;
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
        const visible=foreground.map(object=>object.visible);
        for(const object of foreground)object.visible=false;
        try{
          renderer.render(scene,camera);
          renderer.copyFramebufferToTexture(image);
        }finally{
          foreground.forEach((object,i)=>{object.visible=visible[i];});
        }
        revision=version;dirty=false;
      }
      const mask=camera.layers.mask;
      camera.layers.set(dynamic);
      try{renderer.render(scene,camera);}
      finally{camera.layers.mask=mask;}
    },
    dispose(){
      for(const object of foreground)object.traverse(exclude);
      image?.dispose();
      if(quad){quad.removeFromParent();quad.material.dispose();quad.geometry.dispose();}
    }
  };
}
