const { THREE, MODEL_GEO } = window.__g;
const m = new THREE.Mesh(MODEL_GEO.super1.sasis, new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
m.updateMatrixWorld();
const rc = new THREE.Raycaster(), out = [];
for (const x of [-4.5, -3, -1, 0.5, 2, 3.5, 4.5, 5.4, 6.5, 7.5]) for (const z of [0, 0.3, 0.7, 1.2]) {
  rc.set(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0));
  out.push(`x${x} z${z}: ` + rc.intersectObject(m).map(h => h.point.y.toFixed(2)).join(' '));
}
return out.join('\n');
