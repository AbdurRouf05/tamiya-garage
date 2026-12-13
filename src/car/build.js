// =====================================================================
// MERAKIT MODEL
// =====================================================================
import * as THREE from 'three';
import { pick } from '../data/catalog.js';
import { check } from '../data/rules.js';
import { state } from '../state.js';
import { scene, GROUND } from '../core/scene.js';
import { motorLabel, batteryLabel, liveryTex, sideUV, modelLiveryTex } from '../core/textures.js';
import { mat, metal, mesh, rbox, ROT_Z, ROT_X, roundRect, gearGeometry, screw, lathe } from '../core/geometry.js';
import { MODEL_GEO } from '../core/models.js';

export const car = new THREE.Group();
car.position.y = GROUND;
car.rotation.order = 'YXZ'; // putar arah hadap dulu, baru miring (body roll)
scene.add(car);
export let parts = [], spinners = [], wheelSpinners = [], bodyMats = [];
// Velg yang lubang asnya lebih kecil dari as (r 0,136): verteks lubang didorong keluar ke rMin (sumbu model = Y)
const boreCache = new Map();
function boredRim(geo, rMin) {
  const key = geo.uuid + rMin;
  if (!boreCache.has(key)) {
    const g = geo.clone(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
      if (r > 0.01 && r < rMin) { p.setX(i, x * rMin / r); p.setZ(i, z * rMin / r); }
    }
    g.computeBoundingBox();
    boreCache.set(key, g);
  }
  return boreCache.get(key);
}
// Model plate FRP terbaring di bidang XY model (tebal di Z): x model -> -z mobil, y model -> -x mobil, z model -> y mobil
const PLATE_Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
  new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)));
// Terminal baterai (rangka model: sumbu baterai = y, jarak antarbaterai = x, atas = z) -> x model ke z mobil,
// y model ke x mobil, z model ke y mobil; tiap sumbu boleh diskalakan sendiri
function remap(geo, [sx, sy, sz], [tx, ty, tz], [ox, oz]) {
  const g = geo.clone();
  g.applyMatrix4(new THREE.Matrix4().set(0, sy, 0, tx - sy * 0, 0, 0, sz, ty - sz * oz, sx, 0, 0, tz - sx * ox, 0, 0, 0, 1));
  g.computeVertexNormals();
  return g;
}
export function buildCar(cfg, liv, animateSlots = []) {
  // Jika sedang terbongkar (rakit manual), part baru ikut mulai dalam keadaan terbongkar
  const startEx = parts.some(p => p.exT === 1) ? 1 : 0;
  car.clear();
  parts = []; spinners = []; wheelSpinners = []; bodyMats = [];
  const P = pick(cfg);
  const c = P.chassis, R = P.wheel.r, W = 4.55, AX = 5.4;
  const dir = c.motor === 'front' ? 1 : -1;

  function part(slot, name, explode, build) {
    const g = new THREE.Group();
    build(g);
    car.add(g);
    const p = { slot, name, g, base:g.position.clone(), explode:new THREE.Vector3(...explode), meshes:[], local: animateSlots.includes(slot) && !startEx ? 1 : 0, ex:startEx, exT:startEx };
    g.traverse(o => { if (o.isMesh) { p.meshes.push(o); o.userData.part = p; } });
    parts.push(p);
  }

  // ---- Sasis dari model 3D asli (STL hasil konversi Blender), jika tersedia
  const M = c.model && MODEL_GEO[c.model], MT = M && c.mount;
  // Roda model 3D: posisi z_w = 3,06 (muka luar bearing) + 0,04 + inner (jarak muka dalam velg dari bidang tengahnya);
  // sasis versi kode: +0,1 karena pelat dasarnya z +-3,18
  const WM = P.wheel.model && MODEL_GEO[P.wheel.model], ZW = WM ? P.wheel.zw + (M ? 0 : 0.1) : W;
  if (M) {
    const plastic = () => new THREE.MeshPhysicalMaterial({ color:c.color, roughness:0.48, metalness:0, clearcoat:0.3, clearcoatRoughness:0.5 });
    const mpart = (name, key, material, explode) => part('chassis', name, explode, g => { g.position.y = R; g.add(mesh(M[key], material)); });
    mpart(`Sasis ${c.name}`, 'sasis', plastic(), [0, -3, 0]);
    mpart('Gear Cover', 'gear_cover', plastic(), [-1, 3, 4.5]);
    mpart('Dudukan Dinamo', 'motor_bracket', plastic(), [-2.5, 1.2, 0]);
    mpart('Bumper Belakang', 'rear_bumper', plastic(), [-5, -2.2, 0]);
    mpart('Penutup Saklar', 'switch_cover', plastic(), [3.5, 2.5, 0]);
    mpart('Tombol Saklar', 'switch_knob', mat(0xffd000, { roughness:0.35 }), [3.5, 4.5, -2.5]);
    mpart('Penahan Baterai', 'battery_retainer', metal(0xc9ced6, 0.3), [0, 9.5, 0]);
    // File bearing Printables diletakkan di luar sasis (untuk dicetak), bukan di lubangnya.
    // Bearing dipindah ke lubang as yang terukur (y 30 & 110 mm = x ±AX), lalu dicerminkan ke sisi lain.
    part('chassis', 'Bearing Roda ×4', [0, 0.6, 0], g => {
      g.position.y = R;
      const bm = metal(0xd4a24a, 0.25);
      const bc = M.wheel_bearing.boundingBox.getCenter(new THREE.Vector3());
      for (const ax of [AX, -AX]) for (const sz of [1, -1]) {
        const b = mesh(M.wheel_bearing, sz > 0 ? bm : new THREE.MeshStandardMaterial({ color:0xd4a24a, metalness:0.9, roughness:0.25, side:THREE.DoubleSide }), [ax - bc.x, -bc.y, 0]);
        b.scale.z = sz;
        g.add(b);
      }
    });
  } else
  // ---- Sasis: pelat berlubang + dinding samping + sekrup
  part('chassis', `Sasis ${c.name}`, [0, -3, 0], g => {
    const m = mat(c.color, { roughness:0.55 });
    const s = roundRect(new THREE.Shape(), -7.6, -3.1, 15.2, 6.2, 0.9);
    const slots = c.id === 'vz' || c.id === 'ar' ? [-5.6, -4.2, 3.6, 5.0, 6.3] : [-5.4, 4.0, 5.6];
    for (const x of slots) for (const z of [-1.9, 1.9]) s.holes.push(roundRect(new THREE.Path(), x - 0.45, z - 0.55, 0.9, 1.1, 0.3));
    for (const x of [-1.5, 1.5]) { const h = new THREE.Path(); h.absarc(x + (c.motor === 'mid' ? 3.2 : 0), 0, 0.35, 0, Math.PI * 2, true); s.holes.push(h); }
    const geo = new THREE.ExtrudeGeometry(s, { depth:0.35, bevelEnabled:true, bevelThickness:0.08, bevelSize:0.08, bevelSegments:2 });
    geo.rotateX(-Math.PI / 2);
    g.add(mesh(geo, m, [0, 0.85, 0]));
    // Dinding samping dengan potongan ringan
    for (const z of [-2.85, 2.85]) {
      const ws = new THREE.Shape();
      ws.moveTo(-7, 0); ws.lineTo(7, 0); ws.lineTo(7, 1.0); ws.lineTo(4.2, 1.35); ws.lineTo(-4.2, 1.35); ws.lineTo(-7, 1.0); ws.closePath();
      for (const x of [-2.6, 0, 2.6]) ws.holes.push(roundRect(new THREE.Path(), x - 0.8, 0.35, 1.6, 0.6, 0.25));
      const wg = new THREE.ExtrudeGeometry(ws, { depth:0.3, bevelEnabled:true, bevelThickness:0.05, bevelSize:0.05, bevelSegments:2 });
      wg.translate(0, 0, -0.15);
      g.add(mesh(wg, m, [0, 1.2, z]));
    }
    // Rumah gear dan bumper bawaan
    g.add(rbox(2.0, 1.3, 5.6, 0.25, m, [7.0, 1.75, 0]));
    g.add(rbox(2.0, 1.3, 5.6, 0.25, m, [-7.0, 1.75, 0]));
    if (c.id === 'ms') for (const x of [-2.6, 2.6]) g.add(rbox(0.3, 1.5, 6.0, 0.1, mat(0xff6a00), [x, 1.7, 0]));
    if (c.id === 'fma') g.add(rbox(15, 0.08, 0.6, 0.04, mat(0x3a7bd5), [0, 1.33, 0]));
    for (const [x, z] of [[-6.5, -2.2], [-6.5, 2.2], [6.5, -2.2], [6.5, 2.2], [0, -2.3], [0, 2.3], [-3.5, 0], [3.5, 0]]) g.add(screw([x, 1.33, z]));
  });

  // ---- Dinamo + gear
  const motorBody = (g, rot) => {
    const lab = new THREE.MeshStandardMaterial({ map:motorLabel(P.motor), roughness:0.4, metalness:0.3 });
    g.add(mesh(new THREE.CylinderGeometry(1.0, 1.0, 2.4, 40, 1, true), lab, [0, 0, 0], rot));
    g.add(mesh(new THREE.CylinderGeometry(0.98, 0.98, 2.4, 40), metal(0x9aa0aa), [0, 0, 0], rot));
    return lab;
  };
  if (c.motor === 'mid') {
    part('motor', `Dinamo ${P.motor.name}`, [0, 5, 0], g => {
      g.position.set(0, 2.4, 0);
      // Model FA-130 PRO (kaleng 20 x 15 mm = 2,72 x 2,04) belum dipakai: sasis tengah versi kode terlalu sempit
      // (baterai di z +-1,95 r 0,75, lantai y 1,28), kaleng asli akan menembus baterai atau lantai.
      motorBody(g, ROT_X);
      g.add(mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.5, 40), mat(P.motor.cap, { roughness:0.35 }), [-1.45, 0, 0], ROT_X));
      g.add(mesh(new THREE.CylinderGeometry(0.92, 1.0, 0.3, 40), metal(), [1.35, 0, 0], ROT_X));
      g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.8, 12), metal(), [0, 0, 0], ROT_X));
      for (const z of [-0.5, 0.5]) g.add(rbox(0.2, 0.5, 0.25, 0.05, metal(0xd4a24a), [-1.75, 0.6, z]));
    });
    part('gear', `Gear ${P.gear.ratio}:1`, [0, 3.5, 3], g => {
      g.position.set(0, 2.4, 0);
      const gs = 1.0 + (P.gear.ratio - 3.5) * 0.22;
      for (const s of [-1, 1]) {
        const pin = mesh(gearGeometry(8, 0.42, 0.31, 0.4), metal(0xc77b3a, 0.3), [s * 2.35, 0, 0], [0, Math.PI / 2, 0]);
        const cnt = mesh(gearGeometry(20, 0.78 * gs, 0.66 * gs, 0.3), mat(0x2fa8e0), [s * 3.6, 0.2, 0.9], [0, Math.PI / 2, 0]);
        const crown = mesh(gearGeometry(24, 1.0, 0.86, 0.3), mat(0xf2f2f2), [s * AX, R - 2.4, 0.6]);
        g.add(pin, cnt, crown);
        spinners.push([pin, 'z', 30], [cnt, 'z', -12], [crown, 'z', 4]);
      }
    });
  } else {
    // Pada sasis model, dinamo dan gear dipasang di titik pasang terukur (c.mount)
    const mx = MT ? MT.motor[0] : 3.6 * dir, my = MT ? MT.motor[1] + R : 2.5;
    part('motor', `Dinamo ${P.motor.name}`, [dir, 4, 0], g => {
      g.position.set(mx, my, MT ? MT.motor[2] : 0);
      const FM = MODEL_GEO.fa130?.fa130;
      if (FM) {
        // Dinamo single shaft memakai model asli Mabuchi FA-130: poros keluaran di +z model (sisi pinion),
        // tutup belakang + terminal di -z. Di dudukan Super-1 sisi lebar kaleng (20 mm) tegak, terminal menghadap depan.
        g.add(mesh(FM, metal(0xc4c9d1, 0.3), [0, 0, 0], [0, 0, MT ? -Math.PI / 2 : 0]));
        // Tanda warna jenis dinamo di tutup belakang (bukan di ujung poros)
        g.add(mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 32), mat(P.motor.cap, { roughness:0.35 }), [0, 0, FM.boundingBox.min.z + 0.2], ROT_Z));
        return;
      }
      motorBody(g, ROT_Z);
      g.add(mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.55, 40), mat(P.motor.cap, { roughness:0.35 }), [0, 0, -1.45], ROT_Z));
      g.add(mesh(new THREE.CylinderGeometry(0.92, 1.0, 0.3, 40), metal(), [0, 0, 1.35], ROT_Z));
      g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.9, 12), metal(), [0, 0, 1.85], ROT_Z));
      for (const x of [-0.5, 0.5]) g.add(rbox(0.25, 0.5, 0.2, 0.05, metal(0xd4a24a), [x, 0.6, -1.75]));
    });
    part('gear', `Gear ${P.gear.ratio}:1`, [dir * 2, 3.5, 4], g => {
      if (MT) {
        // Gear di poros aslinya di dalam gear cover: pinion di poros dinamo, counter dua tingkat di porosnya,
        // spur di as belakang. Jarak antarporos tetap, jadi rasio diatur lewat pembagian counter kecil : spur.
        // Modul 0,5 mm = 0,068 satuan: kepala gigi 1 modul, kaki 1,25 modul, jumlah gigi = 2r / modul.
        // Jumlah gigi bulat per pasangan; modul tiap pasangan disesuaikan sedikit (~0,5 mm) agar jumlah jari-jari
        // pitch = jarak poros. Pinion 8 gigi; counter kecil : spur dipilih agar rasio total mendekati rasio gear.
        const [cx, cy] = MT.counter, Z = MT.gear;
        const pP = [mx, my], pC = [cx, cy + R], pS = [AX * dir, R];
        const Dpc = Math.hypot(pC[0] - pP[0], pC[1] - pP[1]), Dcs = Math.hypot(pS[0] - pC[0], pS[1] - pC[1]);
        const np = 8, T1 = Math.round(Dpc / 0.034), nb = T1 - np, m1 = 2 * Dpc / T1;
        const T2 = Math.round(Dcs / 0.034), ns = Math.round(T2 / (1 + P.gear.ratio * np / nb)), nsp = T2 - ns, m2 = 2 * Dcs / T2;
        const gear = (n, m, [z, depth], material) => mesh(gearGeometry(n, n * m / 2 + m, n * m / 2 - 1.25 * m, depth), material, [0, 0, z]);
        // Fase gigi: gigi gear A tepat menghadap celah gear B di garis pusat (gigi ke-i gearGeometry berpusat di 0,35 langkah)
        const meshAngle = (pa, angA, nA, pb, nB) => {
          const phi = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]), dA = (angA - phi) * nA / (2 * Math.PI) + 0.35;
          return phi + Math.PI - (dA + 0.85) * 2 * Math.PI / nB;
        };
        const pin = gear(np, m1, Z.pinion, metal(0xc77b3a, 0.3));
        pin.position.set(mx, my, Z.pinion[0]);
        const cnt = new THREE.Group();
        cnt.position.set(pC[0], pC[1], 0);
        cnt.rotation.z = meshAngle(pP, 0, np, pC, nb);
        cnt.add(gear(nb, m1, Z.big, mat(0x2fa8e0)), gear(ns, m2, Z.small, mat(0x2fa8e0)));
        const spur = gear(nsp, m2, Z.spur, mat(0xf2f2f2));
        spur.position.set(pS[0], pS[1], Z.spur[0]);
        spur.rotation.z = meshAngle(pC, cnt.rotation.z, ns, pS, nsp);
        g.add(pin, cnt, spur, mesh(new THREE.CylinderGeometry(0.1, 0.1, Z.shaft[1], 12), metal(), [cx, cy + R, Z.shaft[0]], ROT_Z));
        // Propeller shaft (model axlePropeller) sengaja belum dipasang: di Super-1 tidak ada crown gear / counter yang
        // sejajar dengannya, dan di kanal tengah (y -1,05 / -0,62 dari as) ia tetap menabrak sasis 0,2-0,56 mm dan dinamo.
        // Kecepatan diturunkan dari jumlah gigi, jadi fase tetap terkunci selama berputar
        spinners.push([pin, 'z', 3 * nsp * nb / (ns * np)], [cnt, 'z', -3 * nsp / ns], [spur, 'z', 3]);
        return;
      }
      g.position.set(0, 0, 2.35);
      const gs = 1.0 + (P.gear.ratio - 3.5) * 0.22;
      const pin = mesh(gearGeometry(8, 0.45, 0.33, 0.4), metal(0xc77b3a, 0.3), [mx, my, 0]);
      const cnt = mesh(gearGeometry(26, 1.15 * gs, 1.0 * gs, 0.3), mat(0x2fa8e0), [mx + dir * 0.9, my + 0.95 * gs, 0]);
      const spur = mesh(gearGeometry(32, 1.45, 1.3, 0.3), mat(0xf2f2f2), [AX * dir, R, 0.05]);
      g.add(pin, cnt, spur);
      spinners.push([pin, 'z', 30], [cnt, 'z', -10], [spur, 'z', 3]);
    });
  }

  for (const [x, nm] of [[AX, 'As Depan'], [-AX, 'As Belakang']]) {
    part('chassis', nm, [x > 0 ? 2 : -2, -1.5, 0], g => {
      g.position.set(x, R, 0);
      // As model (r 0,136, y ±4,349) dipanjang/pendekkan: setengah panjang = clamp(4,349; muka hub + 0,64; ujung lubang velg - 0,06)
      const AM = MODEL_GEO.axleWheel?.axle;
      const half = WM ? Math.min(Math.max(4.349, ZW - P.wheel.inner + 0.64), ZW + P.wheel.hole - 0.06) : W + 0.7;
      const rod = AM ? mesh(AM, metal(), [0, 0, 0], ROT_Z) : mesh(new THREE.CylinderGeometry(0.11, 0.11, 2 * half, 12), metal(), [0, 0, 0], ROT_Z);
      if (AM) rod.scale.y = half / 4.349;
      g.add(rod);
      if (!M) for (const z of [-2.7, 2.7]) g.add(mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 20), metal(0x8d939c), [0, 0, z], ROT_Z));
      spinners.push([rod, 'y', 3]);
    });
  }

  // ---- Baterai
  part('battery', `Baterai ${P.battery.name}`, [0, 6, 0], g => {
    const isMid = c.motor === 'mid';
    // Ukuran asli AA (14,5 x 50 mm) untuk sasis model; versi kode sedikit lebih kecil
    let br = 0.75, bl = 5.0, zs = isMid ? [-1.95, 1.95] : [-0.82, 0.82];
    g.position.set(isMid ? 0 : -1.8 * dir, 2.15, 0);
    if (MT) {
      // Di tengah bay baterai yang terukur, duduk di lantainya (AA 14,5 x 50,5 mm)
      br = 0.985; bl = 6.7; zs = [-0.985, 0.985];
      g.position.set(MT.battery[0], MT.battery[1] + R, 0);
    }
    const lab = new THREE.MeshStandardMaterial({ map:batteryLabel(P.battery.id), roughness:0.35, metalness:0.15 });
    const BA = MODEL_GEO.batteryAa;
    if (MT && BA) {
      // Model AA (badan r 0,965 + kutub, x -3,384...3,52) dipusatkan di bay: celah 0,214 di kedua ujung untuk terminal.
      // Baterai kedua dibalik (seri); label berupa selongsong tipis di atas badan model
      const bb = BA.terminals.boundingBox, off = (bb.min.x + bb.max.x) / 2;
      zs.forEach((z, i) => {
        const b = new THREE.Group();
        b.position.set(i ? off : -off, 0, z);
        b.rotation.y = i ? Math.PI : 0;
        b.add(mesh(BA.body, mat(0x202226, { roughness:0.5 })), mesh(BA.terminals, metal(0xc9ced6, 0.25)));
        const cg = new THREE.CylinderGeometry(0.972, 0.972, 5.9, 40, 1, true);
        if (i) cg.rotateY(0.6);
        b.add(mesh(cg, lab, [0, 0, 0], ROT_X));
        g.add(b);
      });
      return;
    }
    for (const z of zs) {
      // Label baterai kedua diputar di sumbunya sendiri (geometri), bukan seluruh baterai
      const cg = new THREE.CylinderGeometry(br, br, bl, 40);
      if (z > 0) cg.rotateY(0.6);
      g.add(mesh(cg, lab, [0, 0, z], ROT_X));
      g.add(mesh(new THREE.CylinderGeometry(br * 0.4, br * 0.4, 0.2, 20), metal(), [bl / 2 + 0.08, 0, z], ROT_X));
      g.add(mesh(new THREE.CylinderGeometry(br * 0.93, br * 0.93, 0.06, 30), metal(0x9aa0aa), [-bl / 2 - 0.02, 0, z], ROT_X));
    }
  });

  // Terminal baterai Super-1: pegas + plat kontak di depan bay, jembatan seri di belakang, dipipihkan agar muat di
  // celah 0,214 antara ujung baterai (x +-3,452 dari pusat bay) dan dinding bay
  const TM = MODEL_GEO.terminals;
  if (MT && TM && MODEL_GEO.batteryAa) part('chassis', 'Terminal Baterai', [0, 4.5, 0], g => {
    g.position.set(MT.battery[0], MT.battery[1] + R, 0);
    const tm = metal(0xd8c48a, 0.3), e = 3.462, sf = 0.15 / 0.45, sr = 0.18 / 0.77;
    g.add(mesh(remap(TM.Terminal1, [0.85, sf, 0.85], [e + 3.32 * sf, 0, 0], [3.3, 1.1]), tm));
    g.add(mesh(remap(TM.Terminal_B1, [0.85, sf, 0.85], [e + 3.32 * sf, 0, 0], [3.3, 1.1]), tm));
    g.add(mesh(remap(TM.Terminal_C1, [0.85, sr, 0.85], [-e + 10.49 * sr, 0, 0], [3.3, 1.1]), tm));
  });

  if (!M) part('chassis', 'Saklar', [0, 2, -5], g => {
    g.position.set(-1.2 * dir, 1.65, -3.25);
    g.add(rbox(1.7, 0.7, 0.4, 0.12, mat(0x1d1f23)));
    g.add(rbox(0.5, 0.4, 0.3, 0.08, mat(0xffd000), [0.35, 0.05, -0.28]));
  });

  // ---- Roda: ban berprofil + velg berjari-jari
  for (const x of [AX, -AX]) for (const z of [ZW, -ZW]) {
    const left = z > 0;
    part('wheel', `Roda ${x > 0 ? 'Depan' : 'Belakang'} ${left ? 'Kiri' : 'Kanan'}`, [0, 0, left ? 4 : -4], g => {
      g.position.set(x, R, z);
      const w = new THREE.Group();
      g.add(w);
      wheelSpinners.push(w);
      if (WM) {
        // Velg + ban model (sumbu Y model, sisi hub di -y): diputar ke sumbu z mobil dengan hub menghadap sasis;
        // roda kanan dicerminkan. Skala radial membuat jari-jari ban = r katalog
        const wp = P.wheel, rim = wp.model === 'wheel6Spoke' ? boredRim(WM.rim, 0.145 / wp.sr) : WM.rim;
        for (const [geo, m] of [[WM.tire, mat(0x141414, { roughness:0.92 })], [rim, mat(liv.rim, { roughness:0.3 })]]) {
          const o = mesh(geo, m, [0, 0, 0], ROT_Z);
          o.scale.set(wp.sr, left ? wp.sw : -wp.sw, wp.sr);
          w.add(o);
        }
        return;
      }
      const s = left ? 1 : -1, tw = P.wheel.tw, ri = P.wheel.rim, hw = tw / 2;
      const tire = lathe([[ri, -hw], [R - 0.3, -hw], [R - 0.06, -hw + 0.12], [R, -hw + 0.35], [R, hw - 0.35], [R - 0.06, hw - 0.12], [R - 0.3, hw], [ri, hw]], 56);
      w.add(mesh(tire, mat(0x141414, { roughness:0.92 }), [0, 0, 0], ROT_Z));
      // Velg: piringan berlubang 5
      const rs = new THREE.Shape();
      rs.absarc(0, 0, ri + 0.02, 0, Math.PI * 2, false);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5, h = new THREE.Path();
        h.absarc(Math.cos(a) * ri * 0.58, Math.sin(a) * ri * 0.58, ri * 0.26, 0, Math.PI * 2, true);
        rs.holes.push(h);
      }
      const hub = new THREE.Path(); hub.absarc(0, 0, 0.14, 0, Math.PI * 2, true); rs.holes.push(hub);
      const rg = new THREE.ExtrudeGeometry(rs, { depth:0.18, bevelEnabled:true, bevelThickness:0.06, bevelSize:0.05, bevelSegments:2, curveSegments:24 });
      const rimMat = mat(liv.rim, { roughness:0.3 });
      w.add(mesh(rg, rimMat, [0, 0, (hw - 0.3) * s]));
      w.add(mesh(new THREE.CylinderGeometry(ri, ri, tw - 0.1, 40, 1, true), rimMat, [0, 0, 0], ROT_Z));
      w.add(mesh(new THREE.CylinderGeometry(ri - 0.05, ri - 0.05, 0.1, 40), mat(0x1a1a1a), [0, 0, -0.1 * s], ROT_Z));
      w.add(mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.35, 24), metal(), [0, 0, (hw - 0.05) * s], ROT_Z));
    });
  }

  // ---- Bumper / plate + roller
  const plate = P.plate, rol = P.roller;
  const RM = rol.model && MODEL_GEO[rol.model]?.roller;
  const PL = MT && MT.plate && plate.id !== 'stock' && MODEL_GEO.plateFrpFront && MODEL_GEO.plateFrpRear ? MT.plate : null;
  // Titik pasang roller (x, ±z, alas y tempat roller duduk):
  //  - Super-1 bumper bawaan: lubang terukur di bumper depan sasis / bumper belakang
  //  - Super-1 + plate FRP/karbon: lubang plate model untuk jenis roller ini, roller duduk di atas plate
  //  - sasis versi kode: posisi tetap di atas bumper (1,75) atau plate (2,04)
  const ends = PL ? ['front', 'rear'].map(k => { const q = PL[k], [hx, hz] = q.holes[rol.id]; return { x:hx, z:hz, bottom:R + q.y + 0.204, front:k === 'front', pl:q }; })
    : MT ? MT.rollers.map(([x, z], i) => ({ x, z, bottom:R + MT.rollerY[i], front:x > 0 }))
    : [8.7, -8.7].map(x => ({ x:x + Math.sign(x) * 0.35, z:5.05 + (rol.r - 0.65) * 0.8, bottom:plate.id === 'stock' ? 1.75 : 2.04, front:x > 0 }));
  for (const end of ends) {
    const { front } = end, x = front ? 8.7 : -8.7, rollerZ = end.z;
    if (M && plate.id === 'stock') { addRollers(end); continue; }
    part('plate', `${plate.id === 'stock' ? 'Bumper' : plate.name} ${front ? 'Depan' : 'Belakang'}`, [front ? 4 : -4, 0, 0], g => {
      const pm = plate.id === 'frp' ? mat(0x9aa892, { roughness:0.6 }) : mat(0x0e0e0f, { roughness:0.15, metalness:0.6 });
      if (PL) {
        // Plate model (tebal 0,204) duduk di permukaan bumper; asal model di (q.x, tengah tebal)
        const q = end.pl;
        g.position.set(q.x, R + q.y + 0.102, 0);
        const o = mesh(front ? MODEL_GEO.plateFrpFront.plate_front : MODEL_GEO.plateFrpRear.plate_rear, pm);
        o.quaternion.copy(PLATE_Q);
        o.scale.x = q.sx;
        g.add(o);
        for (const [sx, sz] of q.screws || []) for (const zz of [sz, -sz]) g.add(screw([sx - q.x, 0.152, zz]));
        return;
      }
      g.position.set(x, 1.5, 0);
      g.add(rbox(1.4, 0.5, 10.6, 0.2, mat(c.color, { roughness:0.55 })));
      g.add(rbox(0.8, 0.9, 1.6, 0.2, mat(c.color), [front ? -0.7 : 0.7, 0.25, 0]));
      if (plate.id !== 'stock') {
        const pd = 2.6;
        const ps = roundRect(new THREE.Shape(), -pd / 2, -(rollerZ + 0.6), pd, (rollerZ + 0.6) * 2, 0.5);
        for (const zz of [-2.5, 0, 2.5]) { const h = new THREE.Path(); h.absarc(0, zz, 0.3, 0, Math.PI * 2, true); ps.holes.push(h); }
        const pg = new THREE.ExtrudeGeometry(ps, { depth:0.14, bevelEnabled:false });
        pg.rotateX(-Math.PI / 2);
        g.add(mesh(pg, pm, [front ? 0.3 : -0.3, 0.4, 0]));
        for (const zz of [-2.5, 2.5]) g.add(screw([front ? 0.3 : -0.3, 0.6, zz]));
      }
    });
    addRollers(end);
  }
  function addRollers({ x, z:rollerZ, bottom, front }) {
    for (const z of [rollerZ, -rollerZ]) {
      part('roller', `Roller ${rol.name} ${front ? 'Depan' : 'Belakang'} ${z > 0 ? 'Kiri' : 'Kanan'}`, [front ? 6 : -6, 1.5, z > 0 ? 1.5 : -1.5], g => {
        const rm = rol.metal ? mat(0x2a63d6, { metalness:0.85, roughness:0.28 }) : mat(0xf4f4f4, { roughness:0.4 });
        const rr = new THREE.Group();
        let ht = 0.36;
        if (RM) {
          // Roller model: sumbu z model -> tegak; 9 mm = model 13 mm dikecilkan radial (0,611 / 0,883)
          ht = RM.boundingBox.max.z;
          const o = mesh(RM, rm, [0, 0, 0], [-Math.PI / 2, 0, 0]);
          o.scale.set(rol.ms, rol.ms, 1);
          rr.add(o);
        } else {
          const r = rol.r;
          rr.add(mesh(lathe([[0.16, -0.36], [r, -0.36], [r, -0.26], [r - 0.08, -0.18], [r - 0.08, 0.18], [r, 0.26], [r, 0.36], [0.16, 0.36]], 40), rm));
        }
        g.position.set(x, bottom + ht + 0.01, z);
        // Baut roller r 0,1 (lubang roller 0,136): pada sasis model menembus lubang plate/bumper 0,25 ke bawah,
        // pada sasis versi kode (tanpa lubang) berhenti di permukaan. Mur di atas
        const dn = M ? 0.25 : 0;
        g.add(rr, mesh(new THREE.CylinderGeometry(0.1, 0.1, 2 * ht + 0.11 + dn, 12), metal(), [0, (0.09 - dn) / 2, 0]),
          mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 6), metal(0xb8bec8), [0, ht + 0.06, 0]));
        spinners.push([rr, 'y', 6]);
      });
    }
  }

  // ---- Aksesori: mass damper menggantung di bawah plate belakang, sliding spoiler di atas bumper belakang
  const X = P.extra, rearEnd = ends.find(e => !e.front);
  const DM = MODEL_GEO.massDamper;
  if (X.damper && plate.id !== 'stock' && DM) {
    // Lubang plate yang tidak dipakai roller: lubang 9 mm, atau lubang 13 mm jika roller 9 mm.
    // Kerah tiang tepat di bawah plate; tiang (z model, turun sampai -2,2) menghadap bawah.
    const hz = DM.damper_pole.boundingBox.max.z;
    const [dx, dz] = PL ? PL.rear.holes[rol.id === 'a9' ? 'a13' : 'a9'] : [-9.85, rearEnd.z - 1.0];
    const top = PL ? R + PL.rear.y : 1.9, k = PL ? 1 : Math.min(1, (top - 0.15) / (hz + 2.2));
    part('extra', 'Mass Damper Belakang', [-5, -2, 0], g => {
      g.position.set(dx, top, 0);
      const wm = metal(0xc9a34a, 0.3), pm2 = metal(0xb8bec8, 0.3);
      for (const z of [dz, -dz]) {
        const d = new THREE.Group();
        d.position.set(0, -hz * k, z);
        d.rotation.x = -Math.PI / 2;
        d.scale.setScalar(k);
        d.add(mesh(DM.damper_pole, pm2), mesh(DM.damper_weight, wm));
        g.add(d);
      }
    });
  }
  // ---- Body gabungan + livery
  const B = P.body;
  const BM = B.model && MODEL_GEO[B.model];
  if (BM) part('body', B.name, [0, 9, 0], g => {
    // Body model 3D: cat mengilap (clearcoat) dengan warna utama livery
    const bm = new THREE.MeshPhysicalMaterial({ color:liv.p, roughness:0.32, metalness:0.05, clearcoat:1, clearcoatRoughness:0.07, side:THREE.DoubleSide });
    if (B.livery) { bm.color.setHex(0xffffff); bm.map = modelLiveryTex(liv); bm.userData.liveryModel = true; }
    bodyMats.push(bm);
    // Body yang titik asalnya di as roda (Magnum) dinaikkan setinggi jari-jari roda
    const m = mesh(B.livery ? sideUV(B.model, BM.body) : BM.body, bm, [B.offset[0], B.offset[1] + (B.axleOrigin ? R : 0), 0]);
    m.rotation.y = B.rotY;
    if (B.scale) m.scale.set(...B.scale);
    g.add(m);
  });
  else part('body', B.name, [0, 9, 0], g => {
    const bm = mat(liv.p, { roughness:0.22, metalness:0.15 });
    bodyMats.push(bm);
    const shape = new THREE.Shape();
    B.profile.forEach((pt, i) => i ? shape.lineTo(...pt) : shape.moveTo(...pt));
    shape.closePath();
    const half = 3.0, bev = 0.55;
    const geo = new THREE.ExtrudeGeometry(shape, { depth:2 * (half - bev), bevelEnabled:true, bevelThickness:bev, bevelSize:0.3, bevelSegments:5, curveSegments:4 });
    geo.translate(0, 0, -(half - bev));
    g.add(mesh(geo, bm));
    // Stiker livery di kedua sisi
    const lt = liveryTex(B.profile, liv, liv.num);
    for (const s of [-1, 1]) {
      const dm = new THREE.MeshStandardMaterial({ map:lt, transparent:true, roughness:0.25, polygonOffset:true, polygonOffsetFactor:-2 });
      const dp = new THREE.Mesh(new THREE.PlaneGeometry(17.2, 4.2), dm);
      dp.position.set(0, 3.9, s * (half + 0.005));
      if (s < 0) { dp.rotation.y = Math.PI; dp.scale.x = -1; }
      g.add(dp);
    }
    // Garis kap tengah
    const strip = new THREE.ExtrudeGeometry(shape, { depth:0.9, bevelEnabled:false });
    strip.translate(0, 0.33, -0.45);
    g.add(mesh(strip, mat(liv.s, { roughness:0.25 })));
    // Sidepod / rok samping
    for (const s of [-1, 1]) {
      g.add(rbox(12.5, 0.5, 0.8, 0.2, bm, [-0.4, 2.45, s * 3.2]));
      g.add(rbox(2.6, 0.45, 0.6, 0.15, mat(0x111111), [1.6, 2.5, s * 3.55]));
    }
    // Spatbor roda
    if (B.fenders) for (const x of [5.4, -5.4]) for (const s of [-1, 1]) {
      const fg = new THREE.CylinderGeometry(R + 0.45, R + 0.45, 1.9, 28, 1, true, Math.PI / 2, Math.PI);
      const fm = mesh(fg, new THREE.MeshStandardMaterial({ color:liv.p, roughness:0.22, metalness:0.15, side:THREE.DoubleSide }), [x, R - GROUND * 0, s * 4.55], ROT_Z);
      bodyMats.push(fm.material);
      g.add(fm);
      g.add(mesh(new THREE.BoxGeometry(2.0, 0.35, 1.5), bm, [x, R + 0.35, s * 3.45]));
    }
    // Kokpit
    const [cx, cy] = B.canopy;
    const can = mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x0b1018, { roughness:0.05, metalness:0.7 }), [cx, cy - 0.15, 0]);
    can.scale.set(2.3, 0.95, 1.7);
    g.add(can);
    g.add(rbox(0.5, 0.3, 2.4, 0.1, mat(liv.a), [cx + 2.0, cy - 0.15, 0]));
    // Lampu depan
    const nose = B.profile[2];
    for (const s of [-1, 1]) g.add(rbox(0.3, 0.3, 0.9, 0.1, mat(0xfff3c0, { emissive:0x332a00 }), [nose[0] - 0.15, nose[1] - 0.25, s * 1.3]));
    // Sayap
    if (B.wing) {
      const top = Math.max(...B.profile.filter(pt => pt[0] < -6).map(pt => pt[1]));
      const wm = mat(liv.s, { roughness:0.25 });
      g.add(rbox(2.4, 0.22, 7.8, 0.1, wm, [-7.3, top + 1.95, 0]));
      g.add(rbox(1.8, 0.1, 7.6, 0.04, mat(liv.p), [-7.25, top + 2.1, 0]));
      for (const s of [-1, 1]) {
        g.add(rbox(2.2, 1.9, 0.18, 0.08, mat(liv.a), [-7.2, top + 1.25, s * 3.9]));
        g.add(rbox(0.25, 1.6, 0.25, 0.08, mat(0x111111), [-6.9, top + 0.95, s * 1.4]));
      }
    }
  });

  // Sliding spoiler: sayap (model x = lebar, tiang di y 0...1,22, kaki tiang di z model -0,65...0,44) dibalik 180 derajat
  // di sumbu x (tiang ke bawah) lalu lebarnya diputar ke z mobil. Dipasang di dek belakang body: tepi belakang sayap
  // rata dengan ujung body, kaki tiang di titik tertinggi permukaan body di bawahnya.
  const SM = MODEL_GEO.slidingSpoiler?.sliding_spoiler;
  if (X.spoiler && SM) {
    car.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(car.matrixWorld).invert(), m4 = new THREE.Matrix4(), v = new THREE.Vector3();
    const pts = [];
    for (const p of parts) if (p.slot === 'body') for (const o of p.meshes) {
      m4.multiplyMatrices(inv, o.matrixWorld);
      const a = o.geometry.attributes.position;
      for (let i = 0; i < a.count; i += 1) { v.fromBufferAttribute(a, i).applyMatrix4(m4); if (Math.abs(v.z) < 3.4) pts.push(v.x, v.y, Math.abs(v.z)); }
    }
    let minX = Infinity;
    for (let i = 0; i < pts.length; i += 3) minX = Math.min(minX, pts[i]);
    // ...tetapi tepi depan sayap tetap di belakang roda belakang (ujung sayap turun sampai kaki tiang)
    const sb = SM.boundingBox, cx = Math.min(minX + sb.max.z + 0.3, -AX - R - sb.max.z - 0.05);
    let top = MT ? R + 0.77 : 1.75;
    for (let i = 0; i < pts.length; i += 3) if (pts[i] > cx - 0.5 && pts[i] < cx + 0.7 && pts[i + 2] > 2.3 && pts[i + 2] < 3.1) top = Math.max(top, pts[i + 1]);
    part('extra', 'Sliding Spoiler', [-5, 3, 0], g => {
      g.position.set(cx, top + 0.06 + sb.max.y, 0); // +0,06: dek body miring di bawah kaki tiang
      const o = mesh(SM, mat(liv.s, { roughness:0.3 }));
      o.rotation.set(Math.PI, Math.PI / 2, 0, 'YXZ');
      g.add(o);
    });
  }

  const bad = new Set(check(cfg).filter(r => r.level === 'error').flatMap(r => r.slots));
  parts.forEach(p => { if (bad.has(p.slot)) p.meshes.forEach(m => { if (m.material.emissive) { m.material = m.material.clone(); m.material.emissive.setHex(0x660000); m.userData.bad = true; } }); });
  state.selected = null;
  document.getElementById('info').style.display = 'none';
}
export const ORDER = ['chassis', 'motor', 'gear', 'battery', 'wheel', 'plate', 'roller', 'extra', 'body'];
