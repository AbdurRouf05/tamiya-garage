"""Uji tabrakan antarpart dari dump browser (dump_scene.mjs).
blender --background --factory-startup --python tools/integrate/bl_collide.py -- models/work/dump_x.bin [out.json] [minDepthMM]
Laporan: pasangan part yang permukaannya berpotongan + perkiraan kedalaman tembus (mm)."""
import sys, struct, json, math, random
from collections import defaultdict
from mathutils import Vector
from mathutils.bvhtree import BVHTree

S = 0.1359174
argv = sys.argv[sys.argv.index("--") + 1:]
src = argv[0]
out = argv[1] if len(argv) > 1 else None
min_mm = float(argv[2]) if len(argv) > 2 else 0.05
data = open(src, "rb").read()
magic, ver, count = struct.unpack_from("<III", data, 0)
off = 12
parts = defaultdict(lambda: {"v": [], "f": [], "meshes": []})
for _ in range(count):
    (ln,) = struct.unpack_from("<I", data, off); off += 4
    label = data[off:off + ln].decode("utf8"); off += ln + (4 - ln % 4) % 4
    nv, nt = struct.unpack_from("<II", data, off); off += 8
    P = struct.unpack_from("<%df" % (nv * 3), data, off); off += nv * 12
    I = struct.unpack_from("<%dI" % (nt * 3), data, off); off += nt * 12
    name, idx, slot, col, gname = (label.split("|") + ["", "", "", ""])[:5]
    pr = parts[name]
    base = len(pr["v"])
    pr["v"].extend(Vector((P[k], P[k + 1], P[k + 2])) for k in range(0, nv * 3, 3))
    pr["f"].extend((I[k] + base, I[k + 1] + base, I[k + 2] + base) for k in range(0, nt * 3, 3))
    pr["meshes"].append((int(idx), slot, col, nv, nt))
    pr["slot"] = slot

names = sorted(parts)
trees, bbs = {}, {}
for n in names:
    pr = parts[n]
    trees[n] = BVHTree.FromPolygons(pr["v"], pr["f"], all_triangles=True, epsilon=0.0)
    vs = pr["v"]
    bbs[n] = (Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs))),
              Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs))))

DIRS = [Vector((1, 0.013, 0.007)).normalized(), Vector((-0.011, 1, 0.017)).normalized(), Vector((0.009, -0.013, -1)).normalized()]
def hits(tree, o, d):
    c = 0
    o = o.copy()
    for _ in range(200):
        h = tree.ray_cast(o, d, 100.0)
        if h[0] is None:
            break
        c += 1
        o = h[0] + d * 1e-5
    return c
def inside(tree, p):
    votes = sum(hits(tree, p, d) % 2 for d in DIRS)
    return votes >= 2

def depth(A, B, region):
    """kedalaman maksimum titik A yang ada di dalam B, di sekitar daerah potong"""
    lo, hi = region
    vs = [v for v in parts[A]["v"] if lo.x <= v.x <= hi.x and lo.y <= v.y <= hi.y and lo.z <= v.z <= hi.z]
    if len(vs) > 2500:
        random.seed(1); vs = random.sample(vs, 2500)
    best, cnt = 0.0, 0
    for v in vs:
        if inside(trees[B], v):
            loc, nrm, idx, dist = trees[B].find_nearest(v)
            if dist is not None:
                cnt += 1
                if dist > best:
                    best = dist
    return best, cnt, len(vs)

res = []
for i, a in enumerate(names):
    for b in names[i + 1:]:
        (al, ah), (bl, bh) = bbs[a], bbs[b]
        if al.x > bh.x or bl.x > ah.x or al.y > bh.y or bl.y > ah.y or al.z > bh.z or bl.z > ah.z:
            continue
        ov = trees[a].overlap(trees[b])
        if not ov:
            continue
        fa = parts[a]["f"]; va = parts[a]["v"]
        pts = [va[k] for (ia, ib) in ov[:4000] for k in fa[ia]]
        lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))) - Vector((0.4, 0.4, 0.4))
        hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts))) + Vector((0.4, 0.4, 0.4))
        dab, cab, nab = depth(a, b, (lo, hi))
        dba, cba, nba = depth(b, a, (lo, hi))
        d = max(dab, dba)
        res.append({"a": a, "b": b, "pairs": len(ov), "depth_mm": round(d / S, 2), "a_in_b": [cab, nab, round(dab / S, 2)],
                    "b_in_a": [cba, nba, round(dba / S, 2)],
                    "region": [[round(x, 2) for x in lo + Vector((0.4, 0.4, 0.4))], [round(x, 2) for x in hi - Vector((0.4, 0.4, 0.4))]]})
res.sort(key=lambda r: -r["depth_mm"])
print("PARTS", len(names))
for r in res:
    flag = "!!" if r["depth_mm"] >= min_mm else "  "
    print(f'{flag} {r["depth_mm"]:6.2f} mm  tri{r["pairs"]:6d}  {r["a"]}  <->  {r["b"]}   a_in_b={r["a_in_b"]} b_in_a={r["b_in_a"]} reg={r["region"]}')
if out:
    json.dump({"parts": {n: {"slot": parts[n]["slot"], "bb": [list(bbs[n][0]), list(bbs[n][1])]} for n in names}, "hits": res}, open(out, "w"), indent=1)
