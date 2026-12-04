"""F11 weighted-fan runtime smoke test using Blender's actual glTF importer.

Run with blender -b --factory-startup --python-exit-code 1 --python
source/blender-runtime-smoke.py -- INPUT.glb OUTPUT_DIRECTORY.
This is not the native S2 importer or S2 compatibility certification.
"""
import bpy
import sys
import json
import math
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion

args = sys.argv[sys.argv.index("--") + 1:]
if len(args) != 2:
    raise SystemExit("Expected GLB path and report directory")
source = Path(args[0]).resolve()
out = Path(args[1]).resolve()
out.mkdir(parents=True, exist_ok=True)
report = {"source": source.name, "engine": "Blender glTF importer + Cycles CPU", "blender": bpy.app.version_string,
          "nativeS2Tested": False, "status": "started", "gates": {}, "renders": []}

def gate(name, ok, detail):
    report["gates"][name] = {"pass": bool(ok), "detail": detail}
    if not ok:
        raise RuntimeError(name + ": " + str(detail))

def vertices(objects):
    deps = bpy.context.evaluated_depsgraph_get()
    result = []
    for obj in objects:
        ev = obj.evaluated_get(deps)
        mesh = ev.to_mesh()
        try:
            result.extend(ev.matrix_world @ v.co for v in mesh.vertices)
        finally:
            ev.to_mesh_clear()
    return result

def bbox(points):
    return (Vector(tuple(min(p[i] for p in points) for i in range(3))),
            Vector(tuple(max(p[i] for p in points) for i in range(3))))

def finite(points):
    return all(math.isfinite(x) for p in points for x in p)

def aim(obj, target, up):
    z = (obj.location - target).normalized()
    x = up.cross(z).normalized()
    y = z.cross(x).normalized()
    obj.rotation_euler = Matrix((x, y, z)).transposed().to_euler()

try:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    status = bpy.ops.import_scene.gltf(filepath=str(source))
    gate("import", "FINISHED" in status, sorted(status))
    scene = bpy.context.scene
    all_meshes = [o for o in scene.objects if o.type == "MESH"]
    rigs = [o for o in scene.objects if o.type == "ARMATURE"]
    # Blender may create bone custom-shape meshes for display. Only explicitly
    # referenced, non-skinned custom shapes may be excluded; unexpected objects
    # remain a hard failure, rather than silently relaxing the triangle budget.
    shape_ids = {b.custom_shape.as_pointer() for rig in rigs for b in rig.pose.bones
                 if b.custom_shape is not None}
    def is_bound(obj):
        return any(m.type == "ARMATURE" and m.object in rigs for m in obj.modifiers)
    def mesh_info(obj):
        obj.data.calc_loop_triangles()
        return {"name": obj.name, "triangles": len(obj.data.loop_triangles),
                "vertices": len(obj.data.vertices), "customShape": obj.as_pointer() in shape_ids,
                "skinBound": is_bound(obj), "hideRender": obj.hide_render,
                "collections": [c.name for c in obj.users_collection],
                "modifiers": [{"type": m.type, "target": m.object.name if m.type == "ARMATURE" and m.object else None}
                              for m in obj.modifiers]}
    report["importedMeshInventory"] = [mesh_info(o) for o in all_meshes]
    gate("single_armature", len(rigs) == 1, [o.name for o in rigs])
    rig = rigs[0]
    helpers = [o for o in all_meshes if o.as_pointer() in shape_ids and not is_bound(o)]
    meshes = [o for o in all_meshes if is_bound(o)]
    unexpected = [o for o in all_meshes if o not in helpers and o not in meshes]
    for o in helpers:
        o.hide_render = True
    triangles = sum(len(o.data.loop_triangles) for o in meshes)
    report["triangleAccounting"] = {"all": sum(len(o.data.loop_triangles) for o in all_meshes),
                                    "skinBound": triangles,
                                    "customShapes": sum(len(o.data.loop_triangles) for o in helpers),
                                    "unexpected": sum(len(o.data.loop_triangles) for o in unexpected)}
    gate("no_unclassified_meshes", not unexpected, [o.name for o in unexpected])
    gate("triangle_budget", triangles == 2100, report["triangleAccounting"])
    bones = list(rig.data.bones)
    gate("bone_count", len(bones) >= 63, {"imported": len(bones), "source": 63})
    gate("skin_binding", bool(meshes), {"bound": [o.name for o in meshes],
                                       "excludedCustomShapes": [o.name for o in helpers]})
    mats = {m for o in meshes for m in o.data.materials if m is not None}
    images = {node.image for m in mats if m.use_nodes for node in m.node_tree.nodes
              if node.type == "TEX_IMAGE" and node.image is not None}
    image_info = [{"name": im.name, "size": list(im.size), "packed": bool(im.packed_file)} for im in images]
    gate("materials", len(mats) >= 2, sorted(m.name for m in mats))
    gate("embedded_texture_decode", len(images) >= 3 and all(im.size[0] > 0 and im.size[1] > 0 and im.has_data for im in images), image_info)
    gate("uv_layers", all(len(o.data.uv_layers) > 0 for o in meshes), {o.name: len(o.data.uv_layers) for o in meshes})

    bpy.context.view_layer.update()
    before = vertices(meshes)
    gate("evaluated_vertices", len(before) > 0 and finite(before), len(before))
    lo, hi = bbox(before)
    dims = hi - lo
    center = (lo + hi) / 2
    height = max(dims)
    gate("nonzero_bounds", height > 0 and min(dims) > 0, list(dims))
    report["bounds"] = {"min": list(lo), "max": list(hi)}
    # The model may have authored Z-up coordinates despite the glTF Y-up convention.
    # Determine the camera up direction from the evaluated character bounds.
    axes = [Vector((1,0,0)), Vector((0,1,0)), Vector((0,0,1))]
    vertical = max(range(3), key=lambda i: dims[i])
    depth = min((i for i in range(3) if i != vertical), key=lambda i: dims[i])
    up = axes[vertical]
    front = axes[depth]
    side = up.cross(front).normalized()
    report["cameraAxes"] = {"up": list(up), "viewA": list(front), "viewB": list(-front)}

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 480
    scene.render.resolution_y = 480
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.film_transparent = True
    world = bpy.data.worlds.new("F11 smoke world")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes.get("Background").inputs["Strength"].default_value = 0.45
    scene.view_settings.view_transform = "Standard"

    cam_data = bpy.data.cameras.new("F11 camera")
    cam = bpy.data.objects.new("F11 camera", cam_data)
    scene.collection.objects.link(cam)
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = height * 1.24
    scene.camera = cam
    for label, vec, power in [("key", front + side + up, 450), ("fill", -front + side + up*0.5, 260),
                              ("rim", -side - front + up, 350), ("back fill", -front - side, 180)]:
        light_data = bpy.data.lights.new(label, "AREA")
        light_data.energy = power * height**2
        light_data.shape = "DISK"
        light_data.size = height
        light = bpy.data.objects.new(label, light_data)
        scene.collection.objects.link(light)
        light.location = center + vec.normalized() * height * 2.4
        aim(light, center, up)

    def render(label, direction):
        cam.location = center + direction.normalized() * height * 3.5
        aim(cam, center, up)
        path = out / (label + ".png")
        scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        image = bpy.data.images.load(str(path), check_existing=False)
        try:
            pixels = image.pixels[:]
            alpha = pixels[3::4]
            covered = sum(x > 0.05 for x in alpha)
            gate("render_" + label, covered > 100 and covered < len(alpha)*0.95,
                 {"foregroundPixels": covered, "totalPixels": len(alpha), "bytes": path.stat().st_size})
            report["renders"].append(path.name)
        finally:
            bpy.data.images.remove(image)

    render("rest-view-a", front)
    render("rest-view-b", -front)
    render("rest-oblique", front + side*0.7 + up*0.12)

    # Test the importer-created skin in an actual evaluated articulated pose.
    # Prefer named knee/thigh/spine bones; do not assume node order equals Blender bone order.
    choices = [b for b in rig.pose.bones if any(s in b.name.lower() for s in ("thigh", "calf", "knee", "spine", "upperleg", "lowerleg"))]
    if not choices:
        choices = [b for b in rig.pose.bones if b.parent and b.bone.use_deform and "head" not in b.name.lower()]
    gate("pose_bone_available", bool(choices), [b.name for b in choices[:12]])
    bone = choices[0]
    bone.rotation_mode = "QUATERNION"
    original_rotation = bone.rotation_quaternion.copy()
    bone.rotation_quaternion = original_rotation @ Quaternion((1,0,0), math.radians(15))
    bpy.context.view_layer.update()
    after = vertices(meshes)
    gate("posed_vertices_finite", len(before) == len(after) and finite(after), len(after))
    movement = max((a-b).length for a,b in zip(after,before))
    gate("skin_responds_to_pose", movement > height*1e-5 and movement < height*2,
         {"bone": bone.name, "degrees": 15, "maxDisplacement": movement})
    render("posed-oblique", front + side*0.7 + up*0.12)
    bone.rotation_quaternion = original_rotation
    bpy.context.view_layer.update()
    restored = vertices(meshes)
    error = max((a-b).length for a,b in zip(restored,before))
    gate("pose_restored", error < height*1e-5, error)
    report["status"] = "passed"
except Exception as exc:
    report["status"] = "failed"
    report["error"] = str(exc)
    raise
finally:
    (out / "runtime-smoke.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
