// Dipakai dari konsol (http://localhost:8765/?debug): const m = await import('/tools/integrate/dump_scene.mjs'); await m.dump('nama')
// Mengirim semua mesh mobil (posisi terpasang, koordinat lokal mobil) ke dev_server.py -> models/work/dump_nama.bin
export async function dump(name = 'scene') {
  const { THREE, car, parts } = window.__g;
  for (const p of parts) { p.ex = p.exT = 0; p.local = 0; p.g.position.copy(p.base); }
  car.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(car.matrixWorld).invert();
  const chunks = [], enc = new TextEncoder(), m = new THREE.Matrix4(), v = new THREE.Vector3();
  let count = 0;
  for (const p of parts) p.meshes.forEach((o, i) => {
    const geo = o.geometry, pos = geo.attributes.position;
    m.multiplyMatrices(inv, o.matrixWorld);
    const P = new Float32Array(pos.count * 3);
    for (let k = 0; k < pos.count; k++) { v.fromBufferAttribute(pos, k).applyMatrix4(m); P[k * 3] = v.x; P[k * 3 + 1] = v.y; P[k * 3 + 2] = v.z; }
    let I;
    if (geo.index) I = Uint32Array.from(geo.index.array);
    else { I = new Uint32Array(pos.count); for (let k = 0; k < pos.count; k++) I[k] = k; }
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    const label = enc.encode(`${p.name}|${i}|${p.slot}|${mat?.color ? mat.color.getHexString() : '000000'}|${o.geometry.name || ''}`);
    const head = new Uint32Array([label.length]);
    chunks.push(head, label, new Uint32Array([pos.count, I.length / 3]), P, I);
    count++;
  });
  const top = new Uint32Array([0x4457344d, 1, count]);
  // label perlu padding ke kelipatan 4 agar Float32 berikutnya rata
  const out = [top];
  for (let c = 0; c < chunks.length; c += 5) {
    const [head, label, nn, P, I] = chunks.slice(c, c + 5);
    const pad = (4 - label.length % 4) % 4;
    out.push(head, label, new Uint8Array(pad), nn, P, I);
  }
  const blob = new Blob(out);
  const r = await fetch(`/dump?name=${name}`, { method:'POST', body:blob });
  return `${count} mesh, ${blob.size} byte: ` + await r.text();
}
