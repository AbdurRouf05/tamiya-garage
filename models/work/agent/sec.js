const { THREE, MODEL_GEO:G } = window.__g;
const rc = new THREE.Raycaster(), out = [];
const mk = g => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({side:THREE.DoubleSide})); m.updateMatrixWorld(); return m; };
const S = [mk(G.super1.sasis), mk(G.super1.gear_cover), mk(G.super1.motor_bracket), mk(G.super1.rear_bumper)];
for (const z of [0, 0.25, -0.25, 0.5]) {
  out.push('z=' + z);
  for (let x = -6.4; x <= 6.45; x += 0.2) {
    rc.set(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0));
    out.push(x.toFixed(1).padStart(5) + ': ' + rc.intersectObjects(S).map(h => h.point.y.toFixed(2)).join(' '));
  }
}
return out.join('\n');
