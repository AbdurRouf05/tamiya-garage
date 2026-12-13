const { THREE, MODEL_GEO:G } = window.__g;
const rc = new THREE.Raycaster(), out = [];
function raster(geo, ax, a1, a2, step) { // view along ax; rows a2 (desc), cols a1
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({side:THREE.DoubleSide})); m.updateMatrixWorld();
  const b = geo.boundingBox; const L = [];
  for (let v = b.max[a2] - step/2; v > b.min[a2]; v -= step) { let s = v.toFixed(2).padStart(7) + ' ';
    for (let u = b.min[a1] + step/2; u < b.max[a1]; u += step) { const o = new THREE.Vector3(), d = new THREE.Vector3(); o[a1] = u; o[a2] = v; o[ax] = 50; d[ax] = -1; rc.set(o, d); const h = rc.intersectObject(m); s += h.length ? (h.length > 2 ? '%' : '#') : '.'; }
    L.push(s); }
  return `${a1} ${b.min[a1].toFixed(2)}..${b.max[a1].toFixed(2)} step ${step}\n` + L.join('\n');
}
out.push('SPOILER top (view y), rows z cols x', raster(G.slidingSpoiler.sliding_spoiler, 'y', 'x', 'z', 0.12));
out.push('SPOILER side (view z), rows y cols x', raster(G.slidingSpoiler.sliding_spoiler, 'z', 'x', 'y', 0.12));
out.push('SPOILER front (view x), rows y cols z', raster(G.slidingSpoiler.sliding_spoiler, 'x', 'z', 'y', 0.06));
for (const n of ['Terminal1','Terminal_B1','Terminal_C1','Switch1']) { out.push(n + ' view y rows z cols x', raster(G.terminals[n], 'y', 'x', 'z', 0.07)); out.push(n + ' view x rows z cols y', raster(G.terminals[n], 'x', 'y', 'z', 0.04)); }
return out.join('\n');
