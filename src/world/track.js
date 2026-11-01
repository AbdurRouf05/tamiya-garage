// =====================================================================
// LINTASAN (stadium berdinding, seperti trek Japan Cup sederhana)
// =====================================================================
import * as THREE from 'three';
import { scene } from '../core/scene.js';
import { canvasTex } from '../core/textures.js';
import { mat, mesh, rbox } from '../core/geometry.js';

export const TR = { straight:80, r:34, lane:13.5 };
export const TRACK_LEN = 2 * TR.straight + 2 * Math.PI * TR.r;
export const track = new THREE.Group();
track.visible = false;
scene.add(track);
function stadium(path, rad) {
  const h = TR.straight / 2;
  path.moveTo(-h, -rad); path.lineTo(h, -rad);
  path.absarc(h, 0, rad, -Math.PI / 2, Math.PI / 2, false);
  path.lineTo(-h, rad);
  path.absarc(-h, 0, rad, Math.PI / 2, Math.PI * 1.5, false);
  return path;
}
function ring(rOut, rIn, height, material, y = 0) {
  const s = stadium(new THREE.Shape(), rOut);
  s.holes.push(stadium(new THREE.Path(), rIn));
  const g = new THREE.ExtrudeGeometry(s, { depth:height, bevelEnabled:false, curveSegments:64 });
  g.rotateX(-Math.PI / 2);
  const m = mesh(g, material, [0, y, 0]);
  track.add(m);
  return m;
}
{
  const ro = TR.r + TR.lane / 2, ri = TR.r - TR.lane / 2;
  ring(ro + 0.7, ri - 0.7, 0.4, mat(0x3a3f4b, { roughness:0.75 }));
  ring(ro - 0.3, ro - 0.55, 0.43, mat(0xffffff, { roughness:0.5 }));
  ring(ri + 0.55, ri + 0.3, 0.43, mat(0xffffff, { roughness:0.5 }));
  ring(ro + 0.7, ro, 3.8, mat(0xeef1f4, { roughness:0.4 }));
  ring(ri, ri - 0.7, 3.8, mat(0xeef1f4, { roughness:0.4 }));
  ring(ro + 0.8, ro - 0.1, 0.3, mat(0x1d4fd8, { roughness:0.3 }), 3.8);
  ring(ri + 0.1, ri - 0.8, 0.3, mat(0xd81e1e, { roughness:0.3 }), 3.8);
  // Garis start kotak-kotak
  const chk = canvasTex(256, 64, (c, w, h) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { c.fillStyle = (x + y) % 2 ? '#111' : '#fff'; c.fillRect(x * 16, y * 16, 16, 16); } });
  const sl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, TR.lane), new THREE.MeshStandardMaterial({ map:chk }));
  sl.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  sl.position.set(0, 0.44, TR.r);
  track.add(sl);
  // Gapura start
  const banner = canvasTex(1024, 128, (c, w, h) => {
    c.fillStyle = '#d81e1e'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff'; c.font = 'italic 900 78px Inter, sans-serif'; c.textAlign = 'center'; c.fillText('MINI 4WD CUP', w / 2, 92);
  });
  for (const s of [-1, 1]) track.add(rbox(1.2, 14, 1.2, 0.3, mat(0x222222), [0, 7, TR.r + s * (TR.lane / 2 + 2.2)]));
  const bm = new THREE.MeshStandardMaterial({ map:banner, roughness:0.5 });
  track.add(mesh(new THREE.BoxGeometry(0.5, 3, TR.lane + 6), [bm, bm, mat(0xd81e1e), mat(0xd81e1e), mat(0xd81e1e), mat(0xd81e1e)], [0, 13.5, TR.r]));
}
// Posisi dan arah di sepanjang lintasan, s = jarak tempuh
export function trackAt(s) {
  s = ((s % TRACK_LEN) + TRACK_LEN) % TRACK_LEN;
  const h = TR.straight / 2, r = TR.r, S = TR.straight, C = Math.PI * r;
  if (s < S) return { x:-h + s, z:r, yaw:0, curve:false };
  s -= S;
  if (s < C) { const f = s / r; return { x:h + r * Math.sin(f), z:r * Math.cos(f), yaw:f, curve:true, cx:h }; }
  s -= C;
  if (s < S) return { x:h - s, z:-r, yaw:Math.PI, curve:false };
  s -= S;
  const f = s / r;
  return { x:-h - r * Math.sin(f), z:-r * Math.cos(f), yaw:Math.PI + f, curve:true, cx:-h };
}
