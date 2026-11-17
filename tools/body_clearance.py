"""Cek part dalam yang menembus body pada sasis Super-1, dalam satuan simulator.

python tools/body_clearance.py [naik_y] [skala_x] [skala_y] [skala_z]   body sayap (STL ms-body)
python tools/body_clearance.py magnum [file.glb]                       body Magnum (default models/web/body-magnum.glb)

Body sayap: body diubah menjadi peta ketinggian (tinggi permukaan atas per sel x-z). Titik part
dianggap menembus jika berada di bawah tapak body tetapi lebih tinggi dari permukaannya.

Body Magnum (cangkang tipis dengan sayap di atas atap, jadi peta tinggi atas tidak berlaku): uji kolom
tegak. Tiap sel x-z (0,05 satuan) menyimpan semua titik potong permukaan body; part menyimpan y min/maks
per sel. Celah per sel = (potongan body terendah di atas y min part) - y maks part; negatif = menembus.
GLB (Draco) dibaca lewat Blender sekali, lalu disimpan di models/work/<nama>_tri.npz.
"""
import struct
import subprocess
import sys
from pathlib import Path

import numpy as np

BASE = Path(__file__).resolve().parent.parent
ROOT = BASE / "models" / "source"
BLENDER = r"D:\setup\blender\blender.exe"
S = 10.8 / 79.46    # mm -> satuan simulator (jarak lubang as 79,46 mm = 10,8 satuan)
R = 1.75            # jari-jari roda kecil = tinggi as roda
# Part pelengkap Super-1 di file STL tergeser T0 dari sasis (sama dengan koreksi di super1.glb)
T0 = {"": (0, 0, 0), "-battery-retainer": (0.977, 13.96, 2.5)}
CELL = 0.25
MAGNUM = len(sys.argv) > 1 and sys.argv[1] == "magnum"
if not MAGNUM:
    lift = float(sys.argv[1]) if len(sys.argv) > 1 else 0.0
    sx, sy, sz = (float(a) for a in sys.argv[2:5]) if len(sys.argv) > 4 else (1.0, 1.0, 1.0)


def stl(path):
    data = path.read_bytes()
    n = struct.unpack("<I", data[80:84])[0]
    tri = np.frombuffer(data[84:84 + n * 50], dtype=np.dtype([("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")]))
    return tri["v"].reshape(-1, 3).astype(np.float64)


def super1(name):
    """Sama dengan transform Blender: koreksi T0, geser ke tengah lubang as, putar 90 derajat, skala, lalu ke Y-atas glTF."""
    v = stl(ROOT / "super1-printables" / f"chassis-super-1{name}.stl")
    if MAGNUM:   # uji kolom: tambah titik tengah segitiga agar muka datar yang lebar ikut terisi
        v = np.vstack([v, v.reshape(-1, 3, 3).mean(1)])
    v = v + T0.get(name, (0.977, 13.96, 0)) - [39, 68.785, 15.095]
    x, y, z = -v[:, 1] * S, v[:, 2] * S + R, -v[:, 0] * S
    return np.column_stack([x, y, z])


def cyl(cx, cy, cz, r, length, axis, n=400):
    t, a = np.random.rand(n) * length - length / 2, np.random.rand(n) * 2 * np.pi
    if axis == "z":
        return np.column_stack([cx + r * np.cos(a), cy + r * np.sin(a), cz + t])
    return np.column_stack([cx + t, cy + r * np.cos(a), cz + r * np.sin(a)])


def all_parts(n):
    # Titik pasang sama dengan mount Super-1 (dinamo FA-130: kaleng tegak 20 mm, z lokal -2,086..1,303)
    mx, my = -4.286, 0.353 + R
    return {
        "Sasis": super1(""),
        "Gear Cover": super1("-gear-cover"),
        "Dudukan Dinamo": super1("-motor-bracket"),
        "Bumper Belakang": super1("-rear-bumper"),
        "Penutup Saklar": super1("-switch-cover"),
        "Tombol Saklar": super1("-switch-on-off"),
        "Penahan Baterai": super1("-battery-retainer"),
        "Dinamo (kode)": cyl(mx, my, -0.400 - 0.392, 1.36, 3.39, "z", n),
        "Gear counter (kode)": cyl(-4.827, 1.200 + R, 2.039, 0.80, 0.33, "z", n),
        "Gear pinion (kode)": cyl(mx, my, 1.916, 0.34, 0.46, "z", n),
        "Baterai (kode)": np.vstack([cyl(0.658, -0.148 + R, z, 0.985, 6.7, "x", n) for z in (-0.985, 0.985)]),
    }


def wing():
    # Body: asal (4.5,0,0), skala, diputar 180 derajat, geser (-0.15, 0.4)
    b = stl(ROOT / "ms-body-thingiverse" / "files" / "mini_4wd_ms_chassis.stl") - [4.5, 0, 0]
    bx, by, bz = -b[:, 0] * S * sx - 0.15, b[:, 2] * S * sy + 0.4 + lift, b[:, 1] * S * sz
    ix, iz = np.floor(bx / CELL).astype(int), np.floor(bz / CELL).astype(int)
    top = {}
    for i, k, y in zip(ix, iz, by):
        if y > top.get((i, k), -1e9):
            top[(i, k)] = y
    print(f"naik={lift} skala=({sx},{sy},{sz})  body y {by.min():.2f}..{by.max():.2f}")
    worst = 0.0
    for name, p in all_parts(400).items():
        keys = zip(np.floor(p[:, 0] / CELL).astype(int), np.floor(p[:, 2] / CELL).astype(int))
        over = np.array([p[j, 1] - top[k] if k in top else -1e9 for j, k in enumerate(keys)])
        bad = over > -0.08
        worst = max(worst, over.max() + 0.08)
        if bad.any():
            q = p[bad]
            print(f"  MENEMBUS {name:22s} {bad.sum():6d} titik, maks {over.max() + 0.08:5.2f} satuan, "
                  f"x {q[:, 0].min():5.1f}..{q[:, 0].max():5.1f}  z {q[:, 2].min():5.1f}..{q[:, 2].max():5.1f}")
    print(f"KEKURANGAN TERBESAR {worst:.2f} satuan")


# ---------------------------------------------------------------- Magnum
# Penempatan body Magnum di simulator (src/data/catalog.js, id 'magnum'): titik asal di as, naik offset[1] + R, skala z 1,12
MAG_OFFSET_Y, MAG_SCALE = 0.1, (1.0, 1.0, 1.12)
MC = 0.05           # sel uji kolom (0,37 mm)
NZ = 4096           # kunci sel = ix * NZ + iz (iz digeser NZ/2)

_DUMP = r'''
import sys, bpy, numpy as np
a = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
V, T, off = [], [], 0
for o in bpy.data.objects:
    if o.type != "MESH":
        continue
    me = o.data
    me.calc_loop_triangles()
    V.append(np.array([o.matrix_world @ x.co for x in me.vertices]))
    T.append(np.array([lt.vertices[:] for lt in me.loop_triangles]) + off)
    off += len(me.vertices)
v = np.vstack(V)
np.savez(a[1], v=np.column_stack([v[:, 0], v[:, 2], -v[:, 1]]), t=np.vstack(T))   # Z-atas Blender -> Y-atas glTF
'''


def glb_tris(glb):
    cache = BASE / "models" / "work" / f"{glb.stem}_tri.npz"
    if not cache.exists() or cache.stat().st_mtime < glb.stat().st_mtime:
        script = cache.with_suffix(".dump.py")
        script.write_text(_DUMP)
        subprocess.run([BLENDER, "--background", "--factory-startup", "--python", str(script), "--", str(glb), str(cache)],
                       check=True, capture_output=True)
        script.unlink()
    d = np.load(cache)
    return d["v"].astype(np.float64), d["t"]


def keys_of(x, z):
    return np.floor(x / MC).astype(np.int64) * NZ + np.floor(z / MC).astype(np.int64) + NZ // 2


def crossings(v, t):
    """Semua titik potong permukaan body dengan garis tegak di pusat tiap sel: (kunci sel, y)."""
    A, B, C = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    lo = np.floor(np.minimum(np.minimum(A, B), C)[:, [0, 2]] / MC - 0.5).astype(np.int64)
    hi = np.floor(np.maximum(np.maximum(A, B), C)[:, [0, 2]] / MC - 0.5).astype(np.int64) + 1
    nz = hi[:, 1] - lo[:, 1] + 1
    cnt = (hi[:, 0] - lo[:, 0] + 1) * nz
    tri = np.repeat(np.arange(len(t)), cnt)
    k = np.arange(cnt.sum()) - np.repeat(np.cumsum(cnt) - cnt, cnt)
    ci, cj = lo[tri, 0] + k // nz[tri], lo[tri, 1] + k % nz[tri]
    a, b, c = A[tri], B[tri], C[tri]
    e1x, e1z, e2x, e2z = b[:, 0] - a[:, 0], b[:, 2] - a[:, 2], c[:, 0] - a[:, 0], c[:, 2] - a[:, 2]
    det = e1x * e2z - e2x * e1z
    ok = np.abs(det) > 1e-14
    det = np.where(ok, det, 1)
    qx, qz = (ci + 0.5) * MC - a[:, 0], (cj + 0.5) * MC - a[:, 2]
    u, w = (qx * e2z - e2x * qz) / det, (e1x * qz - qx * e1z) / det
    m = ok & (u >= -1e-9) & (w >= -1e-9) & (u + w <= 1 + 1e-9)
    y = a[:, 1] + u * (b[:, 1] - a[:, 1]) + w * (c[:, 1] - a[:, 1])
    return ci[m] * NZ + cj[m] + NZ // 2, y[m]


def part_columns(p):
    key = keys_of(p[:, 0], p[:, 2])
    o = np.argsort(key)
    key, y = key[o], p[o, 1]
    uk, start = np.unique(key, return_index=True)
    return uk, np.minimum.reduceat(y, start), np.maximum.reduceat(y, start)


def magnum(glb):
    v, t = glb_tris(glb)
    v = v * MAG_SCALE + [0, MAG_OFFSET_Y + R, 0]
    bk, by = crossings(v, t)
    print(f"body {glb.name}: x {v[:, 0].min():.3f}..{v[:, 0].max():.3f}  y(relatif as) {v[:, 1].min() - R:.3f}.."
          f"{v[:, 1].max() - R:.3f}  z {v[:, 2].min():.3f}..{v[:, 2].max():.3f}  ({len(t)} segitiga)")
    worst = np.inf
    for name, p in all_parts(4000).items():
        uk, pmin, pmax = part_columns(p)
        # Pasangkan tiap potongan body dengan kolom part di sel yang sama
        i = np.searchsorted(uk, bk)
        i[i == len(uk)] = 0
        hit = uk[i] == bk
        ii, yy = i[hit], by[hit]
        up = yy > pmin[ii] + 1e-6          # hanya permukaan body di atas dasar part di kolom itu
        gap = np.full(len(uk), np.inf)
        np.minimum.at(gap, ii[up], yy[up] - pmax[ii[up]])
        g = gap.min()
        worst = min(worst, g)
        bad = gap < 0
        if not np.isfinite(g):
            print(f"  {name:22s} tidak ada body di atasnya")
            continue
        j = gap.argmin()
        msg = (f"  {name:22s} celah min {g:6.3f} satuan ({g / S:6.2f} mm) di x {(uk[j] // NZ + 0.5) * MC:5.2f} "
               f"z {(uk[j] % NZ - NZ // 2 + 0.5) * MC:5.2f}")
        if bad.any():
            cx, cz = (uk[bad] // NZ + 0.5) * MC, (uk[bad] % NZ - NZ // 2 + 0.5) * MC
            msg += f"  MENEMBUS {bad.sum()} sel x {cx.min():5.2f}..{cx.max():5.2f} z {cz.min():5.2f}..{cz.max():5.2f}"
        print(msg)
    print(f"CELAH TERKECIL {worst:.3f} satuan ({worst / S:.2f} mm)  -> {'AMAN' if worst >= 0 else 'MENEMBUS'}")


if MAGNUM:
    magnum(Path(sys.argv[2]) if len(sys.argv) > 2 else BASE / "models" / "web" / "body-magnum.glb")
else:
    wing()
