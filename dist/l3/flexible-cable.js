// A cable keeps the same vertex, normal and index buffers throughout a drag.
// Sample a moving orthonormal frame along the spline without allocating tubes.
export function cableShape(T, segments=56, sides=8, radius=.048) {
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array((segments+1)*sides*3),3);
  const normals = new T.BufferAttribute(new Float32Array(positions.array.length),3);
  positions.setUsage(T.DynamicDrawUsage);
  normals.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',positions);
  geometry.setAttribute('normal',normals);
  const indices = [];
  const circle = Array.from({length:sides}, (_,i) => [Math.cos(2*Math.PI*i/sides),Math.sin(2*Math.PI*i/sides)]);
  for (let i=0; i<segments; i++) {
    for (let j=0; j<sides; j++) {
      const a=i*sides+j, b=i*sides+(j+1)%sides;
      indices.push(a,b,a+sides,b,b+sides,a+sides);
    }
  }
  geometry.setIndex(indices);
  const vec = () => new T.Vector3();
  const path = new T.CatmullRomCurve3();
  const samples = Array.from({length:segments+1},vec);
  const forward=vec(), u=vec(), v=vec(), radial=vec(), vertex=vec();
  function update(points) {
    path.points = points;
    for (let i=0;i<=segments;i++) path.getPoint(i/segments,samples[i]);
    u.set(1,0,0);
    for (let i=0;i<=segments;i++) {
      forward.subVectors(samples[Math.min(segments,i+1)],samples[Math.max(0,i-1)]).normalize();
      v.crossVectors(forward,u);
      if (v.lengthSq()<1e-8) v.crossVectors(forward,u.set(0,0,1));
      v.normalize();
      u.crossVectors(v,forward).normalize();
      for (let j=0;j<sides;j++) {
        const index = i*sides+j;
        radial.copy(u).multiplyScalar(circle[j][0]).addScaledVector(v,circle[j][1]);
        vertex.copy(samples[i]).addScaledVector(radial,radius);
        positions.setXYZ(index,vertex.x,vertex.y,vertex.z);
        normals.setXYZ(index,radial.x,radial.y,radial.z);
      }
    }
    positions.needsUpdate=normals.needsUpdate=true;
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
  }
  return {geometry,update};
}
