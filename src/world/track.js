// =====================================================================
// LINTASAN: sirkuit 3 jalur berdinding (desain orisinal "Sirkuit Garasi")
// Lurus start + drago (lompatan) -> tikungan miring 90° -> lurus pendek -> tikungan miring 90° ->
// lurus belakang dengan jembatan pindah jalur -> hairpin miring 135° -> lurus diagonal dengan bukit ->
// tikungan miring 45° -> kembali ke garis start. Semua tikungan belok kiri; jalur 1 = dalam, 3 = luar.
// =====================================================================
import * as THREE from 'three';
import { scene } from '../core/scene.js';
import { canvasTex } from '../core/textures.js';
import { mat, mesh } from '../core/geometry.js';

const W = 15.5;                                    // lebar satu jalur (~114 mm skala sasis)
export const TR = {
  W, lanes:3, R:42, wallH:5.5, wallT:0.6, deck:0.4,
  bank:THREE.MathUtils.degToRad(11),               // kemiringan tikungan
  g:110,                                           // gravitasi simulasi (satuan/detik²)
  bridgeH:10,                                      // tinggi lantai jembatan pindah jalur
};
const HALF = 1.5 * W + TR.wallT / 2;               // tepi luar lantai
const LANE_O = [-W, 0, W];                         // offset tengah jalur (positif = kanan/luar)

// ---- Garis tengah: segmen lurus/busur. Panjang C dan D dihitung supaya lintasan menutup rapat.
const D2R = Math.PI / 180, R = TR.R, A_LEN = 170, B_LEN = 70;
const layout = (c, d) => [['S', A_LEN], ['A', 90 * D2R], ['S', B_LEN], ['A', 90 * D2R], ['S', c], ['A', 135 * D2R], ['S', d], ['A', 45 * D2R]];
function walk(segs) {
  let x = 0, z = 0, h = 0;
  for (const [t, v] of segs) {
    if (t === 'S') { x += Math.cos(h) * v; z -= Math.sin(h) * v; }
    else { x += R * (Math.sin(h + v) - Math.sin(h)); z += R * (Math.cos(h + v) - Math.cos(h)); h += v; }
  }
  return [x, z];
}
const [C_LEN, D_LEN] = (() => {
  const p0 = walk(layout(0, 0)), pc = walk(layout(1, 0)), pd = walk(layout(0, 1));
  const a = pc[0] - p0[0], b = pd[0] - p0[0], c = pc[1] - p0[1], d = pd[1] - p0[1], det = a * d - b * c;
  return [(-p0[0] * d + p0[1] * b) / det, (-a * p0[1] + c * p0[0]) / det];
})();
const SEGS = [];
{
  let x = 0, z = 0, h = 0, s = 0;
  for (const [t, v] of layout(C_LEN, D_LEN)) {
    const len = t === 'S' ? v : R * v;
    SEGS.push({ arc:t === 'A', x0:x, z0:z, h0:h, s0:s, s1:s + len, len });
    if (t === 'S') { x += Math.cos(h) * v; z -= Math.sin(h) * v; }
    else { x += R * (Math.sin(h + v) - Math.sin(h)); z += R * (Math.cos(h + v) - Math.cos(h)); h += v; }
    s += len;
  }
}
export const TRACK_LEN = SEGS[SEGS.length - 1].s1;
const wrap = u => ((u % TRACK_LEN) + TRACK_LEN) % TRACK_LEN;
const C0 = { x:0, z:0, h:0, k:0, arc:false };
function center(u, out = C0) {
  u = wrap(u);
  let sg = SEGS[0];
  for (const g of SEGS) if (u >= g.s0) sg = g;
  const t = u - sg.s0;
  if (!sg.arc) { out.x = sg.x0 + Math.cos(sg.h0) * t; out.z = sg.z0 - Math.sin(sg.h0) * t; out.h = sg.h0; out.k = 0; }
  else {
    const f = t / R;
    out.x = sg.x0 + R * (Math.sin(sg.h0 + f) - Math.sin(sg.h0));
    out.z = sg.z0 + R * (Math.cos(sg.h0 + f) - Math.cos(sg.h0));
    out.h = sg.h0 + f; out.k = 1 / R;
  }
  out.arc = sg.arc;
  return out;
}
// Pusatkan lintasan di titik nol
{
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let u = 0; u < TRACK_LEN; u += 2) { const c = center(u); x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); z0 = Math.min(z0, c.z); z1 = Math.max(z1, c.z); }
  const ox = (x0 + x1) / 2, oz = (z0 + z1) / 2;
  for (const g of SEGS) { g.x0 -= ox; g.z0 -= oz; }
  TR.size = [x1 - x0 + 2 * HALF, z1 - z0 + 2 * HALF];
}

// ---- Fitur sepanjang lintasan (u = jarak di garis tengah dari awal lurus start)
export const U_LINE = 25;                                            // garis start/finish
const DRAGO = { u0:62, up:24, dn:24, h:5 };                          // punuk naga: tanjakan, bibir tajam, turunan
const LC = { u0:SEGS[4].s0 + (C_LEN - 160) / 2, ru:40, fl:8, sh:64, len:160 }; // jembatan pindah jalur
const HILL = { u0:SEGS[6].s0 + (D_LEN - 70) / 2, len:70, h:6 };     // bukit
export const SECTIONS = { line:U_LINE, drago:DRAGO, lc:LC, hill:HILL, lcEnd:LC.u0 + LC.len, segs:SEGS };
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : (1 - Math.cos(Math.PI * t)) / 2;

function elevAt(u) {
  let t = u - DRAGO.u0;
  if (t > 0 && t < DRAGO.up) return DRAGO.h * (1 - Math.cos(Math.PI / 2 * t / DRAGO.up));
  t -= DRAGO.up;
  if (t >= 0 && t < DRAGO.dn) return DRAGO.h * (1 - Math.cos(Math.PI / 2 * (1 - t / DRAGO.dn)));
  t = u - HILL.u0;
  if (t > 0 && t < HILL.len) return HILL.h * (1 - Math.cos(2 * Math.PI * t / HILL.len)) / 2;
  return 0;
}
// Kemiringan tikungan, naik/turun halus sepanjang 16 satuan di ujung busur
const BANK_T = 16;
const sstep = (u, a, b) => smooth((u - a) / (b - a));
function bankAt(u) {
  let w = 0;
  for (const g of SEGS) if (g.arc) for (const uu of [u, u - TRACK_LEN, u + TRACK_LEN])
    w = Math.max(w, sstep(uu, g.s0 - BANK_T / 2, g.s0 + BANK_T / 2) * (1 - sstep(uu, g.s1 - BANK_T / 2, g.s1 + BANK_T / 2)));
  return w * TR.bank;
}
// Tinggi permukaan lantai di (u, offset) — miring dengan poros di tepi dalam
export function surfaceY(u, o) {
  u = wrap(u);
  return TR.deck + elevAt(u) + Math.tan(bankAt(u)) * (o + HALF);
}
function bridgeH(t) {
  if (t < LC.ru) return TR.bridgeH * smooth(t / LC.ru);
  if (t > LC.len - LC.ru) return TR.bridgeH * smooth((LC.len - t) / LC.ru);
  return TR.bridgeH;
}
const lcShift = t => smooth((t - LC.ru - LC.fl) / LC.sh);
// Jalur sebuah mobil: offset lateral o dan tinggi y. Di jembatan, jalur 3 naik dan menyeberang ke jalur 1,
// jalur 1 dan 2 bergeser satu jalur ke luar di bawah jembatan (1→2, 2→3, 3→1).
function laneOY(lane, u, out) {
  u = wrap(u);
  const t = u - LC.u0;
  if (t > 0 && t < LC.len) {
    const sh = lcShift(t);
    if (lane === 2) { out.o = W - 2 * W * sh; out.y = TR.deck + bridgeH(t) + 0.03; }
    else { out.o = LANE_O[lane] + W * sh; out.y = TR.deck; }
    out.lc = true;
  } else { out.o = LANE_O[lane]; out.y = surfaceY(u, out.o); out.lc = false; }
  return out;
}
const qa = {}, qb = {}, qc = {}, EPS = 0.25;
const LI = { o:0, y:0, dodu:0, d2o:0, dydu:0, k:0, h:0, x:0, z:0, bank:0, lc:false, arc:false };
// Info lengkap jalur di u (o, y, turunan, lengkung garis tengah, posisi garis tengah)
export function laneInfo(lane, u, out = LI) {
  // Jendela turunan tidak boleh melintasi ujung jembatan (di sana nomor jalur berganti)
  const e = wrap(u - LC.u0 - LC.len);
  const m = e < EPS ? e : e > TRACK_LEN - EPS ? -(TRACK_LEN - e) : null;
  const uc = m === null ? u : m >= 0 ? u + EPS : u - EPS;
  laneOY(lane, uc - EPS, qa); laneOY(lane, uc + EPS, qc); laneOY(lane, u, qb);
  const c = center(u);
  out.o = qb.o; out.y = qb.y; out.lc = qb.lc;
  out.dodu = (qc.o - qa.o) / (2 * EPS);
  out.d2o = (qc.o - 2 * qb.o + qa.o) / (EPS * EPS);
  out.dydu = (qc.y - qa.y) / (2 * EPS);
  out.k = c.k; out.h = c.h; out.x = c.x; out.z = c.z; out.arc = c.arc;
  out.bank = qb.lc ? 0 : bankAt(wrap(u));
  return out;
}
// Titik dunia dari (u, offset, tinggi)
const CW = {};
export function worldAt(u, o, y, v = new THREE.Vector3()) {
  const c = center(u, CW);
  return v.set(c.x + Math.sin(c.h) * o, y, c.z + Math.cos(c.h) * o);
}
// Posisi dan arah garis tengah (dipakai loop & kamera lama)
export function trackAt(s) {
  const c = center(s, {});
  return { x:c.x, z:c.z, yaw:c.h, curve:c.arc, k:c.k };
}

// =====================================================================
// GEOMETRI: semua lantai, dinding, jembatan, tiang digabung jadi SATU mesh (warna per vertex)
// =====================================================================
export const track = new THREE.Group();
track.visible = false;
scene.add(track);
{
  const P = [], CO = [], I = [];
  const col = new THREE.Color(), v = new THREE.Vector3();
  const range = (a, b, step = 1) => { const us = []; const n = Math.max(2, Math.ceil((b - a) / step) + 1); for (let i = 0; i < n; i++) us.push(a + (b - a) * i / (n - 1)); return us; };
  // Strip antara dua garis A(u) dan B(u): masing-masing mengembalikan [offset, tinggi]
  function strip(us, fa, fb, hex) {
    col.setHex(hex);
    const base = P.length / 3;
    for (const u of us) for (const f of [fa, fb]) {
      const [o, y] = f(u); worldAt(u, o, y, v);
      P.push(v.x, v.y, v.z); CO.push(col.r, col.g, col.b);
    }
    for (let i = 0; i < us.length - 1; i++) { const a = base + 2 * i; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  // Penampang poligon (daftar fungsi titik) disapu sepanjang us, tiap sisi strip sendiri (tepi tajam)
  function sweep(us, pts, hex) { for (let i = 0; i < pts.length - 1; i++) strip(us, pts[i], pts[i + 1], hex); }
  function wall(us, of, yf, hex, h = TR.wallH) {
    const t = TR.wallT / 2;
    sweep(us, [u => [of(u) - t, yf(u, of(u) - t)], u => [of(u) - t, yf(u, of(u) - t) + h], u => [of(u) + t, yf(u, of(u) + t) + h], u => [of(u) + t, yf(u, of(u) + t)]], hex);
  }
  function box(u, o, y, sx, sy, sz, hex) {
    const c = center(u, {}), f = new THREE.Vector3(Math.cos(c.h), 0, -Math.sin(c.h)), n = new THREE.Vector3(Math.sin(c.h), 0, Math.cos(c.h));
    const ctr = worldAt(u, o, y, new THREE.Vector3());
    const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().makeBasis(f, new THREE.Vector3(0, 1, 0), n).setPosition(ctr));
    col.setHex(hex);
    const pa = g.attributes.position.array, base = P.length / 3;
    for (let i = 0; i < pa.length; i++) P.push(pa[i]);
    for (let i = 0; i < pa.length / 3; i++) { CO.push(col.r, col.g, col.b); I.push(base + i); }
  }
  const all = range(0, TRACK_LEN, 1);
  // Lantai 3 jalur (warna selang-seling) + rok samping sampai lantai ruangan
  const ground = (u, o) => (u > LC.u0 && u < LC.u0 + LC.len) ? TR.deck : surfaceY(u, o);
  const edges = [-HALF, -W / 2, W / 2, HALF], laneCol = [0x39404d, 0x444c5c, 0x39404d];
  for (let i = 0; i < 3; i++) strip(all, u => [edges[i], ground(u, edges[i])], u => [edges[i + 1], ground(u, edges[i + 1])], laneCol[i]);
  for (const e of [-HALF, HALF]) strip(all, u => [e, 0], u => [e, ground(u, e)], 0x23272f);
  // Dinding di luar area jembatan: 4 dinding tetap
  const lcEnd = LC.u0 + LC.len, out = range(lcEnd, LC.u0 + TRACK_LEN, 1);
  const wallCol = [0xd81e1e, 0xeef1f4, 0xeef1f4, 0x1d4fd8];
  [-1.5, -0.5, 0.5, 1.5].forEach((k, i) => wall(out, () => k * W, (u, o) => surfaceY(u, o), wallCol[i]));
  // Area jembatan: 3 dinding darat ikut bergeser, jembatan dengan dinding kuning
  const inn = range(LC.u0, lcEnd, 0.8), sh = u => W * lcShift(u - LC.u0);
  [-1.5, -0.5, 0.5].forEach((k, i) => wall(inn, u => k * W + sh(u), () => TR.deck, wallCol[i]));
  const o2 = u => W - 2 * W * lcShift(u - LC.u0), top = u => TR.deck + bridgeH(u - LC.u0) + 0.03;
  const solid = u => { const t = u - LC.u0; return t < LC.ru || t > LC.len - LC.ru; };
  const bot = u => solid(u) ? TR.deck : top(u) - 0.9, HD = W / 2 + 0.25;
  sweep(inn, [u => [o2(u) - HD, bot(u)], u => [o2(u) - HD, top(u)], u => [o2(u) + HD, top(u)], u => [o2(u) + HD, bot(u)], u => [o2(u) - HD, bot(u)]], 0xf2b705);
  for (const s of [-0.5, 0.5]) wall(inn, u => o2(u) + s * W, u => top(u), 0xffd84a);
  // Rangka penyangga jembatan (tiang + palang di bawah lantai jembatan)
  for (const t of [LC.ru, LC.ru + LC.fl + LC.sh / 2, LC.len - LC.ru]) {
    const u = LC.u0 + t, yb = TR.deck + TR.bridgeH - 0.9;
    for (const s of [-1, 1]) box(u, s * (HALF + 1.4), yb / 2, 1.4, yb, 1.4, 0x2b2f38);
    box(u, 0, yb - 0.4, 1.6, 0.8, 2 * HALF + 4.2, 0x2b2f38);
  }
  // Tiang lampu di sisi luar tiap tikungan (dekorasi murah)
  for (const g of SEGS) if (g.arc) box((g.s0 + g.s1) / 2, HALF + 3, 6, 1, 12, 1, 0x2b2f38);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3));
  geo.setIndex(I);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors:true, roughness:0.55, metalness:0.05, side:THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true;
  track.add(m);
  TR.verts = P.length / 3;

  // Lantai ruangan (menutupi meja kayu saat mode lintasan)
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), mat(0x3a3530, { roughness:0.95 }));
  hall.rotation.x = -Math.PI / 2; hall.position.y = 0.02; hall.receiveShadow = true;
  track.add(hall);
  // Garis start kotak-kotak + gapura
  const chk = canvasTex(64, 256, (c) => { for (let x = 0; x < 4; x++) for (let y = 0; y < 16; y++) { c.fillStyle = (x + y) % 2 ? '#111' : '#fff'; c.fillRect(x * 16, y * 16, 16, 16); } });
  const lc = center(U_LINE, {});
  const slg = new THREE.PlaneGeometry(2.4, 3 * W); slg.rotateX(-Math.PI / 2);
  const sl = new THREE.Mesh(slg, new THREE.MeshStandardMaterial({ map:chk, polygonOffset:true, polygonOffsetFactor:-2 }));
  sl.position.set(lc.x, TR.deck + 0.02, lc.z); sl.rotation.y = lc.h;
  sl.receiveShadow = true;
  track.add(sl);
  const banner = canvasTex(1024, 128, (c, w) => {
    c.fillStyle = '#d81e1e'; c.fillRect(0, 0, w, 128);
    c.fillStyle = '#fff'; c.font = 'italic 900 78px Inter, sans-serif'; c.textAlign = 'center'; c.fillText('MINI 4WD CUP', w / 2, 92);
  });
  const gate = new THREE.Group();
  gate.position.set(lc.x, 0, lc.z); gate.rotation.y = lc.h;
  for (const s of [-1, 1]) gate.add(mesh(new THREE.BoxGeometry(1.2, 16, 1.2), mat(0x222222), [0, 8, s * (HALF + 2.2)]));
  const bm = new THREE.MeshStandardMaterial({ map:banner, roughness:0.5 });
  gate.add(mesh(new THREE.BoxGeometry(0.5, 3, 2 * HALF + 6), [bm, bm, mat(0xd81e1e), mat(0xd81e1e), mat(0xd81e1e), mat(0xd81e1e)], [0, 15.5, 0]));
  track.add(gate);
}
// Usulan posisi kamera TV untuk tata letak ini (camera.js masih memakai posisi lama)
export const TV_POSTS_NEW = [U_LINE + 40, SEGS[1].s0 + 33, SEGS[3].s0 + 33, LC.u0 + LC.len / 2, SEGS[5].s0 + 50, HILL.u0 + 35]
  .map(u => { const c = center(u, {}); return [c.x + Math.sin(c.h) * (HALF + 28), 22, c.z + Math.cos(c.h) * (HALF + 28)]; });
