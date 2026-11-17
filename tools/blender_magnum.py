"""Pisahkan model Cyclone Magnum (satu objek IGES) menjadi kelompok part, lalu render pratinjau
atau ekspor GLB.

blender --background --factory-startup --python tools/blender_magnum.py -- <magnum_raw.glb> render <out.png>
blender --background --factory-startup --python tools/blender_magnum.py -- <magnum_raw.glb> export <out.glb>

Kelompok ditentukan dari posisi tiap potongan lepas (satuan file asli, Z-atas setelah impor):
roda di x = 133,4 dan -73,5, garis tengah y = -348,1, tinggi as z = 171,5.

Ekspor juga menaikkan atap secara lokal (kantong ruang bebas, lihat POCKETS/SPOTS): di Super-1 gear cover,
dudukan dinamo, dan dinamo berada tepat di bawah dua saluran (parit) dek belakang Magnum yang dasarnya hanya
1,06 satuan di atas as, jadi tanpa kantong ini part menembus body ±8 mm. Periksa dengan
`python tools/body_clearance.py magnum`.
"""
import math
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
src, action, out = args[0], args[1], args[2]
WHEEL_X, MID_Y, AXLE_Z = (133.4, -73.5), -348.1, 171.5
SCALE = 80.0 / (WHEEL_X[0] - WHEEL_X[1]) * 0.1346   # jarak sumbu roda = 80 mm, lalu mm -> satuan simulator

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
ob = next(o for o in bpy.data.objects if o.type == "MESH")
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.remove_doubles(threshold=0.0001)
bpy.ops.mesh.separate(type="LOOSE")
bpy.ops.object.mode_set(mode="OBJECT")


def box(o):
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    mn = Vector([min(p[i] for p in pts) for i in range(3)])
    mx = Vector([max(p[i] for p in pts) for i in range(3)])
    return mn, mx


def classify(o):
    mn, mx = box(o)
    c, s = (mn + mx) / 2, mx - mn
    near_wheel = min(abs(c.x - wx) for wx in WHEEL_X) < 32 and abs(abs(c.y - MID_Y) - 76) < 30 and abs(c.z - AXLE_Z) < 32
    if near_wheel and max(s.x, s.z) < 62:
        return "roda"
    # Velg kiri-kanan yang tersambung as terbaca sebagai satu potongan lebar: tetap roda
    if min(abs(c.x - wx) for wx in WHEEL_X) < 32 and abs(c.z - AXLE_Z) < 32 and max(s.x, s.z) < 62:
        return "roda"
    if s.y > 90 and s.x < 10 and s.z < 10:
        return "as"
    if s.z < 40 and c.z < 180 and s.x > 250:
        return "sasis"
    if max(s) < 12:
        return "sekrup"
    if c.z < 200 and (c.x < WHEEL_X[1] - 25 or c.x > WHEEL_X[0] + 25) and max(s) < 50:
        return "roller"
    return "body"


# ---- Kantong ruang bebas (koordinat simulator relatif as: x depan, y atas, z kiri; nilai z sesudah skala body)
# Penempatan body di simulator (src/data/catalog.js id 'magnum'): naik offset 0,1 (+R), skala z 1,12.
SIM_DY, SIM_SZ = 0.1, 1.12
FLOOR = 1.06        # dasar parit dek belakang (y simulator)
# Kantong dicerminkan kiri-kanan: (x belakang, x depan, |z| dalam, |z| luar, tinggi dasar baru, landai belakang,
# landai depan, landai samping). Di dalam kantong tiap titik body diangkat ke max-halus(y, tinggi baru): parit
# terisi menjadi dek datar (fairing di atas gear), permukaan yang sudah lebih tinggi (punggung kokpit) hampir tidak
# berubah, dan karena fungsinya naik monoton tidak ada permukaan yang terlipat. Ukuran dari peta kebutuhan
# body_clearance: gear cover/counter kiri x -6,5..-3,0, |z| 1,2..2,8, puncak part 2,29; dudukan + kaleng dinamo
# kanan x -5,5..-3,0, |z| 1,5..2,7.
POCKETS = [(-6.45, -3.0, 1.2, 2.8, 2.36, 0.35, 1.3, 0.4)]
SMOOTH_IT = 30      # iterasi Laplace di area kantong
SOFT = 0.3          # kelunakan max-halus
MAX_TRIS = 75000    # batas segitiga sesudah desimasi (dulu 60000 tanpa kantong)
# Benjol kecil (x, y, |z|, naik, jari-jari xz, jari-jari y): ujung kait penahan baterai menyentuh tepi bukaan body
SPOTS = [(0.43, 0.40, 2.36, 0.16, 0.35, 0.45)]


def _ramp(t):
    t = min(max(t, 0.0), 1.0)
    return t * t * (3 - 2 * t)


def _band(v, lo, hi, f_lo, f_hi):
    return _ramp((v - lo + f_lo) / f_lo) * _ramp((hi + f_hi - v) / f_hi)


def pocket(me):
    """Haluskan area kantong (pecah sisi > 0,1 satuan) lalu dorong permukaan ke atas. me dalam koordinat Blender
    yang sudah diskalakan: x = x sim, y = -z sim / SIM_SZ, z = y sim - SIM_DY."""
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(me)

    def near(co):
        x, z, y = co.x, abs(co.y) * SIM_SZ, co.z + SIM_DY
        for x0, x1, z0, z1, h, fb, ff, fs in POCKETS:
            if x0 - fb - 0.05 < x < x1 + ff + 0.05 and z0 - fs - 0.05 < z < z1 + fs + 0.05 and y < FLOOR + 1.3 * (h - FLOOR):
                return True
        return any(math.dist((x, y, z), s[:3]) < 2 * s[4] for s in SPOTS)

    for _ in range(8):
        edges = [e for e in bm.edges if e.calc_length() > 0.1 and near((e.verts[0].co + e.verts[1].co) / 2)]
        if not edges:
            break
        bmesh.ops.subdivide_edges(bm, edges=edges, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    moved, lifted = 0, []
    for vert in bm.verts:
        x, y = vert.co.x, vert.co.z + SIM_DY
        z = abs(vert.co.y) * SIM_SZ
        dy = 0.0
        for x0, x1, z0, z1, h, fb, ff, fs in POCKETS:
            m = _band(x, x0, x1, fb, ff) * _band(z, z0, z1, fs, fs) * _ramp((y - FLOOR + 0.8) / 0.5)
            if m <= 0:
                continue
            smax = (y + h + math.sqrt((y - h) ** 2 + SOFT ** 2)) / 2   # max(y, h) yang dihaluskan, naik monoton
            dy = max(dy, m * (smax - y))
        for sx, sy, sz, a, r, ry in SPOTS:
            dy += a * math.exp(-((x - sx) ** 2 + (z - sz) ** 2) / r ** 2 - (y - sy) ** 2 / ry ** 2)
        if dy > 1e-6:
            vert.co.z += dy
            moved += 1
            if dy > 0.02:
                lifted.append(vert)
    # Haluskan tinggi titik yang terangkat (Laplace tegak, hanya naik) agar sisa dinding parit yang terjepit
    # tidak jadi kerutan
    for _ in range(SMOOTH_IT):
        new = [(v, sum(e.other_vert(v).co.z for e in v.link_edges) / max(1, len(v.link_edges))) for v in lifted]
        for v, avg in new:
            v.co.z = max(v.co.z, 0.4 * v.co.z + 0.6 * avg)   # hanya naik: celah tidak berkurang, tidak ada sobekan
    bm.to_mesh(me)
    bm.free()
    print(f"POCKET {moved} titik dinaikkan")


groups = {}
for o in [o for o in bpy.data.objects if o.type == "MESH"]:
    groups.setdefault(classify(o), []).append(o)
for g, obs in sorted(groups.items()):
    print(f"GROUP {g:7s} {len(obs):4d} potongan, {sum(len(o.data.polygons) for o in obs):7d} segitiga")

COLORS = {"body": (0.15, 0.35, 0.95), "roda": (0.1, 0.1, 0.1), "sasis": (0.9, 0.5, 0.1), "as": (0.8, 0.8, 0.8),
          "sekrup": (1, 0, 1), "roller": (0.1, 0.9, 0.3)}

if action == "render":
    for g, obs in groups.items():
        m = bpy.data.materials.new(g)
        m.diffuse_color = (*COLORS[g], 1)
        for o in obs:
            o.data.materials.clear()
            o.data.materials.append(m)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.color_type = "MATERIAL"
    scene.render.resolution_x, scene.render.resolution_y = 1200, 700
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    target = Vector((30, MID_Y, 190))
    cam.location = target + Vector((-260, -320, 230))   # dari depan-kiri-atas
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 40
    scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print("RENDER", out)
else:
    # Ekspor body saja (shell, sayap, sirip), ditempatkan di koordinat simulator
    keep = groups.get("body", [])
    for o in bpy.data.objects:
        o.select_set(o in keep)
    bpy.context.view_layer.objects.active = keep[0]
    bpy.ops.object.join()
    body = bpy.context.view_layer.objects.active
    body.name = "body"
    me = body.data
    # Pusat di tengah kedua as roda, tinggi as = 0; depan model ada di -x, simulator depan di +x
    from mathutils import Matrix
    me.transform(Matrix.Translation((-(WHEEL_X[0] + WHEEL_X[1]) / 2, -MID_Y, -AXLE_Z)))
    me.transform(Matrix.Rotation(math.pi, 4, "Z"))
    me.transform(Matrix.Scale(SCALE, 4))
    n0 = len(me.polygons)
    pocket(me)          # pada mesh penuh (segitiga lebih rapi), baru sesudahnya didesimasi
    n_pk = len(me.polygons)
    if n_pk > MAX_TRIS:
        mod = body.modifiers.new("dec", "DECIMATE")
        mod.ratio = MAX_TRIS / n_pk
        bpy.ops.object.modifier_apply(modifier="dec")
    try:
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(32))
    except AttributeError:
        pass
    # Di dalam kantong permukaan sudah dihaluskan: jangan ada sisi tajam (sisa dinding parit yang terjepit)
    sharp = me.attributes.get("sharp_edge")
    if sharp:
        cleared = 0
        for e in me.edges:
            c = (me.vertices[e.vertices[0]].co + me.vertices[e.vertices[1]].co) / 2
            x, z, y = c.x, abs(c.y) * SIM_SZ, c.z + SIM_DY
            if sharp.data[e.index].value and any(_band(x, x0, x1, fb, ff) * _band(z, z0, z1, fs, fs) > 0.3 and y < h + 0.5
                                                 for x0, x1, z0, z1, h, fb, ff, fs in POCKETS):
                sharp.data[e.index].value = False
                cleared += 1
        print(f"POCKET {cleared} sisi tajam dihapus")
    for o in list(bpy.data.objects):
        if o is not body:
            bpy.data.objects.remove(o)
    print(f"EXPORT body {n0} -> kantong {n_pk} -> {len(me.polygons)} segitiga")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_yup=True, export_apply=True,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
                              export_draco_position_quantization=14, export_draco_normal_quantization=10,
                              export_materials="NONE")
