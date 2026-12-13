import sys
p = 'src/car/build.js'; s = open(p, encoding='utf8').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, a[:70]
    s = s.replace(a, b)

rep("""  const dir = c.motor === 'front' ? 1 : -1;
""", """  const dir = c.motor === 'front' ? 1 : -1;
  // Roda model 3D: posisi z_w = 3,06 (muka luar bearing) + 0,04 + inner (jarak muka dalam velg dari bidang tengahnya)
  const WM = P.wheel.model && MODEL_GEO[P.wheel.model], ZW = WM ? P.wheel.zw : W;
""")

rep("""      g.position.set(0, 2.4, 0);
      motorBody(g, ROT_X);""", """      g.position.set(0, 2.4, 0);
      const PM = P.motor.shaft === 'double' && MODEL_GEO.fa130Pro?.['fa130-pro'];
      if (PM) {
        // Dinamo PRO double shaft = model FA-130 PRO (sumbu z model) diputar ke sumbu x mobil, poros keluar di kedua ujung
        g.add(mesh(PM, metal(0xc4c9d1, 0.3), [0, 0, 0], [0, Math.PI / 2, 0]));
        g.add(mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.06, 32), mat(P.motor.cap, { roughness:0.35 }), [0, PM.boundingBox.max.y + 0.03, 0]));
        return;
      }
      motorBody(g, ROT_X);""")

rep("""        const [cx, cy] = MT.counter, Z = MT.gear;
        const rp = 0.272, Rc = Math.hypot(cx - mx, cy + R - my) - rp, dcs = Math.hypot(AX * dir - cx, cy);
        const rc = dcs / (1 + P.gear.ratio * rp / Rc), Rs = dcs - rc;
        const gear = (r, [z, depth], material) => mesh(gearGeometry(Math.round(r / 0.034), r + 0.068, r - 0.085, depth), material, [0, 0, z]);
        const pin = gear(rp, Z.pinion, metal(0xc77b3a, 0.3));
        pin.position.set(mx, my, Z.pinion[0]);
        const cnt = new THREE.Group();
        cnt.position.set(cx, cy + R, 0);
        cnt.add(gear(Rc, Z.big, mat(0x2fa8e0)), gear(rc, Z.small, mat(0x2fa8e0)));
        const spur = gear(Rs, Z.spur, mat(0xf2f2f2));
        spur.position.set(AX * dir, R, Z.spur[0]);
        g.add(pin, cnt, spur, mesh(new THREE.CylinderGeometry(0.1, 0.1, Z.shaft[1], 12), metal(), [cx, cy + R, Z.shaft[0]], ROT_Z));
        spinners.push([pin, 'z', 3 * P.gear.ratio], [cnt, 'z', -3 * Rs / rc], [spur, 'z', 3]);
        return;""", """        // Jumlah gigi bulat per pasangan; modul tiap pasangan disesuaikan sedikit (~0,5 mm) agar jumlah jari-jari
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
        // Kecepatan diturunkan dari jumlah gigi, jadi fase tetap terkunci selama berputar
        spinners.push([pin, 'z', 3 * nsp * nb / (ns * np)], [cnt, 'z', -3 * nsp / ns], [spur, 'z', 3]);
        return;""")

rep("""      g.position.set(x, R, 0);
      const rod = mesh(new THREE.CylinderGeometry(0.11, 0.11, 2 * W + 1.4, 12), metal(), [0, 0, 0], ROT_Z);
      g.add(rod);
      for (const z of [-2.7, 2.7]) g.add(mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 20), metal(0x8d939c), [0, 0, z], ROT_Z));""", """      g.position.set(x, R, 0);
      // As model (r 0,136, y ±4,349) dipanjang/pendekkan: setengah panjang = clamp(4,349; muka hub + 0,64; ujung lubang velg - 0,06)
      const AM = MODEL_GEO.axleWheel?.axle;
      const half = WM ? Math.min(Math.max(4.349, ZW - P.wheel.inner + 0.64), ZW + P.wheel.hole - 0.06) : W + 0.7;
      const rod = AM ? mesh(AM, metal(), [0, 0, 0], ROT_Z) : mesh(new THREE.CylinderGeometry(0.11, 0.11, 2 * half, 12), metal(), [0, 0, 0], ROT_Z);
      if (AM) rod.scale.y = half / 4.349;
      g.add(rod);
      if (!M) for (const z of [-2.7, 2.7]) g.add(mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 20), metal(0x8d939c), [0, 0, z], ROT_Z));""")

rep("""    const lab = new THREE.MeshStandardMaterial({ map:batteryLabel(P.battery.id), roughness:0.35, metalness:0.15 });
    for (const z of zs) {""", """    const lab = new THREE.MeshStandardMaterial({ map:batteryLabel(P.battery.id), roughness:0.35, metalness:0.15 });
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
    for (const z of zs) {""")

rep("""  if (!M) part('chassis', 'Saklar', [0, 2, -5], g => {""", """  // Terminal baterai Super-1: pegas + plat kontak di depan bay, jembatan seri di belakang, dipipihkan agar muat di
  // celah 0,214 antara ujung baterai (x +-3,452 dari pusat bay) dan dinding bay
  const TM = MODEL_GEO.terminals;
  if (MT && TM && MODEL_GEO.batteryAa) part('chassis', 'Terminal Baterai', [0, 4.5, 0], g => {
    g.position.set(MT.battery[0], MT.battery[1] + R, 0);
    const tm = metal(0xd8c48a, 0.3), e = 3.452;
    g.add(mesh(remap(TM.Terminal1, [0.9, 0.42, 0.9], [e + 3.32 * 0.42, 0, 0], [3.3, 1.1]), tm));
    g.add(mesh(remap(TM.Terminal_B1, [0.9, 0.42, 0.9], [e + 3.32 * 0.42, 0, 0], [3.3, 1.1]), tm));
    g.add(mesh(remap(TM.Terminal_C1, [0.9, 0.26, 0.9], [-e + 10.49 * 0.26, 0, 0], [3.3, 1.1]), tm));
  });

  if (!M) part('chassis', 'Saklar', [0, 2, -5], g => {""")

rep("""  for (const x of [AX, -AX]) for (const z of [W, -W]) {""", """  for (const x of [AX, -AX]) for (const z of [ZW, -ZW]) {""")
rep("""      const w = new THREE.Group();
      const s = left ? 1 : -1, tw = P.wheel.tw, ri = P.wheel.rim, hw = tw / 2;""", """      const w = new THREE.Group();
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
      const s = left ? 1 : -1, tw = P.wheel.tw, ri = P.wheel.rim, hw = tw / 2;""")
rep("""      w.add(mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.35, 24), metal(), [0, 0, (hw - 0.05) * s], ROT_Z));
      g.add(w);
      wheelSpinners.push(w);""", """      w.add(mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.35, 24), metal(), [0, 0, (hw - 0.05) * s], ROT_Z));""")
open(p, 'w', encoding='utf8', newline='\n').write(s)
print('ok')
