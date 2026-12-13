p = 'src/car/build.js'; s = open(p, encoding='utf8').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, a[:70]
    s = s.replace(a, b)

# fa130-pro: does not fit code mid chassis -> revert
rep("""      const PM = P.motor.shaft === 'double' && MODEL_GEO.fa130Pro?.['fa130-pro'];
      if (PM) {
        // Dinamo PRO double shaft = model FA-130 PRO (sumbu z model) diputar ke sumbu x mobil, poros keluar di kedua ujung
        g.add(mesh(PM, metal(0xc4c9d1, 0.3), [0, 0, 0], [0, Math.PI / 2, 0]));
        g.add(mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.06, 32), mat(P.motor.cap, { roughness:0.35 }), [0, PM.boundingBox.max.y + 0.03, 0]));
        return;
      }
""", """      // Model FA-130 PRO (kaleng 20 x 15 mm = 2,72 x 2,04) belum dipakai: sasis tengah versi kode terlalu sempit
      // (baterai di z +-1,95 r 0,75, lantai y 1,28), kaleng asli akan menembus baterai atau lantai.
""")

# code chassis: hub face needs 0.1 more (code chassis plate is z +-3.18 incl. bevel)
rep("""  const WM = P.wheel.model && MODEL_GEO[P.wheel.model], ZW = WM ? P.wheel.zw : W;""",
    """  const WM = P.wheel.model && MODEL_GEO[P.wheel.model], ZW = WM ? P.wheel.zw + (M ? 0 : 0.1) : W;""")

# terminals: small gap to battery end, thinner, narrower
rep("""    const tm = metal(0xd8c48a, 0.3), e = 3.452;
    g.add(mesh(remap(TM.Terminal1, [0.9, 0.42, 0.9], [e + 3.32 * 0.42, 0, 0], [3.3, 1.1]), tm));
    g.add(mesh(remap(TM.Terminal_B1, [0.9, 0.42, 0.9], [e + 3.32 * 0.42, 0, 0], [3.3, 1.1]), tm));
    g.add(mesh(remap(TM.Terminal_C1, [0.9, 0.26, 0.9], [-e + 10.49 * 0.26, 0, 0], [3.3, 1.1]), tm));""",
"""    const tm = metal(0xd8c48a, 0.3), e = 3.462, sf = 0.15 / 0.45, sr = 0.18 / 0.77;
    g.add(mesh(remap(TM.Terminal1, [0.85, sf, 0.85], [e + 3.32 * sf, 0, 0], [3.3, 1.1]), tm));
    g.add(mesh(remap(TM.Terminal_B1, [0.85, sf, 0.85], [e + 3.32 * sf, 0, 0], [3.3, 1.1]), tm));
    g.add(mesh(remap(TM.Terminal_C1, [0.85, sr, 0.85], [-e + 10.49 * sr, 0, 0], [3.3, 1.1]), tm));""")

# roller bolt: through plate/bumper hole only on model chassis
rep("""        // Baut roller r 0,1 (lubang roller 0,136) menembus plate/bumper, mur di atas
        g.add(rr, mesh(new THREE.CylinderGeometry(0.1, 0.1, 2 * ht + 0.6, 12), metal(), [0, -0.2, 0]),""",
"""        // Baut roller r 0,1 (lubang roller 0,136): pada sasis model menembus lubang plate/bumper 0,25 ke bawah,
        // pada sasis versi kode (tanpa lubang) berhenti di permukaan. Mur di atas
        const dn = M ? 0.25 : 0;
        g.add(rr, mesh(new THREE.CylinderGeometry(0.1, 0.1, 2 * ht + 0.11 + dn, 12), metal(), [0, (0.09 - dn) / 2, 0]),""")

# spoiler: move after body, sit on body rear deck
a = s.index("  const SM = MODEL_GEO.slidingSpoiler?.sliding_spoiler;")
b = s.index("  // ---- Body gabungan + livery")
s = s[:a] + s[b:]
rep("""  const bad = new Set(check(cfg)""", """  // Sliding spoiler: sayap (model x = lebar, tiang di y 0...1,22, kaki tiang di z model -0,65...0,44) dibalik 180 derajat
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
    const sb = SM.boundingBox, cx = minX + sb.max.z + 0.3;
    let top = MT ? R + 0.77 : 1.75;
    for (let i = 0; i < pts.length; i += 3) if (pts[i] > cx - 0.5 && pts[i] < cx + 0.7 && pts[i + 2] > 2.3 && pts[i + 2] < 3.1) top = Math.max(top, pts[i + 1]);
    part('extra', 'Sliding Spoiler', [-5, 3, 0], g => {
      g.position.set(cx, top + 0.01 + sb.max.y, 0);
      const o = mesh(SM, mat(liv.s, { roughness:0.3 }));
      o.rotation.set(Math.PI, Math.PI / 2, 0, 'YXZ');
      g.add(o);
    });
  }

  const bad = new Set(check(cfg)""")
open(p, 'w', encoding='utf8', newline='\n').write(s)
print('ok')
