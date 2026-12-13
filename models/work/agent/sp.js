const G = window.__g.MODEL_GEO, p = G.slidingSpoiler.sliding_spoiler.attributes.position; const o = {};
let xs=[], zs=[];
for (let i=0;i<p.count;i++){ const y=p.getY(i); if (y>0.5&&y<0.9){ xs.push(p.getX(i)); zs.push(p.getZ(i)); } }
o.posts_x = [Math.min(...xs.filter(v=>v>0)), Math.max(...xs.filter(v=>v>0)), Math.min(...xs.filter(v=>v<0)), Math.max(...xs.filter(v=>v<0))];
o.posts_z = [Math.min(...zs), Math.max(...zs)];
// body magnum: max y per x bin (car coords: body offset/rot) -> use car meshes
const {car, THREE} = window.__g; car.updateMatrixWorld(true);
const inv = new THREE.Matrix4().copy(car.matrixWorld).invert(), v = new THREE.Vector3(), m = new THREE.Matrix4();
const prof = {};
for (const pt of window.__g.parts) if (pt.slot==='body') pt.meshes.forEach(ms => { m.multiplyMatrices(inv, ms.matrixWorld); const a=ms.geometry.attributes.position;
  for (let i=0;i<a.count;i++){ v.fromBufferAttribute(a,i).applyMatrix4(m); if (v.x<-6.5 && Math.abs(v.z)<3.2){ const k=(Math.floor(v.x*4)/4).toFixed(2); prof[k]=[Math.min(prof[k]?.[0]??99,v.y),Math.max(prof[k]?.[1]??-99,v.y)].map(q=>+q.toFixed(2)); } } });
o.bodyRear = Object.fromEntries(Object.entries(prof).sort((a,b)=>a[0]-b[0]));
return o;
