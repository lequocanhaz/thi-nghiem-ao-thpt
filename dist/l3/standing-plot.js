import {makeDisplayHousing} from './laboratory-display.js?v=133';
import {drawGraph, graphScale} from './standing-draw.js?v=129';

// The chart and its hit target are the same surface. In screen-local coordinates
// the chart's top left is (-270, 117), with +Y pointing up the tilted display.
export function makeStandingPlot(T, parent, canvas, en) {
  const width = 540, height = width * 208 / 480;
  const {group,frame,part}=makeDisplayHousing(T,parent,height,.77);
  group.name = 'Standing wave display';
  group.position.set(825, 52, 10);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  // The grid is a static texture. Animate only the phase coefficients on the
  // GPU, using the same basis as standingFrame and the two travelling waves.
  const signal = new T.Vector4(), probe = new T.Vector3();
  const colour = new T.Color(), layers = {value:false};
  const pixels = new T.MeshBasicMaterial({map, toneMapped:false});
  pixels.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      signal:{value:signal}, probe:{value:probe}, ink:{value:colour}, layers
    });
    shader.fragmentShader = `
      uniform vec4 signal;
      uniform vec3 probe, ink;
      uniform bool layers;
      float stroke(float delta, float radius) {
        float aa = max(0.3, 0.5*fwidth(delta));
        return 1.0-smoothstep(radius-aa,radius+aa,abs(delta));
      }
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      // Undo the title strip and the margins of drawGraph.
      vec2 xy=vec2(vMapUv.x*480.-56., vMapUv.y*208.*208./184.-113.);
      float x=xy.x/396.;
      float halfWave=signal.x+x*signal.w;
      float a=3.14159265*halfWave;
      float y=signal.y*sin(a);
      float z=signal.z*cos(a);
      vec3 c=diffuseColor.rgb;
      if (signal.w>0. && x>=0. && x<=1.) {
        // Measure distance normal to the trace for legible steep slopes.
        float k=3.14159265*signal.w/396.;
        float dy=k*signal.y*cos(a);
        if(layers){
          float dz=-k*signal.z*sin(a);
          c=mix(c, vec3(.18,.07,.76), stroke((xy.y-.5*(y+z))/length(vec2(1.,.5*(dy+dz))),1.25));
          c=mix(c, vec3(.70,.03,.10), stroke((xy.y-.5*(y-z))/length(vec2(1.,.5*(dy-dz))),1.25));
        }
        c=mix(c,ink,stroke((xy.y-y)/length(vec2(1.,dy)),2.0));
      }
      float node=round(halfWave)-signal.x;
      if(signal.w>0. && node>=-0.000001 && node<=signal.w+0.000001){
        float dx=xy.x-node*396./signal.w;
        c=mix(c,ink,stroke(length(vec2(dx,xy.y)),4.0));
      }
      if(probe.z>0.) {
        vec2 d=xy-probe.xy;
        if(abs(xy.y)<81. && mod(xy.y,10.)<6.)
          c=mix(c,vec3(.88,.24,.003),stroke(d.x,1.0));
        c=mix(c,vec3(1.),stroke(length(d),8.6));
        c=mix(c,vec3(1.,.23,.006),stroke(length(d),6.6));
      }
      diffuseColor.rgb=c;
    `);
  };
  const screen = part(frame, new T.PlaneGeometry(width, height), pixels, 0, 0, 0);
  screen.name = 'Standing wave plot';
  let previous;
  return {group, screen, refresh(s,a,wide,components) {
    const layout = [s.running,s.part,s.length,s.medium,a.halfWaves,a.plotStart,a.plotSpan,a.peak,wide].join('/');
    if(layout!==previous){
      drawGraph(canvas,s,a,en,wide,true);
      previous=layout;
      map.needsUpdate=true;
      colour.setHex(s.medium==='spring'?0x007b76:0x0a51d0);
    }
    const scale=graphScale(a.peak,wide), active=s.running&&s.part;
    // Reduce the starting phase modulo a full wavelength before floating
    // point conversion. The probe and grid retain their absolute coordinates.
    signal.set((a.halfWaves*a.plotStart)%2,a.peak*a.cos*scale,2*a.incident(0)*scale,
      active?a.halfWaves*a.plotSpan:0);
    probe.set((a.fraction-a.plotStart)/a.plotSpan*396,scale*a.u(a.fraction),s.probe&&s.part?1:0);
    layers.value=active&&components;
  }};

}
