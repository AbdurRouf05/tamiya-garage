# Serah-terima: Garasi Mini 4WD (status 1 Nov 2026)

## Ringkas
Simulator rakit mini 4WD (Three.js r160 dari CDN). `index.html` hanya kerangka (markup, importmap, tag script model);
kode game ada di modul ES `src/`. Ada mode Garasi/Studio/Lintasan, aturan kompatibilitas part, exploded view + rakit
manual per part, kemudi WASD + drift di Studio, balap dengan 4 kamera, UI bisa disembunyikan (tombol ×, menu "UI", tombol H).
Buka: klik dua kali `mulai.bat` (perlu Python 3), atau `python tools/integrate/dev_server.py 8765` lalu buka
`localhost:8765/?debug`. Membuka `index.html` langsung (file://) tidak jalan karena browser memblokir modul ES (muncul
pesan petunjuk). `?debug` memunculkan `window.__g` = {THREE, renderer, scene, camera, controls, car, parts, MODEL_GEO,
buildCar, state}.

## Struktur
- `src/` (27 modul ES; urutan import di `main.js` = urutan lapis, tanpa siklus import):
  - `data/`: `catalog.js` (CATALOG part, `mount` = titik pasang sasis, SLOT_KEYS, opt/pick), `rules.js` (check, stats),
    `presets.js`.
  - `state.js`: state yang diubah lintas modul (`state.config`, `livery`, `presetIdx`, `mode`, `selected`, `motorOn`,
    `camGoal`, `floorHidden`, …) + simpan/muat localStorage. Import ES hanya-baca, jadi variabel yang di-assign dari
    modul lain wajib lewat `state`.
  - `core/`: `scene.js` (renderer, kamera, controls, GROUND), `textures.js` (tekstur kanvas/livery), `geometry.js`
    (helper mesh/material/gear), `models.js` (GLB base64 → `MODEL_GEO`).
  - `world/`: `garage.js` (meja, alat), `studio.js`, `track.js` (`TR`, `trackAt`).
  - `car/build.js`: `buildCar`, `parts`, `car`, titik pasang `MT`.
  - `audio/sound.js` (dinamo, decit, blip). `game/`: `env`, `fx`, `camera`, `race`, `drive`, `modes`, `loop` (`frame`).
  - `ui/`: `dom` ($ + tombol), `toast`, `panel` (panel slot), `callouts` (catatan part), `interaction` (klik pilih part,
    rakit manual), `visibility` (menu UI, tombol H). Ditambah `style.css`.
- `models/source/*` = file asli (JANGAN diubah). `models/archives/*.zip` = unduhan asli. Katalog, lisensi, dan perintah
  konversi ulang super1.glb: `models/README.md`. Katalog model baru: `HANDOFF_3D_ASSETS.md`.
- `models/web/*.glb` + `*.js` (GLB Draco base64 yang mengisi `window.MODELS`, dimuat lewat `<script>` di index.html).
  22 model dimuat ke `MODEL_GEO` (`gear-set.js` tidak). Yang dipakai `buildCar` baru super1, body-aero, body-magnum, fa130.
- `models/work/` = hasil konversi mentah (magnum_raw.glb, fa130_raw.glb) dan dump uji tabrakan.
- `tools/` = skrip konversi dan ukur. Yang penting: `blender_convert.py` (STL→GLB; koreksi per part
  `"file|nama|target|dx,dy,dz;rx,ry,rz;px,py,pz"` dalam mm), `cad_to_glb.py`, `blender_magnum.py`, `blender_fa130.py`,
  `body_clearance.py` (body sayap vs part, sudah memakai pemetaan + titik pasang baru), `glb_to_js.py`.
- `tools/fit_wip/rear_bumper/`: `stlio.py` (baca STL + cache .npy di `cache/`, di-ignore git), `slicer.py` (potongan bidang,
  lingkaran), `voxel.py`, `check_fit.py [part] dx dy dz [h] [lawan]` (overlap/kontak part vs sasis atau part lain).
  `tools/fit_wip/assembly/`: `fit_all.py` (uji T0 + pencarian FFT semua part), `gear_free.py` (ruang bebas tiap poros gear).
  Skrip lama di `tools/fit_wip/<topik>/` lain masih memakai path `D:\coding\tamiya-garage` dan pemetaan lama.
- `tools/integrate/`: `dev_server.py` (server statis tanpa cache, MIME .js benar, `POST /dump`), `dump_scene.mjs`,
  `bl_collide.py`. Uji tembus antar part: buka `/?debug`, di konsol
  `const m = await import('/tools/integrate/dump_scene.mjs'); await m.dump('x')` → `models/work/dump_x.bin`, lalu
  `blender --background --factory-startup --python tools/integrate/bl_collide.py -- models/work/dump_x.bin out.json 0.05`.
- Blender: `D:\setup\blender\blender.exe --background --factory-startup --python <skrip> -- <arg>`.

## Fakta ukur (wajib dipakai; diukur ulang 24 Okt, fakta lama Y=30/110 SALAH)
- Sasis Super-1 (mm, Z atas): depan = Y kecil. **Lubang as Y=29,055 (depan) & Y=108,515 (belakang), Z=15,095**
  (lubang r 2,1 di dinding X≈18,3–19,3 & 58,8–59,7; ceruk bearing r 2,95 di sisi luar). Jarak sumbu 79,46 mm. Garis tengah X=39.
- Pemetaan ke simulator: s = 10,8/79,46 = 0,135917, R = jari-jari roda: `x=-(Y-68,785)s`, `y=(Z-15,095)s+R`, `z=-(X-39)s`.
  super1.glb diekspor dengan titik asal (39; 68,785; 15,095), jadi kedua lubang as tepat di x=±5,4 (as roda).
- **Semua part pelengkap STL berada di rangka rakitan yang tergeser T0 = (+0,977; +13,96; 0) mm dari sasis** (pembuatnya
  hanya memindahkan sasis ke titik nol XY). Bukti: lubang sekrup bumper (41,41; 97,87)+T0 = lubang lantai sasis (42,39; 111,83);
  bearing Ø5,9 + T0 tepat di ceruknya; overlap voxel ke sasis turun 383/72/21/42/6 → ≤ 4 mm³ (bumper/dudukan/penutup
  saklar/tombol/penahan); pencarian FFT ±2,5 mm memilih tepat T0 untuk gear cover dan bearing. Sisa overlap kecil ada di klip.
- Titik pasang (mm, sesudah T0):
  - Sumbu dinamo (Y 100,32; Z 17,69), cincin dudukan r dalam 10,05. Muka dalam dinding dudukan sisi gear X 32,357
    (lubang bushing Z 14,5–21). Kaleng berdiri: sisi 20 mm tegak, sisi datar menghadap depan/belakang, nyaris menyentuh as.
  - Poros counter Ø1,5 (Y 104,30; Z 23,92), dari boss gear cover X≈19,5 sampai lubang dudukan X≈30,5. As belakang = poros spur.
  - Bay baterai: lantai atas Z 6,76, dinding depan Y 36,97, belakang Y 90,92 (dinding depan dudukan). AA duduk di lantai:
    pusat Z 14,01, Y 63,945, X 31,75/46,25.
  - Tali penahan baterai di T0 ada di Z 18,795–19,295 (memotong baterai 2,5 mm), jadi dipasang di T0 + (0; 0; 2,5).
  - Lubang roller: depan (X 4,47/73,56; Y 3,12) & cadangan (X 2,0/76,02; Y 6,26) r 1; bumper belakang (X 15,89/62,15; Y 133,18) r 2,75.
- Model FA-130 (`models/web/fa130.glb`, skala 0,1346): **poros keluaran + boss di +z**, tutup belakang + tab terminal di −z;
  kaleng z −2,086…+1,303; lebar 20 mm di x, sisi datar 15 mm di y (tab sampai y 1,22).

### Ukuran model di simulator (satuan sim, relatif as; bbox dari `MODEL_GEO`)
- Sasis super1 x −7,219…9,348, y −1,488…0,594, z ±5,30. Bay baterai x −3,008…~5,4, lantai y −1,13, dinding z ±2,133;
  `MT.battery` [0,658; −0,148], r 0,985, panjang 6,7.
- gear_cover x −6,888…−2,607, y 0…2,151, z 1,169…2,898 · motor_bracket x −6,644…−2,940, y −1,505…2,287 ·
  rear_bumper x −10,886…−5,115, y −1,337…0,769, z ±3,73 · switch_cover x 4,257…6,460 ·
  battery_retainer x −0,448…0,639, y 0,163…0,911, z ±2,36 · wheel_bearing x 4,999…5,801, z −3,060…−2,821.
- Body sayap x ±9,89, y 0…5,432, z ±6,018; body Magnum x −9,343…8,548, y −0,620…3,466, z ±5,02.
- fa130 x ±1,36, y −1,029…1,219, z ±2,563; fa130-pro z ±2,700.
- Roda: cyclone velg r 1,206, ban r 1,492, lebar y ±0,746; 3-spoke ban r 1,495, velg r 1,427; 6-spoke velg r 1,662, ban r 2,05.
- Roller 9/13/19 mm r 0,611/0,883/1,291 (13 mm tebal z ±0,163). Plate depan x ±7,0, y −0,816…0,883, z ±0,102; plate belakang x ±7,068.
- As roda r 0,136, y ±4,349; propeller x ±5,199, r 0,245; pinion r 0,271 (model tanpa gigi), counter r 0,741, spur r 0,70.
- Baterai AA x ±3,276, r 0,965; mass damper beban r 0,578, tiang r 0,299; sliding spoiler x ±5,964, y 0…1,223, z ±1,324;
  rc-tt01 x ±7, y −1,8…10,8.
- Roller stok Super-1 (sudah dipakai di `mount`): depan (8,925; ±4,693) mulai y R − 0,17; belakang (−8,752; ±3,141) mulai y R + 0,715.

Rencana pasang (sudah dihitung, BELUM diterapkan di kode):
- Roda: z_w = 3,06 + 0,04 + inner; setengah panjang as = clamp(4,349; hubFace + 0,64; z_w + hole − 0,06).
  Skala radial / inner / outer / hole / z_w: cyclone 1,1729 / 1,434 / 0,744 / 0,219 / 4,534 · 3-spoke 1,0702 / 1,0905 /
  0,728 / 0,582 / 4,19 · 6-spoke 1,0244 / 0,9465 / 0,9465 / 0,244 / 4,0465 (lubang bor r < 0,14 diperbesar ke 0,145).
- Plate depan: asal x 8,825, y R − 0,17…R + 0,034, skala X 0,988; roller a9 (8,75; ±6,44), a13/p13 (8,80; ±5,90), a19 (8,85; ±5,50).
- Plate belakang: asal x −8,85, y R + 0,715…R + 0,919, sekrup (−8,85; ±1,90); roller a19 (−8,85; ±5,44),
  a13 (−8,975; ±5,99), a9 (−9,13; ±6,52).
- Belum dihitung: fase gigi gear, fa130-pro sebagai motor tengah, body versi kode berongga, mass damper/spoiler, TT-01 sebagai pajangan.

## Selesai 1 Nov
1. `de8c768`: 18 model web baru dimuat ke `MODEL_GEO` (belum dipasang), hook debug, alat uji tabrakan `tools/integrate/`.
2. `d129dfc`: refactor modular. `index.html` 1.938 → 91 baris; 27 modul ES (1.911 baris) + `style.css` di `src/`, tanpa
   siklus import, lulus `node --check`. Diuji di browser dan dibandingkan dengan versi satu file: preset, exploded view,
   rakit manual, rakit ulang, dinamo, warna, putar, 6 POV, catatan, Studio (WASD/drift/V/R), Lintasan (balap, 4 kamera),
   menu UI + tombol H, klik pilih part dengan mouse. Konsol bersih.
3. Rujukan di `models/README.md`, `HANDOFF_3D_ASSETS.md` §6, `tools/glb_to_js.py`, `dump_scene.mjs` disesuaikan.

## Selesai 24 Okt
1. Masalah lama no. 1: super1.glb dikonversi ulang, semua part pelengkap di posisi rakit (T0), titik asal & skala baru.
2. No. 2 & 6: gear di poros aslinya di dalam gear cover (pinion di poros dinamo, counter dua tingkat, spur di as; jari-jari
   saling bertaut, rasio diatur lewat pembagian counter kecil : spur). "Bundaran melayang" = cakram warna dinamo yang dulu
   ditaruh di ujung poros karena model FA-130 dibalik (poros mengarah menjauhi gear). Sekarang tidak dibalik; untuk sasis
   versi kode poros juga kini mengarah ke gear.
3. No. 3: baterai duduk di lantai bay (dasar y 0,617 > dasar sasis 0,262), di antara dinding bay, tali penahan di atasnya.
4. Roller Super-1 di lubang terukur (rumus lama berbasis bbox akan menaruh roller belakang 2 satuan di belakang lubangnya).
5. Titik pasang ada di `mount` pada entri sasis `super1` (`src/data/catalog.js`), dipakai lewat `MT` di `buildCar`
   (`src/car/build.js`).
6. Verifikasi: <diisi setelah workflow verifikasi selesai>

## Masalah terbuka
Permintaan user yang belum dikerjakan (urut prioritas, satu per sesi):
1. Pasang semua model baru tanpa saling tabrak/tembus: roda 3 jenis, roller, plate FRP, as roda, propeller, gear (fase
   gigi), baterai AA, terminal, mass damper, sliding spoiler, fa130-pro (motor tengah), rc-tt01 (pajangan). Pakai angka
   "Ukuran model di simulator" di atas, lalu cek dengan alat `tools/integrate/`.
2. Suara dinamo yang lebih enak didengar (`src/audio/sound.js`).
3. Upgrade lintasan (`src/world/track.js`, `src/game/race.js`).

Masalah lama:
4. Body Magnum: atap sisi kiri belakang terlalu rendah. Gear cover dan dudukan dinamo menembus ±8–9 mm
   (x −2,7…−4,8; z 1,7–2,0), sama besarnya dengan sebelum koreksi (uji peta tinggi body di browser). Body sayap aman
   (`python tools/body_clearance.py 0.9 1.05 1.28 1.12` → 0,00). → naikkan/potong body Magnum lokal.
5. Plate FRP: kalau tidak muat tanpa dipaksa, jangan dipakai. Plate belakang sekarang ada di lubang roller bumper; cek tabrakan dengan bumper.
6. Survei aset: `models/source/racing-grabcad/Mini 4WD Racing.stp` (model lengkap) belum dikonversi per part.
7. Kecil: model FA-130 masih skala 0,1346 (1 % lebih kecil dari sasis); tabung kait penahan baterai bersinggungan
   0,5 mm dengan bibir dinding; struktur dalam gear cover (rusuk) tidak mencerminkan gear asli, jadi gear menembus rusuk
   dalam (tak terlihat saat cover terpasang).
8. POV Bawah: listener 'change' controls (`src/game/camera.js`) mereset `state.floorHidden` saat kamera masih turun dari
   atas (y > 0,5), jadi lantai tidak pernah tersembunyi. Sudah begitu di versi satu file. Usul: lewati reset selama
   `state.camGoal` masih ada.

## Cara kerja hemat token (penting, kuota user terbatas)
- Kerjakan SATU masalah per sesi; workflow/agen paralel hanya kalau diminta (sesi 24 Okt: 2 agen verifikasi, atas permintaan).
- Hindari screenshot berulang; cek dengan angka (`window.__g`, skrip Python) dulu.
- Mesh gear cover tidak rapat: voxel paritas sinar Z memberi isi palsu; pakai potongan bidang / jarak ke permukaan.
- `.gitignore` mengabaikan folder bernama `build/`, `lib/`, `parts/`, `dist/`, `env/`, `downloads/`, `var/`, `wheels/`,
  `eggs/` di mana pun: jangan pakai nama itu di `src/`. Sebelum commit: `git status --short --ignored src`.
- Cek sintaks modul cepat: salin ke `.mjs` lalu `node --check` (Node v24 terpasang).
- User berbahasa Indonesia.
