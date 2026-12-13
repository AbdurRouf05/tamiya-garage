// =====================================================================
// DATA PART (disederhanakan dari part Mini 4WD asli)
// =====================================================================

export const CATALOG = {
  chassis: { label:'Sasis', options:[
    { id:'super1', name:'Super-1 (model 3D detail)', motor:'rear', shaft:'single', stab:6, weight:23, color:0x2a2d33, model:'super1', desc:'Model 3D asli hasil ukur jangka sorong (8 part terpisah). Sasis klasik dinamo belakang. Model: reyza hadi, CC BY-NC 4.0.',
      // Titik pasang hasil ukur STL (mm, lihat HANDOFF.md) dalam satuan simulator; y relatif terhadap tinggi as.
      // gear: [z tengah, tebal] tiap gear di dalam gear cover.
      mount:{ motor:[-4.286, 0.353, -0.400], counter:[-4.827, 1.200], battery:[0.658, -0.148],
              rollers:[[8.925, 4.693], [-8.752, 3.141]], rollerY:[-0.17, 0.715],
              // Plate FRP/karbon (model plate-frp-*): asal, alas y (relatif as), tebal, skala lebar, lubang roller per
              // jenis roller [x, ±z], lubang sekrup. Dihitung dari slot plate model dan permukaan bumper sasis.
              plate:{ front:{ x:8.825, y:-0.17, sx:0.988, holes:{ a9:[8.75, 6.44], p13:[8.80, 5.90], a13:[8.80, 5.90], a19:[8.85, 5.50] } },
                      rear:{ x:-8.85, y:0.715, sx:1, holes:{ a19:[-8.85, 5.44], p13:[-8.975, 5.99], a13:[-8.975, 5.99], a9:[-9.13, 6.52] }, screws:[[-8.85, 1.90]] } },
              gear:{ pinion:[1.916, 0.462], big:[2.039, 0.326], small:[2.392, 0.381], spur:[2.419, 0.381], shaft:[1.903, 1.495] } } },
    { id:'super2', name:'Super-II', motor:'rear', shaft:'single', stab:6, weight:24, color:0x23262c, desc:'Sasis klasik dinamo belakang. Kokoh dan mudah dirakit, cocok untuk pemula.' },
    { id:'ar', name:'AR Chassis', motor:'rear', shaft:'single', stab:7, weight:23, color:0x2f3a4c, desc:'Dinamo belakang dengan lubang aerodinamis. Ganti baterai lewat bawah, praktis.' },
    { id:'vz', name:'VZ Chassis', motor:'rear', shaft:'single', stab:7, weight:21, color:0x121417, desc:'Penerus AR: lebih ringan dan lebih kaku. Pilihan populer untuk balap.' },
    { id:'fma', name:'FM-A Chassis', motor:'front', shaft:'single', stab:7, weight:24, color:0xdedede, desc:'Dinamo di DEPAN. Bobot depan berat sehingga stabil saat melompat.' },
    { id:'ma', name:'MA Chassis', motor:'mid', shaft:'double', stab:8, weight:25, color:0x4b5160, desc:'Dinamo di tengah (double shaft). Tenaga tersalur ke depan dan belakang dengan seimbang.' },
    { id:'ms', name:'MS Chassis', motor:'mid', shaft:'double', stab:8, weight:26, color:0x1b2942, desc:'Sasis modular 3 bagian dengan dinamo tengah. Sangat kaku dan stabil.' },
  ]},
  motor: { label:'Dinamo', options:[
    { id:'ttz', name:'Torque-Tuned 2', shaft:'single', spd:5, tq:9, cap:0x2e7d32, desc:'Single shaft. Torsi besar, top speed sedang. Bagus untuk lintasan menanjak.' },
    { id:'atz', name:'Atomic-Tuned 2', shaft:'single', spd:6, tq:8, cap:0x1565c0, desc:'Single shaft. Seimbang antara kecepatan dan torsi.' },
    { id:'ld',  name:'Light-Dash', shaft:'single', spd:7, tq:7, cap:0x9e9e9e, desc:'Single shaft. Ringan dan responsif.' },
    { id:'hd3', name:'Hyper-Dash 3', shaft:'single', spd:8, tq:7, cap:0xc62828, desc:'Single shaft. Dinamo balap yang cepat dan tahan lama.' },
    { id:'sd',  name:'Sprint-Dash', shaft:'single', spd:10, tq:5, cap:0xf9a825, desc:'Single shaft. Sangat kencang, boros baterai dan cepat panas.' },
    { id:'ttp', name:'Torque-Tuned 2 PRO', shaft:'double', spd:5, tq:9, cap:0x2e7d32, desc:'Double shaft untuk sasis dinamo tengah. Torsi besar.' },
    { id:'atp', name:'Atomic-Tuned 2 PRO', shaft:'double', spd:6, tq:8, cap:0x1565c0, desc:'Double shaft. Seimbang.' },
    { id:'ldp', name:'Light-Dash PRO', shaft:'double', spd:7, tq:7, cap:0x9e9e9e, desc:'Double shaft. Ringan dan responsif.' },
    { id:'hdp', name:'Hyper-Dash PRO', shaft:'double', spd:8, tq:7, cap:0xc62828, desc:'Double shaft. Dinamo balap serbaguna.' },
    { id:'mdp', name:'Mach-Dash PRO', shaft:'double', spd:9, tq:6, cap:0xf9a825, desc:'Double shaft. Salah satu dinamo PRO tercepat.' },
  ]},
  gear: { label:'Rasio Gear', options:[
    { id:'g35', name:'3.5 : 1 (Hyper Speed)', ratio:3.5, fits:['single','double'], desc:'Paling cepat, tenaga paling kecil.' },
    { id:'g37', name:'3.7 : 1 (Super Speed)', ratio:3.7, fits:['single','double'], desc:'Cepat, tenaga sedikit lebih besar.' },
    { id:'g40', name:'4 : 1 (Standar)', ratio:4.0, fits:['single','double'], desc:'Rasio bawaan. Seimbang.' },
    { id:'g42', name:'4.2 : 1', ratio:4.2, fits:['single'], desc:'Lebih bertenaga. Hanya ada untuk sasis single shaft.' },
    { id:'g50', name:'5 : 1 (Torsi)', ratio:5.0, fits:['single'], desc:'Paling bertenaga, paling lambat. Hanya untuk sasis single shaft.' },
  ]},
  wheel: { label:'Roda & Ban', options:[
    // model: velg+ban 3D. sr = skala radial (ban = r), sw = skala lebar, inner/outer = jarak muka dalam/luar dari
    // bidang tengah roda, hole = ujung lubang as dari bidang tengah (ke luar), zw = posisi roda = 3,06 + 0,04 + inner.
    { id:'small', name:'Diameter Kecil (26 mm) · velg Cyclone', r:1.75, rim:1.12, tw:1.45,
      model:'wheelCyclone', sr:1.1729, sw:1, inner:1.434, outer:0.744, hole:0.219, zw:4.534, speed:1.0, stab:1, weight:10, desc:'Akselerasi cepat dan titik berat rendah. Paling umum dipakai balap.' },
    { id:'low', name:'Low-Profile (24 mm) · velg 3-spoke', r:1.6, rim:1.22, tw:1.75,
      model:'wheel3Spoke', sr:1.0702, sw:1.0702, inner:1.0905, outer:0.728, hole:0.582, zw:4.19, speed:0.95, stab:2, weight:9, desc:'Sangat rendah dan stabil, top speed sedikit turun.' },
    { id:'large', name:'Diameter Besar (31 mm) · velg 6-spoke', r:2.1, rim:1.45, tw:1.45,
      model:'wheel6Spoke', sr:1.0244, sw:1.0244, inner:0.9465, outer:0.9465, hole:0.244, zw:4.0465, speed:1.12, stab:-1, weight:13, desc:'Top speed tinggi, tapi titik berat naik dan kurang stabil di tikungan.' },
  ]},
  roller: { label:'Roller', options:[
    { id:'p13', name:'Plastik 13 mm', r:0.65, model:'roller13mm', ms:1, stab:0, weight:2, metal:false, desc:'Roller bawaan. Ringan tapi cepat aus.' },
    { id:'a9',  name:'Aluminium 9 mm', r:0.45, model:'roller13mm', ms:0.692, stab:1, weight:3, metal:true, desc:'Kecil dan ringan, berbantalan bola (ball bearing).' },
    { id:'a13', name:'Aluminium 13 mm', r:0.65, model:'roller13mm', ms:1, stab:2, weight:4, metal:true, desc:'Berbantalan bola. Pilihan standar balap.' },
    { id:'a19', name:'Aluminium 19 mm', r:0.95, model:'roller19mm', ms:1, stab:3, weight:6, metal:true, needsPlate:true, desc:'Besar dan mantap di tikungan, tapi butuh plate lebar (FRP atau karbon).' },
  ]},
  plate: { label:'Stay / Plate Bumper', options:[
    { id:'stock', name:'Stay Bawaan (plastik)', stab:0, weight:0, desc:'Bumper plastik bawaan sasis. Tidak bisa menahan roller 19 mm.' },
    { id:'frp', name:'Plate FRP', stab:1, weight:3, desc:'Plat fiberglass yang kuat dan lebar. Bisa dipasang roller besar.' },
    { id:'carbon', name:'Plate Karbon', stab:2, weight:2, desc:'Lebih kaku dan ringan dari FRP. Upgrade terbaik untuk bumper.' },
  ]},
  battery: { label:'Baterai', options:[
    { id:'alk', name:'Alkaline AA', boost:1.0, weight:46, desc:'Baterai biasa. Tenaga turun cukup cepat.' },
    { id:'nimh', name:'Ni-MH isi ulang (mis. Neo Champ)', boost:1.08, weight:50, desc:'Tegangan stabil, tenaga tetap kencang lebih lama.' },
  ]},
  extra: { label:'Aksesori', options:[
    { id:'none', name:'Tanpa aksesori', stab:0, weight:0, desc:'Tanpa mass damper atau spoiler tambahan.' },
    { id:'damper', name:'Mass Damper Kuningan ×2', damper:true, stab:2, weight:8, desc:'Pemberat kuningan yang menggantung di bawah plate belakang. Meredam pantulan saat mendarat. Butuh plate FRP atau karbon.' },
    { id:'spoiler', name:'Sliding Spoiler', spoiler:true, stab:1, weight:3, desc:'Spoiler belakang lebar di atas bumper belakang. Menambah tekanan ke bawah sedikit.' },
    { id:'both', name:'Mass Damper ×2 + Sliding Spoiler', damper:true, spoiler:true, stab:3, weight:11, desc:'Gabungan mass damper di bawah plate belakang dan spoiler di atas bumper. Butuh plate FRP atau karbon.' },
  ]},
  body: { label:'Body', options:[
    { id:'classic', name:'Body Klasik Bersayap', mounts:['rear'], low:false, wing:true, fenders:true, weight:12,
      profile:[[-7.8,2.2],[8.2,2.2],[8.6,2.8],[5.6,3.5],[2.6,4.2],[1.2,5.0],[-2.6,5.2],[-5.2,4.4],[-7.8,4.2]], canopy:[-0.6, 5.0],
      desc:'Gaya klasik dengan sayap belakang. Dudukannya untuk sasis dinamo belakang.' },
    { id:'magnum', name:'Body Cyclone Magnum (model 3D detail)', mounts:['rear'], low:false, wing:true, fenders:true, weight:13,
      // Hasil konversi IGES -> Blender; titik asal di tengah kedua as, sudah menghadap depan (+x)
      model:'bodyMagnum', axleOrigin:true, offset:[0, 0.1], scale:[1, 1, 1.12], rotY:0, livery:true,
      profile:[[-7.8,2.1],[8.6,2.1],[8.9,2.8],[4.5,3.4],[1.0,4.5],[-3.0,4.6],[-7.8,4.6]], canopy:[-0.6, 4.5],
      desc:'Body klasik bergaya Magnum: moncong runcing, spatbor depan lebar, sayap belakang tinggi. Dirancang untuk sasis Super-1/Super-II. Model: pengguna GrabCAD (pribadi/non-komersial).' },
    { id:'wingModelS1', name:'Body Sayap Lebar · adaptasi Super-1', mounts:['rear'], low:false, wing:true, fenders:true, weight:14,
      // Dinaikkan dan diperbesar agar gear cover & dudukan dinamo Super-1 tidak menembus (diukur dengan tools/body_clearance.py)
      model:'bodyAero', offset:[-0.15, 1.3], scale:[1.05, 1.28, 1.12], rotY:Math.PI, livery:true,
      profile:[[-7.8,2.1],[8.3,2.1],[8.7,2.9],[4.0,3.6],[1.0,4.7],[-3.0,4.8],[-7.8,4.3]], canopy:[-1.0, 4.7],
      desc:'Turunan dari body model ckw8217: dudukannya dipindah agar pas di sasis dinamo belakang (Super-1, Super-II, AR, VZ) dan diberi livery stiker. Lisensi turunan tetap CC BY-SA.' },
    { id:'wingModel', name:'Body Sayap Lebar (model 3D detail)', mounts:['mid'], low:false, wing:true, fenders:true, weight:14,
      model:'bodyAero', offset:[0, 0.35], rotY:Math.PI, livery:true, // sayap model ada di +x, jadi diputar agar menghadap belakang
      profile:[[-7.8,2.1],[8.3,2.1],[8.7,2.9],[4.0,3.6],[1.0,4.7],[-3.0,4.8],[-7.8,4.3]], canopy:[-1.0, 4.7],
      desc:'Model 3D asli dengan spatbor lebar dan sayap. Dirancang untuk sasis MS (dinamo tengah). Model: ckw8217, CC BY-SA.' },
    { id:'aero', name:'Body Aero Rendah', mounts:['rear','mid'], low:true, wing:false, fenders:false, weight:10,
      profile:[[-7.8,2.1],[8.3,2.1],[8.7,2.6],[3.4,3.15],[0.6,3.9],[-2.8,4.1],[-6.0,3.5],[-7.8,3.3]], canopy:[-1.1, 3.95],
      desc:'Sangat rendah dan aerodinamis. Dudukan universal untuk sasis belakang dan tengah.' },
    { id:'frame', name:'Body Frame Tengah', mounts:['mid'], low:false, wing:true, fenders:true, weight:13,
      profile:[[-7.8,2.2],[8.1,2.2],[8.4,3.3],[4.2,3.8],[1.6,4.9],[-3.8,5.1],[-7.8,4.4]], canopy:[-1.0, 4.95],
      desc:'Desain kotak bertenaga. Dudukannya khusus sasis dinamo tengah (MA/MS).' },
    { id:'nose', name:'Body Moncong Panjang', mounts:['front'], low:false, wing:true, fenders:true, weight:12,
      profile:[[-7.8,2.2],[8.2,2.2],[8.3,3.4],[5.2,4.0],[2.2,4.9],[-3.0,4.8],[-7.8,3.4]], canopy:[-0.5, 4.85],
      desc:'Ruang depan lebar untuk dinamo depan. Khusus sasis FM.' },
  ]},
};
export const SLOT_KEYS = Object.keys(CATALOG);
export const opt = (slot, id) => CATALOG[slot].options.find(o => o.id === id);
export const pick = cfg => Object.fromEntries(SLOT_KEYS.map(k => [k, opt(k, cfg[k])]));
export const MOTOR_POS = { rear:'belakang', front:'depan', mid:'tengah' };
