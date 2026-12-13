p = 'src/car/build.js'; s = open(p, encoding='utf8').read()
a = s.index('  // ---- Bumper / plate + roller')
b = s.index('  // ---- Body gabungan + livery')
new = r"""  // ---- Bumper / plate + roller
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
        // Baut roller r 0,1 (lubang roller 0,136) menembus plate/bumper, mur di atas
        g.add(rr, mesh(new THREE.CylinderGeometry(0.1, 0.1, 2 * ht + 0.6, 12), metal(), [0, -0.2, 0]),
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
  const SM = MODEL_GEO.slidingSpoiler?.sliding_spoiler;
  if (X.spoiler && SM) part('extra', 'Sliding Spoiler', [-5, 3, 0], g => {
    // Model: x = lebar sayap, tiang di y 0...1,22. Dibalik 180 derajat di sumbu x agar tiang menghadap bawah,
    // lalu diputar 90 derajat: lebar sayap ke z mobil. Kaki tiang di permukaan bumper belakang.
    const [sx, sy] = MT && MT.spoiler ? [MT.spoiler[0], R + MT.spoiler[1]] : [-8.6, plate.id === 'stock' ? 1.75 : 2.04];
    g.position.set(sx, sy + SM.boundingBox.max.y, 0);
    const o = mesh(SM, mat(liv.s, { roughness:0.3 }));
    o.rotation.set(Math.PI, Math.PI / 2, 0, 'YXZ');
    g.add(o);
  });

"""
s = s[:a] + new + s[b:]
s = s.replace("export const ORDER = ['chassis', 'motor', 'gear', 'battery', 'wheel', 'plate', 'roller', 'body'];",
              "export const ORDER = ['chassis', 'motor', 'gear', 'battery', 'wheel', 'plate', 'roller', 'extra', 'body'];")
open(p, 'w', encoding='utf8', newline='\n').write(s)
print('ok')
