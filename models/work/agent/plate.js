const { THREE, MODEL_GEO:G } = window.__g;
const rc = new THREE.Raycaster(), out = [];
for (const [k, n] of [['plateFrpFront','plate_front'], ['plateFrpRear','plate_rear']]) {
  const m = new THREE.Mesh(G[k][n], new THREE.MeshBasicMaterial({side:THREE.DoubleSide})); m.updateMatrixWorld();
  const b = G[k][n].boundingBox; out.push(k);
  for (let y = b.max.y - 0.025; y > b.min.y; y -= 0.05) {
    let s = y.toFixed(2).padStart(6) + ' ';
    for (let x = -7.1; x <= 7.1; x += 0.1) { rc.set(new THREE.Vector3(x, y, 1), new THREE.Vector3(0, 0, -1)); s += rc.intersectObject(m).length ? '#' : '.'; }
    out.push(s);
  }
}
return out.join('\n');
