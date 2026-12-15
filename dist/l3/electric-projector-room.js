import * as T from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { mountClassroom } from './standing-room.js?v=136';

export function buildRoom(renderer,scene){
 const roomScene=new T.Scene();
 roomScene.background=new T.Color('#ddeeff');
 const base=new T.Group();base.position.y=-4.25;
 const room=mountClassroom(T,roomScene,base,false,false,{
  theme:'electric',frontBench:false,sideX:11.6,scale:4.7,table:{width:22.7,depth:12.6,pad:false,z:-.24}
 });
 const desk=room.room.getObjectByName('Worktop');
 desk.material.color.setHex(0xc2d6e1);
 const env=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
 const lighting=pmrem.fromScene(env,.035),map=lighting.texture;
 env.dispose();pmrem.dispose();
 for (const group of [roomScene,scene]){
  group.environment=map;group.environmentIntensity=group===scene?.76:.52;
  const key=new T.DirectionalLight(0xfffbf1,1.90);key.position.set(-19,35,9);group.add(key);
  const fill=new T.DirectionalLight(0xb9e1ff,.58);fill.position.set(12,6,-16);group.add(fill);
  group.add(new T.HemisphereLight(0xe2f6ff,0xb5c7dd,.69));
 }
 const tex=new T.WebGLRenderTarget(1,1,{samples:4,minFilter:T.LinearMipMapLinearFilter,generateMipmaps:true});
 tex.depthTexture=new T.DepthTexture(1,1);
 const quadScene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,.01,2);ortho.position.z=1;
 const mat=new T.ShaderMaterial({uniforms:{img:{value:tex.texture},depth:{value:tex.depthTexture},distanceF:{value:44},factor:{value:1},nearFar:{value:new T.Vector2(.18,490)}},
 vertexShader:`varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 st;
 uniform sampler2D img,depth;
 uniform float distanceF,factor;
 uniform vec2 nearFar;
 void main(){
  float d=texture2D(depth,st).r,n=nearFar.x,f=nearFar.y;
  float z=n*f/(f+(n-f)*d);
  float b=smoothstep(5.,39.,z-distanceF);
  float blur=max(0.,log2(max(.7,factor*(.36+.51*b))));
  vec3 light=textureLod(img,st,blur).rgb;
  light=mix(light,vec3(.76,.87,.99),b*.018);
  vec2 v=st-.5;
  light=mix(vec3(dot(light,vec3(.2126,.7152,.0722))),light,1.13);
  light*=(1.18-.48*dot(v,v))*(1.-.18*v.x);
  gl_FragColor=vec4(light,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 quadScene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
 let saved=new T.Matrix4(),size=new T.Vector2();
 const res=new T.Vector2();
 const localCam=new T.PerspectiveCamera();
 function render(camera,focus){
   camera.updateMatrixWorld();
   renderer.getDrawingBufferSize(res);
   if(!saved.equals(camera.matrixWorld)||!size.equals(res)){
    const scalar=Math.min(1,2880/res.x,1920/res.y);
    tex.setSize(Math.round(res.x*scalar),Math.round(res.y*scalar));
    mat.uniforms.factor.value=tex.height/1080;
    mat.uniforms.distanceF.value=camera.position.distanceTo(focus);
    mat.uniforms.nearFar.value.set(camera.near,camera.far);
    localCam.position.copy(camera.position);
    room.beforeRender(localCam);
    renderer.setRenderTarget(tex);renderer.clear();renderer.render(roomScene,camera);
    renderer.setRenderTarget(null);size.copy(res);saved.copy(camera.matrixWorld);
   }
   renderer.clear();renderer.render(quadScene,ortho);renderer.clearDepth();
 }
 render.dispose=()=>{
   tex.dispose();mat.dispose();quadScene.children[0].geometry.dispose();
   lighting.dispose();
 };
 render.roomScene=roomScene;
 return render;
}
