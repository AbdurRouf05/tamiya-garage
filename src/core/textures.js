// Tekstur kanvas: pembuat tekstur, label dinamo / baterai, dan livery body
import * as THREE from 'three';

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// Label dinamo dan baterai digambar di kanvas
const texCache = {};
export function motorLabel(m) {
  return texCache['m' + m.id] ??= canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = '#16181c'; g.fillRect(0, 0, w, h);
    const cap = '#' + m.cap.toString(16).padStart(6, '0');
    g.fillStyle = cap; g.fillRect(0, 0, w, 22); g.fillRect(0, h - 22, w, 22);
    g.fillStyle = '#fff'; g.font = 'italic 900 44px Inter, sans-serif';
    g.fillText(m.name.toUpperCase(), 18, 92);
    g.font = '600 20px Inter, sans-serif'; g.fillStyle = '#bbb';
    g.fillText(m.shaft === 'double' ? 'DOUBLE SHAFT · MINI 4WD' : 'SINGLE SHAFT · MINI 4WD', 20, 124);
  });
}
export function batteryLabel(id) {
  return texCache['b' + id] ??= canvasTex(512, 160, (g, w, h) => {
    const nimh = id === 'nimh';
    const grd = g.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0, nimh ? '#0e8a5a' : '#1a3f9e'); grd.addColorStop(1, nimh ? '#18c483' : '#2e6fe0');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = nimh ? '#111' : '#e0b53a'; g.fillRect(w - 120, 0, 120, h);
    g.fillStyle = '#fff'; g.font = 'italic 900 48px Inter, sans-serif';
    g.fillText(nimh ? 'Ni-MH' : 'ALKALINE', 24, 80);
    g.font = '700 26px Inter, sans-serif'; g.fillText(nimh ? '1.2V  1900mAh' : '1.5V  AA', 26, 120);
  });
}
// Stiker livery body
export function liveryTex(profile, liv, presetNum) {
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  return canvasTex(1024, 300, (g, w, h) => {
    const X = x => (x + 8.6) / 17.2 * w, Y = y => (6.0 - y) / 4.2 * h;
    g.beginPath();
    profile.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)));
    g.closePath();
    g.clip();
    // Petir
    g.fillStyle = hex(liv.s);
    g.beginPath();
    [[-7.5, 3.75], [-1.5, 4.25], [-2.4, 3.8], [5.5, 3.6], [0.4, 3.2], [1.1, 3.55], [-7.5, 3.2]].forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)));
    g.fill();
    g.fillStyle = hex(liv.a);
    g.beginPath();
    [[-7.5, 3.55], [-2.0, 3.9], [-2.6, 3.65], [3.8, 3.45], [0.2, 3.3], [-7.5, 3.35]].forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)));
    g.fill();
    // Garis bawah
    g.fillStyle = '#111'; g.fillRect(0, Y(2.42), w, Y(2.2) - Y(2.42));
    // Nomor
    g.fillStyle = '#fff'; g.beginPath(); g.arc(X(-4.6), Y(3.75), 26, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#111'; g.font = 'italic 900 34px Inter, sans-serif'; g.textAlign = 'center';
    g.fillText(presetNum, X(-4.6), Y(3.75) + 12);
    g.font = 'italic 900 22px Inter, sans-serif'; g.fillStyle = hex(liv.s);
    g.fillText('MINI 4WD', X(4.6), Y(2.95));
  });
}

// Body model tidak punya UV: buat UV dengan proyeksi dari samping (u = panjang, v = tinggi)
const uvCache = {};
export function sideUV(key, geo) {
  if (uvCache[key]) return uvCache[key];
  const g = geo.clone(), pos = g.attributes.position, nrm = g.attributes.normal, bb = g.boundingBox;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x);
    // Permukaan yang menghadap atas/bawah memakai area polos (warna utama), stiker hanya di sisi
    uv[i * 2 + 1] = nrm && Math.abs(nrm.getY(i)) > 0.6 ? 0.97 : (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return uvCache[key] = g;
}
// Livery untuk body model. u=0 adalah moncong (body diputar 180°), v=0 adalah bawah body
export function modelLiveryTex(liv) {
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  return texCache[`ml${liv.p}-${liv.s}-${liv.a}-${liv.num}`] ??= canvasTex(1024, 256, (g, w, h) => {
    const X = u => u * w, Y = v => (1 - v) * h;
    g.fillStyle = hex(liv.p); g.fillRect(0, 0, w, h);
    g.fillStyle = '#111'; g.fillRect(0, Y(0.16), w, h);
    const poly = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([u, v], i) => i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v))); g.fill(); };
    // Petir sepanjang sisi body
    poly([[0.02, 0.5], [0.42, 0.62], [0.36, 0.5], [0.97, 0.56], [0.97, 0.44], [0.46, 0.36], [0.52, 0.48], [0.02, 0.36]], hex(liv.s));
    poly([[0.02, 0.46], [0.4, 0.55], [0.35, 0.47], [0.9, 0.5], [0.45, 0.41], [0.5, 0.45], [0.02, 0.4]], hex(liv.a));
    // Nomor balap dan tulisan
    g.fillStyle = '#fff'; g.beginPath(); g.arc(X(0.66), Y(0.66), 26, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#111'; g.font = 'italic 900 34px Inter, sans-serif'; g.textAlign = 'center';
    g.fillText(liv.num, X(0.66), Y(0.66) + 12);
    g.fillStyle = '#fff'; g.font = 'italic 900 26px Inter, sans-serif';
    g.fillText('MINI 4WD', X(0.24), Y(0.22));
  });
}
