"""Blender headless: dump tiap GLB di models/web dalam koordinat glTF/three.js (Y-up).
blender --background --factory-startup --python tools/integrate/bl_inspect_web.py -- out.json [nama1 nama2 ...]
Koordinat three = (bx, bz, -by)."""
import bpy, json, sys, math
from pathlib import Path
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
out_path = Path(argv[0]) if argv else Path("inspect.json")
names = argv[1:]
web = Path("models/web")
res = {}
glbs = [web / (n + ".glb") for n in names] if names else sorted(web.glob("*.glb"))
for glb in glbs:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    info = {"objects": []}
    allv = []
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        me = o.data
        M = o.matrix_world
        vs = [M @ v.co for v in me.vertices]
        tv = [(v.x, v.z, -v.y) for v in vs]
        allv += tv
        if not tv:
            continue
        mn = [min(p[i] for p in tv) for i in range(3)]
        mx = [max(p[i] for p in tv) for i in range(3)]
        rx = max(math.hypot(p[1], p[2]) for p in tv)
        ry = max(math.hypot(p[0], p[2]) for p in tv)
        rz = max(math.hypot(p[0], p[1]) for p in tv)
        mats = []
        for m in me.materials:
            if m is None:
                continue
            col = None
            if m.use_nodes:
                for n in m.node_tree.nodes:
                    if n.type == "BSDF_PRINCIPLED":
                        c = n.inputs["Base Color"].default_value
                        col = [round(c[0], 3), round(c[1], 3), round(c[2], 3)]
                        met = n.inputs["Metallic"].default_value
                        rou = n.inputs["Roughness"].default_value
                        col += [round(met, 2), round(rou, 2)]
            mats.append([m.name, col])
        info["objects"].append({
            "name": o.name, "parent": o.parent.name if o.parent else None,
            "verts": len(me.vertices), "tris": sum(len(p.vertices) - 2 for p in me.polygons),
            "min": [round(a, 4) for a in mn], "max": [round(a, 4) for a in mx],
            "rad_x": round(rx, 4), "rad_y": round(ry, 4), "rad_z": round(rz, 4), "mats": mats,
            "loc": [round(a, 4) for a in (o.location.x, o.location.z, -o.location.y)],
        })
    if allv:
        info["min"] = [round(min(p[i] for p in allv), 4) for i in range(3)]
        info["max"] = [round(max(p[i] for p in allv), 4) for i in range(3)]
    info["nodes"] = [[o.name, o.type, o.parent.name if o.parent else None] for o in bpy.data.objects]
    res[glb.stem] = info
out_path.write_text(json.dumps(res, indent=1), encoding="utf-8")
print("WROTE", out_path)
