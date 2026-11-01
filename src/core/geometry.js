// =====================================================================
// PEMBUAT GEOMETRI
// =====================================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness:0.45, metalness:0.1, ...o });
export const metal = (color = 0xcfd4dc, rough = 0.22) => mat(color, { metalness:0.92, roughness:rough });
export function mesh(geo, material, pos = [0,0,0], rot = [0,0,0]) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const rbox = (w, h, d, r, material, pos, rot) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), material, pos, rot);
export const ROT_Z = [Math.PI / 2, 0, 0];
export const ROT_X = [0, 0, Math.PI / 2];

export function roundRect(path, x, y, w, h, r) {
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r); path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y);
  return path;
}
export function gearGeometry(teeth, rOut, rIn, depth) {
  const s = new THREE.Shape();
  const step = Math.PI * 2 / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    [[rIn, a], [rOut, a + step * 0.22], [rOut, a + step * 0.48], [rIn, a + step * 0.7]]
      .forEach(([r, t], k) => (i === 0 && k === 0 ? s.moveTo : s.lineTo).call(s, Math.cos(t) * r, Math.sin(t) * r));
  }
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, rIn * 0.22, 0, Math.PI * 2, true);
  s.holes.push(hole);
  if (rIn > 0.7) for (let i = 0; i < 4; i++) {
    const h2 = new THREE.Path();
    const a = i * Math.PI / 2 + 0.4;
    h2.absarc(Math.cos(a) * rIn * 0.55, Math.sin(a) * rIn * 0.55, rIn * 0.18, 0, Math.PI * 2, true);
    s.holes.push(h2);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled:true, bevelThickness:0.03, bevelSize:0.02, bevelSegments:1, curveSegments:8 });
  g.translate(0, 0, -depth / 2);
  return g;
}
export function screw(pos) {
  const g = new THREE.Group();
  g.position.set(...pos);
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 16), metal(0xb8bec8)));
  g.add(mesh(new THREE.BoxGeometry(0.28, 0.04, 0.05), mat(0x333333), [0, 0.06, 0]));
  g.add(mesh(new THREE.BoxGeometry(0.05, 0.04, 0.28), mat(0x333333), [0, 0.06, 0]));
  return g;
}
export function lathe(points, segs = 48) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segs);
}
