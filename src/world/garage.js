// Meja bengkel: meja kayu, cutting mat, dan alat-alat
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { scene } from '../core/scene.js';
import { canvasTex } from '../core/textures.js';
import { mat, metal, mesh, rbox, screw, lathe } from '../core/geometry.js';

// Meja kayu
const woodTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#6b4a2e'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = `rgba(${40 + Math.random() * 40},${25 + Math.random() * 20},10,${0.15 + Math.random() * 0.25})`;
    g.lineWidth = 1 + Math.random() * 3;
    const y = Math.random() * h;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 4);
    g.stroke();
  }
  for (let y = 0; y < h; y += 128) { g.fillStyle = '#3a2717'; g.fillRect(0, y, w, 3); }
}, [6, 6]);
export const table = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map:woodTex, roughness:0.75 }));
table.rotation.x = -Math.PI / 2;
table.receiveShadow = true;
scene.add(table);

// Cutting mat
const matTex = canvasTex(2048, 1366, (g, w, h) => {
  g.fillStyle = '#2f5d55'; g.fillRect(0, 0, w, h);
  const s = w / 60;
  g.strokeStyle = 'rgba(220,255,240,.18)'; g.lineWidth = 1;
  for (let i = 0; i <= 60; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); }
  for (let i = 0; i <= 40; i++) { g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  g.strokeStyle = 'rgba(230,255,245,.45)'; g.lineWidth = 2.5;
  for (let i = 0; i <= 60; i += 5) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); }
  for (let i = 0; i <= 40; i += 5) { g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2;
  for (const a of [0.52, 0.79, 1.05]) { g.beginPath(); g.moveTo(w * 0.1, h); g.lineTo(w * 0.1 + Math.cos(a) * w, h - Math.sin(a) * w); g.stroke(); }
  g.fillStyle = 'rgba(235,255,245,.7)'; g.font = 'bold 20px Inter, sans-serif';
  for (let i = 5; i < 60; i += 5) { g.fillText(String(i), i * s + 4, 22); g.fillText(String(i), i * s + 4, h - 8); }
  for (let i = 5; i < 40; i += 5) g.fillText(String(i), 6, i * s - 4);
  g.font = 'bold italic 46px Inter, sans-serif'; g.fillStyle = 'rgba(235,255,245,.35)';
  g.fillText('SELF-HEALING CUTTING MAT · A2', w - 820, h - 40);
});
export const cutMat = new THREE.Mesh(new RoundedBoxGeometry(60, 0.3, 40, 2, 0.15), [
  null, null, new THREE.MeshStandardMaterial({ map:matTex, roughness:0.85 }), null, null, null,
].map(m => m || new THREE.MeshStandardMaterial({ color:0x24473f, roughness:0.85 })));
cutMat.position.y = 0.15;
cutMat.receiveShadow = true;
scene.add(cutMat);

// =====================================================================
// ALAT-ALAT DI MEJA KERJA
// =====================================================================
export const tools = new THREE.Group();
scene.add(tools);
function paintCan(color, code, pos) {
  const g = new THREE.Group();
  const hex = '#' + color.toString(16).padStart(6, '0');
  const lab = canvasTex(512, 160, (c, w, h) => {
    c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, w, h);
    c.fillStyle = hex; c.fillRect(0, 0, w, 44); c.fillRect(0, h - 16, w, 16);
    c.fillStyle = '#1b2a4a'; c.font = 'italic 900 42px Inter, sans-serif'; c.fillText('ENAMEL', 20, 98);
    c.font = '700 21px Inter, sans-serif'; c.fillText(`No.${code} · 14 ml · GLOSS`, 22, 130);
    c.fillStyle = hex; c.beginPath(); c.arc(w - 74, 96, 34, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#0003'; c.lineWidth = 3; c.stroke();
  });
  g.add(mesh(new THREE.CylinderGeometry(1.72, 1.72, 2.2, 48, 1, true), new THREE.MeshStandardMaterial({ map:lab, roughness:0.45 }), [0, 1.15, 0]));
  g.add(mesh(new THREE.CylinderGeometry(1.7, 1.7, 2.3, 48), metal(0xb9bec6, 0.35), [0, 1.15, 0]));
  g.add(mesh(new THREE.CylinderGeometry(1.76, 1.76, 0.16, 48), metal(0xc9ced6, 0.3), [0, 2.33, 0]));
  g.add(mesh(new THREE.TorusGeometry(1.45, 0.08, 8, 48), mat(color, { roughness:0.15 }), [0, 2.42, 0], [Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.TorusGeometry(1.7, 0.06, 6, 48), metal(0xaab0b8, 0.3), [0, 0.05, 0], [Math.PI / 2, 0, 0]));
  g.position.set(...pos);
  g.rotation.y = pos[0] * 1.7;
  tools.add(g);
}
[[0xd32f2f, 3, [37, 0, -15]], [0x1e5bd6, 14, [40.8, 0, -11.6]], [0xf2c200, 24, [36.6, 0, -9.8]], [0x1a1a1a, 33, [41, 0, -17.5]],
 [0xf5f5f5, 22, [44.2, 0, -14]], [0x1f8a4c, 26, [-37, 0, 15]], [0x2a7de1, 8, [-40.5, 0, 18]]].forEach(a => paintCan(...a));

{ // Obeng
  const g = new THREE.Group();
  g.add(mesh(lathe([[0, 0], [0.85, 0], [0.95, 0.4], [0.95, 3.6], [0.8, 4.4], [0.55, 5.0], [0.45, 5.4], [0, 5.5]], 32), mat(0x161616, { roughness:0.6 })));
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.add(rbox(0.22, 3.0, 0.22, 0.08, mat(0xd32f2f, { roughness:0.4 }), [Math.cos(a) * 0.9, 2.0, Math.sin(a) * 0.9])); }
  g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 7, 16), metal(), [0, 9, 0]));
  g.add(mesh(new THREE.BoxGeometry(0.5, 0.7, 0.08), metal(0x9aa0aa), [0, 12.8, 0]));
  g.rotation.set(0, 0.5, -Math.PI / 2);
  g.position.set(-27, 1.25, 12);
  tools.add(g);
}
{ // Cutter
  const g = new THREE.Group();
  g.add(rbox(13, 1.1, 2.6, 0.5, mat(0xff6d00, { roughness:0.35 }), [0, 0.55, 0]));
  g.add(rbox(8, 0.3, 1.5, 0.15, mat(0x222222, { roughness:0.85 }), [-1.5, 1.1, 0]));
  g.add(rbox(1.4, 0.5, 1.0, 0.2, mat(0x333333), [2.6, 1.25, 0]));
  const blade = new THREE.Shape();
  blade.moveTo(0, -0.9); blade.lineTo(5, -0.9); blade.lineTo(6.3, 0.9); blade.lineTo(0, 0.9); blade.closePath();
  const bg = new THREE.ExtrudeGeometry(blade, { depth:0.06, bevelEnabled:false });
  bg.rotateX(-Math.PI / 2);
  g.add(mesh(bg, metal(0xd8dde4, 0.12), [6.3, 0.55, 0]));
  for (let i = 1; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(0.04, 0.08, 1.9), mat(0x777777), [6.3 + i * 0.95, 0.6, 0], [0, 0.6, 0]));
  g.position.set(31, 0, 26);
  g.rotation.y = -0.5;
  tools.add(g);
}
{ // Gunting
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const b = new THREE.Shape();
    b.moveTo(0, 0); b.lineTo(10, s * 0.25); b.lineTo(10.3, s * 0.05); b.lineTo(0.5, -s * 0.6); b.closePath();
    const bgm = new THREE.ExtrudeGeometry(b, { depth:0.12, bevelEnabled:false });
    bgm.rotateX(-Math.PI / 2);
    const bl = mesh(bgm, metal(0xdfe3e8, 0.12), [0, 0.12 + (s > 0 ? 0.13 : 0), 0]);
    bl.rotation.y = s * 0.12;
    g.add(bl);
    const loop = mesh(new THREE.TorusGeometry(1.4, 0.35, 12, 32), mat(0xc62828, { roughness:0.4 }), [-2.4, 0.35, s * 1.7], [Math.PI / 2, 0, 0]);
    loop.scale.set(1.3, 1, 1);
    g.add(loop, rbox(2.2, 0.5, 0.6, 0.2, mat(0xc62828), [-0.7, 0.35, s * 0.75], [0, -s * 0.6, 0]));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.5, 16), metal(), [0.4, 0.3, 0]));
  g.position.set(-39, 0, -8);
  g.rotation.y = 0.9;
  tools.add(g);
}
{ // Penggaris besi
  const tex = canvasTex(2048, 128, (c, w, h) => {
    c.fillStyle = '#c9ced6'; c.fillRect(0, 0, w, h); c.fillStyle = '#222';
    for (let i = 0; i <= 300; i++) {
      const x = 20 + i * (w - 40) / 300, len = i % 10 === 0 ? 50 : i % 5 === 0 ? 34 : 20;
      c.fillRect(x, 0, 2, len);
      if (i % 10 === 0) { c.font = 'bold 22px Inter, sans-serif'; c.fillText(String(i / 10), x + 4, 78); }
    }
  });
  const sm = metal(0xc9ced6, 0.3);
  const r = mesh(new THREE.BoxGeometry(32, 0.12, 2.6), [sm, sm, new THREE.MeshStandardMaterial({ map:tex, metalness:0.7, roughness:0.3 }), sm, sm, sm], [2, 0.06, -24]);
  r.rotation.y = 0.04;
  tools.add(r);
}
// Ban cadangan dan sekrup di atas cutting mat
for (const [x, z] of [[19, 13], [22.6, 15]]) tools.add(mesh(lathe([[1.0, -0.7], [1.5, -0.7], [1.75, -0.4], [1.75, 0.4], [1.5, 0.7], [1.0, 0.7]], 40), mat(0x141414, { roughness:0.9 }), [x, 1.0, z]));
for (let i = 0; i < 6; i++) tools.add(screw([16 + i * 1.1, 0.35, 18.5 + (i % 2) * 0.6]));

// Pajangan: sasis RC Tamiya TT-01 (model rcTt01) di pojok cutting mat. Hanya dekorasi studio, bukan part mobil.
export function addDisplayModels(G) {
  const T = G.rcTt01;
  if (!T) return;
  const look = { drivetrain:metal(0x9aa0aa, 0.3), suspension:mat(0x26272b, { roughness:0.55 }), electronics:mat(0x2f6fd6, { roughness:0.4 }),
    sasis:mat(0x1b1c20, { roughness:0.6 }), body_posts:mat(0xd9d9d9, { roughness:0.4 }), tires:mat(0x141414, { roughness:0.92 }), rims:mat(0xf2f2f2, { roughness:0.3 }) };
  const g = new THREE.Group(), box = new THREE.Box3();
  for (const k in T) { g.add(mesh(T[k], look[k] || mat(0x8a8f98))); box.union(T[k].boundingBox); }
  const c = box.getCenter(new THREE.Vector3());
  g.position.set(-18 - c.x, 0.3 - box.min.y, -13 - c.z);
  tools.add(g);
  return g;
}
