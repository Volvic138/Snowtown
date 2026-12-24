import bpy, math, random
from mathutils import Vector

random.seed(42)

# Startszene leeren (Standard-Wuerfel, -Kamera, -Licht entfernen)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------
def make_mat(name, color, rough=0.55, metallic=0.0, emit=None, emit_strength=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, alpha)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*color, alpha)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metallic
    if emit is not None:
        p.inputs["Emission Color"].default_value = (*emit, 1)
        p.inputs["Emission Strength"].default_value = emit_strength
    if alpha < 1.0:
        p.inputs["Alpha"].default_value = alpha
        m.surface_render_method = 'DITHERED'
    return m

def smooth(obj):
    if obj.type == 'MESH':
        for poly in obj.data.polygons:
            poly.use_smooth = True
    return obj

def sphere(name, loc, scale, material, seg=32, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    if material:
        o.data.materials.append(material)
    return smooth(o)

def box(name, loc, scale, material, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=2, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    if material:
        o.data.materials.append(material)
    if bevel > 0:
        b = o.modifiers.new("Bevel", 'BEVEL')
        b.width = bevel
        b.segments = 3
        o.modifiers.new("WeightedNormals", 'WEIGHTED_NORMAL')
        smooth(o)
    return o

def cone(name, loc, r1, r2, depth, material, rot=None):
    bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=r1, radius2=r2, depth=depth, location=loc)
    o = bpy.context.object
    o.name = name
    if rot is not None:
        o.rotation_euler = rot
    if material:
        o.data.materials.append(material)
    return smooth(o)

def cyl_between(name, a, b, radius, material, vertices=16):
    a, b = Vector(a), Vector(b)
    mid = (a + b) / 2
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=d.length, location=mid)
    o = bpy.context.object
    o.name = name
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    if material:
        o.data.materials.append(material)
    return smooth(o)

def capsule(name, a, b, radius, material, caprad=None):
    a, b = Vector(a), Vector(b)
    o = cyl_between(name, a, b, radius, material)
    cr = radius if caprad is None else caprad
    sphere(name + "_capA", a, (cr, cr, cr), material, 16, 8)
    sphere(name + "_capB", b, (cr, cr, cr), material, 16, 8)
    return o

def tube(name, points, radius, material, bezier=True):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.resolution_u = 16
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    if bezier:
        sp = cu.splines.new('BEZIER')
        sp.bezier_points.add(len(points) - 1)
        for bp, co in zip(sp.bezier_points, points):
            bp.co = co
            bp.handle_left_type = 'AUTO'
            bp.handle_right_type = 'AUTO'
    else:
        sp = cu.splines.new('POLY')
        sp.points.add(len(points) - 1)
        for p, co in zip(sp.points, points):
            p.co = (*co, 1)
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(material)
    return o

def torus(name, loc, major, minor, material, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor,
                                     major_segments=32, minor_segments=12, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    if material:
        o.data.materials.append(material)
    return smooth(o)

# Outlines (inverted hull)
outline_mat = bpy.data.materials.new("Comic Outline")
outline_mat.use_nodes = True
nt = outline_mat.node_tree
nt.nodes.clear()
geo = nt.nodes.new('ShaderNodeNewGeometry')
transp = nt.nodes.new('ShaderNodeBsdfTransparent')
black = nt.nodes.new('ShaderNodeBsdfDiffuse')
black.inputs['Color'].default_value = (0.01, 0.01, 0.02, 1)
mix = nt.nodes.new('ShaderNodeMixShader')
out = nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(geo.outputs['Backfacing'], mix.inputs[0])
nt.links.new(transp.outputs[0], mix.inputs[1])
nt.links.new(black.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], out.inputs['Surface'])

outlined = []
def outline(obj, thickness=1.035):
    # Inverted-hull outlines render incorrectly in this scene (black faces),
    # so the comic look comes from bold colors and clean shapes instead.
    return obj

# -----------------------------------------------------------------------------
# Materials
# -----------------------------------------------------------------------------
PINK      = make_mat("Axolotl Pink", (0.95, 0.42, 0.50), 0.62)
PINK_LITE = make_mat("Snout Light", (1.0, 0.62, 0.62), 0.65)
GILL      = make_mat("Gill Coral", (1.0, 0.42, 0.50), 0.55)
GILL_TIP  = make_mat("Gill Tips", (1.0, 0.24, 0.38), 0.5)
FIN       = make_mat("Tail Fin", (1.0, 0.55, 0.55), 0.6, alpha=0.85)
SUIT      = make_mat("Suit White", (0.92, 0.95, 0.98), 0.45)
SUIT_SHADE= make_mat("Suit Shade", (0.72, 0.80, 0.88), 0.5)
ORANGE    = make_mat("Suit Orange", (1.0, 0.42, 0.10), 0.45)
DARK      = make_mat("Dark Rubber", (0.10, 0.12, 0.16), 0.65)
METAL     = make_mat("Metal", (0.62, 0.68, 0.75), 0.3, metallic=0.8)
GLASS     = make_mat("Visor Glass", (0.65, 0.88, 1.0), 0.05)
SHADES    = make_mat("Shades", (0.005, 0.005, 0.01), 0.45)
GLINT     = make_mat("Glint", (1, 1, 1), 0.2, emit=(1, 1, 1), emit_strength=0.6)
FLAME     = make_mat("Flame", (0.35, 0.8, 1.0), 0.3, emit=(0.2, 0.75, 1.0), emit_strength=4.0)
FLAME_CORE= make_mat("Flame Core", (1, 1, 0.9), 0.2, emit=(1, 1, 0.75), emit_strength=8.0)
SPARK     = make_mat("Sparks", (1, 0.8, 0.2), 0.3, emit=(1, 0.65, 0.1), emit_strength=6.0)
BLUSH     = make_mat("Blush", (1.0, 0.45, 0.52), 0.7)
PANEL     = make_mat("Panel", (0.15, 0.2, 0.28), 0.5)
LED       = make_mat("LED", (0.2, 1, 0.5), 0.3, emit=(0.1, 1, 0.4), emit_strength=3)

# Helmet bubble: transparent with a subtle glossy reflection at the edges
gnt = GLASS.node_tree
gnt.nodes.clear()
gout = gnt.nodes.new('ShaderNodeOutputMaterial')
gtrans = gnt.nodes.new('ShaderNodeBsdfTransparent')
gtrans.inputs['Color'].default_value = (0.88, 0.96, 1.0, 1)
ggloss = gnt.nodes.new('ShaderNodeBsdfGlossy')
ggloss.inputs['Color'].default_value = (0.9, 0.97, 1.0, 1)
ggloss.inputs['Roughness'].default_value = 0.08
glayer = gnt.nodes.new('ShaderNodeLayerWeight')
glayer.inputs['Blend'].default_value = 0.25
ginv = gnt.nodes.new('ShaderNodeMath'); ginv.operation = 'SUBTRACT'; ginv.inputs[0].default_value = 1.0
gmult = gnt.nodes.new('ShaderNodeMath'); gmult.operation = 'MULTIPLY'; gmult.inputs[1].default_value = 0.25
gmix = gnt.nodes.new('ShaderNodeMixShader')
gnt.links.new(glayer.outputs['Facing'], ginv.inputs[1])
gnt.links.new(ginv.outputs[0], gmult.inputs[0])
gnt.links.new(gmult.outputs[0], gmix.inputs[0])
gnt.links.new(gtrans.outputs[0], gmix.inputs[1])
gnt.links.new(ggloss.outputs[0], gmix.inputs[2])
gnt.links.new(gmix.outputs[0], gout.inputs['Surface'])

# -----------------------------------------------------------------------------
# Root (pose applied at the end)
# -----------------------------------------------------------------------------
root = bpy.data.objects.new("AXOLOTL_ASTRONAUT", None)
bpy.context.collection.objects.link(root)

def parent(o):
    o.parent = root
    return o

# -----------------------------------------------------------------------------
# Body / suit
# -----------------------------------------------------------------------------
torso = parent(sphere("Torso", (0, 0, 1.65), (0.82, 0.62, 0.98), SUIT))
outline(torso, 1.035)
hips = parent(sphere("Hips", (0, 0, 0.82), (0.70, 0.56, 0.48), SUIT))
outline(hips, 1.035)

# Chest panel
parent(box("ChestPlate", (0, -0.56, 1.78), (0.55, 0.10, 0.60), ORANGE, 0.06))
panel = parent(box("ControlPanel", (0, -0.66, 1.72), (0.32, 0.06, 0.24), PANEL, 0.03))
for i, col in enumerate([LED, SPARK, FLAME]):
    parent(sphere("LED%d" % i, (-0.16 + i * 0.16, -0.72, 1.75), (0.045, 0.03, 0.045), col, 12, 8))

# Backpack
pack = parent(box("Backpack", (0, 0.62, 1.72), (0.60, 0.28, 0.78), SUIT, 0.12))
outline(pack, 1.025)
parent(box("PackStripe", (0, 0.91, 1.72), (0.42, 0.03, 0.66), ORANGE, 0.02))
for sx in (-0.42, 0.42):
    parent(cyl_between("Tank_%s" % sx, (sx, 0.62, 1.25), (sx, 0.62, 2.1), 0.15, METAL))
    parent(sphere("TankTop_%s" % sx, (sx, 0.62, 2.1), (0.16, 0.16, 0.10), ORANGE, 16, 8))

# Hoses from pack to helmet
parent(tube("HoseL", [(-0.35, 0.75, 2.25), (-0.75, 0.85, 2.55), (-0.95, 0.55, 2.85), (-0.72, 0.2, 2.5)], 0.045, DARK))
parent(tube("HoseR", [(0.35, 0.75, 2.25), (0.78, 0.82, 2.5), (0.92, 0.5, 2.8), (0.7, 0.18, 2.5)], 0.045, DARK))

# Head (axolotl)
head = parent(sphere("Head", (0, -0.05, 3.12), (0.78, 0.68, 0.64), PINK))
outline(head, 1.035)
snout = parent(sphere("Snout", (0, -0.62, 3.02), (0.44, 0.30, 0.27), PINK_LITE))
outline(snout, 1.03)

# Smile
parent(tube("Smile", [(-0.24, -0.84, 2.98), (-0.10, -0.92, 2.88), (0.10, -0.92, 2.88), (0.24, -0.84, 2.98)], 0.022, GILL_TIP))
# Cheeks
for sx in (-0.52, 0.52):
    parent(sphere("Blush_%s" % sx, (sx, -0.60, 3.02), (0.13, 0.05, 0.09), BLUSH, 16, 8))

# Eye bumps behind shades
for sx in (-0.31, 0.31):
    parent(sphere("Eye_%s" % sx, (sx, -0.61, 3.28), (0.11, 0.08, 0.11), DARK, 16, 8))

# Sunglasses
GOLD = make_mat("Shade Frame", (1.0, 0.74, 0.18), 0.35)
for sx in (-0.33, 0.33):
    tilt = math.radians(-9 if sx > 0 else 9)
    lens = parent(sphere("ShadeLens_%s" % sx, (sx, -0.79, 3.30), (0.285, 0.05, 0.225), SHADES, 32, 16))
    lens.rotation_euler = (0, tilt, 0)
    rim = parent(torus("ShadeRim_%s" % sx, (sx, -0.79, 3.30), 0.25, 0.026, GOLD, (math.radians(90), tilt, 0)))
    rim.scale = (0.285 / 0.25, 0.225 / 0.25, 1.0)
    for k, (dx, dz, ln) in enumerate(((-0.07, 0.05, 0.10), (0.0, 0.02, 0.055))):
        g = parent(box("Glint_%s_%d" % (sx, k), (sx + dx, -0.848, 3.30 + dz), (ln, 0.006, 0.016), GLINT))
        g.rotation_euler = (0, math.radians(-40), 0)
parent(tube("ShadeBridge", [(-0.07, -0.80, 3.34), (0.0, -0.83, 3.39), (0.07, -0.80, 3.34)], 0.022, GOLD))
for sx in (-0.6, 0.6):
    parent(cyl_between("ShadeArm_%s" % sx, (sx, -0.70, 3.32), (sx * 1.18, -0.15, 3.34), 0.022, DARK, 10))

# Gills - three feathery plumes per side
def gill(side, idx):
    base = Vector((side * 0.70, 0.02 + idx * 0.10, 3.30 - idx * 0.20))
    if idx == 0:
        end = Vector((side * 1.32, 0.12, 3.92))
    elif idx == 1:
        end = Vector((side * 1.52, 0.18, 3.38))
    else:
        end = Vector((side * 1.40, 0.22, 2.86))
    mid = base.lerp(end, 0.55) + Vector((0, -0.12, 0.12))
    stalk = parent(tube("Gill_%s_%d" % (side, idx), [base, mid, end], 0.045, GILL))
    # feathery branchlets
    direction = (end - base).normalized()
    side_v = Vector((0, 0, 1)).cross(direction).normalized()
    for j in range(7):
        t = 0.22 + j * 0.105
        p = base.lerp(end, t)
        ln = 0.22 * (1.0 - 0.55 * t)
        for s2 in (-1, 1):
            tip = p + side_v * (s2 * ln) + Vector((0, -0.06, 0.05))
            parent(tube("Frond_%s_%d_%d_%d" % (side, idx, j, s2), [p, tip], 0.016, GILL_TIP))
    parent(sphere("GillTip_%s_%d" % (side, idx), end, (0.07, 0.10, 0.12), GILL_TIP, 12, 8))

for s in (-1, 1):
    for i in range(3):
        gill(s, i)

# Helmet collar + bubble
parent(torus("CollarOrange", (0, 0, 2.48), 0.80, 0.12, ORANGE))
parent(torus("CollarWhite", (0, 0, 2.40), 0.74, 0.09, SUIT))
bubble = parent(sphere("HelmetBubble", (0, -0.02, 3.16), (1.08, 1.00, 1.00), GLASS, 48, 24)); smooth(bubble)

# -----------------------------------------------------------------------------
# Arms - right one raised with torch, left one on hip
# -----------------------------------------------------------------------------
# Right (negative X) raised
rs = Vector((-0.78, 0.0, 2.12)); re = Vector((-1.32, -0.15, 2.62)); rw = Vector((-1.52, -0.52, 3.22))
parent(sphere("RShoulder", rs, (0.28, 0.28, 0.28), ORANGE, 20, 12))
parent(capsule("RUpperArm", rs, re, 0.21, SUIT))
parent(sphere("RElbow", re, (0.22, 0.22, 0.22), ORANGE, 16, 10))
parent(capsule("RForearm", re, rw, 0.185, SUIT))
rg = parent(sphere("RGlove", rw, (0.23, 0.23, 0.23), DARK, 20, 12))
outline(rg, 1.04)

# Left arm - hand on hip
ls = Vector((0.78, 0.0, 2.12)); le = Vector((1.32, 0.06, 1.78)); lw = Vector((0.96, -0.38, 1.38))
parent(sphere("LShoulder", ls, (0.28, 0.28, 0.28), ORANGE, 20, 12))
parent(capsule("LUpperArm", ls, le, 0.21, SUIT))
parent(sphere("LElbow", le, (0.22, 0.22, 0.22), ORANGE, 16, 10))
parent(capsule("LForearm", le, lw, 0.185, SUIT))
lg = parent(sphere("LGlove", lw, (0.23, 0.23, 0.23), DARK, 20, 12))
outline(lg, 1.04)

# -----------------------------------------------------------------------------
# Legs - one kicked out, one tucked
# -----------------------------------------------------------------------------
def rbox(name, loc, half, material, bevel):
    bpy.ops.mesh.primitive_cube_add(size=2, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = half
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material)
    b = o.modifiers.new("Bevel", 'BEVEL')
    b.width = bevel
    b.segments = 5
    return smooth(o)

# Pralle Mondstiefel: runde Ferse, dicke Zehenkappe, Wulst-Manschette, Gummisohle
BOOT_POSE = {"R": (-25, -20), "L": (15, 8)}  # (Gier, Nick) in Grad

def make_boot(tag, ankle, yaw, pitch, size=1.15):
    e = bpy.data.objects.new(tag + "BootRoot", None)
    bpy.context.collection.objects.link(e)
    e.parent = root
    e.location = ankle
    e.rotation_euler = (math.radians(pitch), 0, math.radians(yaw))
    e.scale = (size, size, size)

    def part(o):
        o.parent = e
        return o

    part(sphere(tag + "BootHeel", (0, 0.02, -0.10), (0.33, 0.35, 0.33), SUIT, 24, 12))
    part(sphere(tag + "BootToe", (0, -0.32, -0.17), (0.37, 0.42, 0.31), SUIT, 24, 12))
    part(sphere(tag + "BootCap", (0, -0.60, -0.21), (0.30, 0.22, 0.22), ORANGE, 24, 12))
    part(sphere(tag + "Sole", (0, -0.21, -0.37), (0.40, 0.62, 0.13), DARK, 32, 16))
    part(sphere(tag + "SoleStripe", (0, -0.21, -0.30), (0.415, 0.635, 0.06), ORANGE, 32, 16))
    strap = part(torus(tag + "BootStrap", (0, -0.20, -0.17), 0.335, 0.045, DARK, (math.radians(90), 0, 0)))
    strap.scale = (1.0, 0.8, 1.0)
    part(rbox(tag + "Buckle", (0, -0.20, 0.14), (0.09, 0.06, 0.035), METAL, 0.015))
    part(torus(tag + "BootCuff", (0, 0, 0.10), 0.23, 0.085, ORANGE))

rh = Vector((-0.42, 0, 0.72)); rk = Vector((-0.95, 0.18, 0.20)); ra = Vector((-1.30, 0.50, -0.28))
lh = Vector((0.42, 0, 0.72)); lk = Vector((0.58, -0.10, 0.16)); la = Vector((0.34, -0.48, -0.34))
for tag, h, k, a in (("R", rh, rk, ra), ("L", lh, lk, la)):
    parent(sphere(tag + "HipJoint", h, (0.27, 0.27, 0.27), ORANGE, 16, 10))
    parent(capsule(tag + "Thigh", h, k, 0.26, SUIT))
    parent(sphere(tag + "Knee", k, (0.26, 0.26, 0.26), ORANGE, 16, 10))
    parent(capsule(tag + "Shin", k, a, 0.22, SUIT))
    make_boot(tag, a, *BOOT_POSE[tag])

# -----------------------------------------------------------------------------
# Tail with dorsal fin
# -----------------------------------------------------------------------------
tail_pts = [
    ((0.0, 0.42, 0.95), 0.30), ((0.05, 0.85, 0.88), 0.27),
    ((0.28, 1.20, 1.02), 0.22), ((0.55, 1.45, 1.35), 0.16),
    ((0.62, 1.52, 1.82), 0.11), ((0.40, 1.42, 2.18), 0.05),
]
cu = bpy.data.curves.new("TailCurve", 'CURVE')
cu.dimensions = '3D'; cu.resolution_u = 16; cu.bevel_depth = 1.0; cu.bevel_resolution = 4
sp = cu.splines.new('POLY'); sp.points.add(len(tail_pts) - 1)
for p, (co, r) in zip(sp.points, tail_pts):
    p.co = (*co, 1); p.radius = r
tail = bpy.data.objects.new("Tail", cu)
bpy.context.collection.objects.link(tail); tail.data.materials.append(PINK); parent(tail)

# Fin ribbon along tail
verts = []
for i, (co, r) in enumerate(tail_pts):
    w = r * 2.0
    verts.append((co[0], co[1], co[2] + w))
    verts.append((co[0], co[1], co[2] - w * 0.55))
faces = [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(len(tail_pts)-1)]
mesh = bpy.data.meshes.new("FinMesh"); mesh.from_pydata(verts, [], faces); mesh.update()
fin = bpy.data.objects.new("DorsalFin", mesh)
bpy.context.collection.objects.link(fin); fin.data.materials.append(FIN); smooth(fin); parent(fin)

# -----------------------------------------------------------------------------
# Welding torch + sparks
# -----------------------------------------------------------------------------
h0 = Vector((-1.54, -0.56, 3.20)); h1 = Vector((-1.72, -0.70, 3.62)); tip = Vector((-1.86, -0.82, 3.92))
parent(cyl_between("TorchHandle", h0, h1, 0.085, DARK, 14))
parent(cyl_between("TorchGrip", h0.lerp(h1, 0.1), h0.lerp(h1, 0.45), 0.095, ORANGE, 14))
parent(box("Trigger", (-1.62, -0.66, 3.36), (0.06, 0.10, 0.10), METAL, 0.02))
d = (tip - h1).normalized()
parent(cone("TorchNozzle", (h1 + tip) / 2, 0.085, 0.035, (tip - h1).length, METAL, d.to_track_quat('Z', 'Y').to_euler()))
# Flame
fd = d
parent(cone("FlameOuter", tip + fd * 0.24, 0.095, 0.0, 0.48, FLAME, fd.to_track_quat('Z', 'Y').to_euler()))
parent(cone("FlameCore", tip + fd * 0.10, 0.05, 0.0, 0.26, FLAME_CORE, fd.to_track_quat('Z', 'Y').to_euler()))
# Sparks
for i in range(14):
    a = random.uniform(0, math.tau)
    sp = tip + fd * random.uniform(0.05, 0.55) + Vector((math.cos(a), math.sin(a), random.uniform(-0.3, 0.4))) * random.uniform(0.05, 0.28)
    parent(sphere("Spark%d" % i, sp, (0.022, 0.022, 0.022), SPARK, 8, 4))
# Cable to backpack
parent(tube("TorchCable", [(-1.54, -0.56, 3.12), (-1.35, -1.0, 2.70), (-0.85, -0.85, 2.15), (-0.25, 0.45, 2.05), (0.0, 0.85, 1.9)], 0.035, DARK))

# Small comic burst (spiky star) behind torch
burst_verts = []
for i in range(16):
    ang = math.tau * i / 16
    r = 0.35 if i % 2 == 0 else 0.16
    burst_verts.append((tip.x - 0.1 + math.cos(ang) * r, tip.y + 0.28 + math.sin(ang) * r * 0.7, tip.z + 0.15))
burst_mesh = bpy.data.meshes.new("BurstMesh")
burst_mesh.from_pydata(burst_verts, [], [tuple(range(16))]); burst_mesh.update()
burst = bpy.data.objects.new("ComicBurst", burst_mesh)
bpy.context.collection.objects.link(burst)
burst.data.materials.append(SPARK); parent(burst)

# -----------------------------------------------------------------------------
# Space background: stars, planet, moon
# -----------------------------------------------------------------------------
STAR = make_mat("Star", (1, 1, 1), 0.5, emit=(1, 1, 1), emit_strength=2.0)
for i in range(160):
    theta = random.uniform(0, math.tau)
    phi = math.acos(random.uniform(-0.7, 1.0))
    r = random.uniform(26, 42)
    p = (r * math.sin(phi) * math.cos(theta), r * math.sin(phi) * math.sin(theta) + 6, r * math.cos(phi) + 1)
    s = random.uniform(0.035, 0.10)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=s, location=p)
    st = bpy.context.object
    st.name = "Star%d" % i
    st.data.materials.append(STAR)

# Saturn: gebaenderter Planet mit leuchtendem Rand und mehrteiligem Ringsystem
PR = 2.2
saturn = bpy.data.objects.new("Saturn", None)
bpy.context.collection.objects.link(saturn)
saturn.location = (-1.55, 21.54, 2.46)
saturn.rotation_euler = (math.radians(6), math.radians(20), 0)

PLANET = bpy.data.materials.new("Planet")
PLANET.use_nodes = True
pn = PLANET.node_tree
pp = pn.nodes.get("Principled BSDF")
pout = next(n for n in pn.nodes if n.type == 'OUTPUT_MATERIAL')
tc = pn.nodes.new('ShaderNodeTexCoord')
noise = pn.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 2.5
sep = pn.nodes.new('ShaderNodeSeparateXYZ')
warp = pn.nodes.new('ShaderNodeMath'); warp.operation = 'MULTIPLY_ADD'
warp.inputs[1].default_value = 0.12
band = pn.nodes.new('ShaderNodeMath'); band.operation = 'MULTIPLY_ADD'
band.inputs[1].default_value = 0.5; band.inputs[2].default_value = 0.44
ramp = pn.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.interpolation = 'CONSTANT'
stops = [
    (0.00, (0.10, 0.07, 0.30)), (0.16, (0.22, 0.14, 0.52)), (0.28, (0.55, 0.35, 0.85)),
    (0.37, (0.25, 0.16, 0.58)), (0.48, (0.95, 0.62, 0.80)), (0.57, (0.40, 0.24, 0.75)),
    (0.68, (0.20, 0.75, 0.85)), (0.76, (0.30, 0.18, 0.62)), (0.90, (0.12, 0.08, 0.34)),
]
els = ramp.color_ramp.elements
els[0].position = stops[0][0]; els[0].color = (*stops[0][1], 1)
els[1].position = stops[-1][0]; els[1].color = (*stops[-1][1], 1)
for pos, col in stops[1:-1]:
    el = els.new(pos)
    el.color = (*col, 1)
pn.links.new(tc.outputs['Object'], noise.inputs['Vector'])
pn.links.new(tc.outputs['Object'], sep.inputs[0])
pn.links.new(noise.outputs[0], warp.inputs[0])
pn.links.new(sep.outputs[2], warp.inputs[2])
pn.links.new(warp.outputs[0], band.inputs[0])
pn.links.new(band.outputs[0], ramp.inputs[0])
pn.links.new(ramp.outputs[0], pp.inputs['Base Color'])
pn.links.new(ramp.outputs[0], pp.inputs['Emission Color'])
pp.inputs['Emission Strength'].default_value = 0.6
pp.inputs['Roughness'].default_value = 0.8
plw = pn.nodes.new('ShaderNodeLayerWeight'); plw.inputs['Blend'].default_value = 0.35
ppow = pn.nodes.new('ShaderNodeMath'); ppow.operation = 'POWER'; ppow.inputs[1].default_value = 2.5
pmul = pn.nodes.new('ShaderNodeMath'); pmul.operation = 'MULTIPLY'; pmul.inputs[1].default_value = 2.5
pem = pn.nodes.new('ShaderNodeEmission'); pem.inputs['Color'].default_value = (0.3, 0.9, 1.0, 1)
padd = pn.nodes.new('ShaderNodeAddShader')
pn.links.new(plw.outputs['Facing'], ppow.inputs[0])
pn.links.new(ppow.outputs[0], pmul.inputs[0])
pn.links.new(pmul.outputs[0], pem.inputs['Strength'])
pn.links.new(pp.outputs[0], padd.inputs[0])
pn.links.new(pem.outputs[0], padd.inputs[1])
pn.links.new(padd.outputs[0], pout.inputs['Surface'])

planet = sphere("Planet", (0, 0, 0), (PR, PR, PR * 0.94), PLANET, 64, 32)
planet.parent = saturn

def annulus(name, r_in, r_out, material, seg=160):
    verts, faces = [], []
    for i in range(seg):
        ang = math.tau * i / seg
        c, s = math.cos(ang), math.sin(ang)
        verts.append((c * r_in, s * r_in, 0))
        verts.append((c * r_out, s * r_out, 0))
    for i in range(seg):
        j = (i + 1) % seg
        faces.append((2 * i, 2 * i + 1, 2 * j + 1, 2 * j))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(material)
    o.parent = saturn
    return o

ring_bands = [  # (innen, aussen) in Planetenradien, Farbe, Deckkraft, Leuchtstaerke
    (1.22, 1.36, (0.35, 0.45, 0.75), 0.35, 0.6),
    (1.40, 1.60, (0.10, 0.75, 0.85), 0.70, 1.0),
    (1.63, 1.80, (1.00, 0.90, 0.60), 0.95, 1.3),
    (1.82, 2.02, (1.00, 0.72, 0.30), 0.95, 1.3),
    (2.04, 2.10, (1.00, 0.95, 0.85), 0.90, 1.6),
    (2.20, 2.44, (0.25, 0.90, 1.00), 0.85, 1.3),
    (2.47, 2.53, (1.00, 1.00, 1.00), 0.90, 1.8),
    (2.64, 2.69, (1.00, 0.35, 0.70), 0.90, 2.2),
]
for i, (r0, r1, col, alpha, glow) in enumerate(ring_bands):
    rmat = make_mat("SatRingMat%d" % i, col, 0.6, emit=col, emit_strength=glow, alpha=alpha)
    annulus("SatRing%d" % i, PR * r0, PR * r1, rmat)

ROCK = make_mat("RingRockMat", (1, 1, 1), 0.5, emit=(0.8, 0.95, 1.0), emit_strength=3.0)
for i in range(140):
    ang = random.uniform(0, math.tau)
    rad = PR * random.uniform(1.25, 2.7)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=random.uniform(0.025, 0.07),
                                          location=(math.cos(ang) * rad, math.sin(ang) * rad, random.uniform(-0.04, 0.04)))
    rock = bpy.context.object
    rock.name = "RingRock%d" % i
    rock.data.materials.append(ROCK)
    rock.parent = saturn

shep_ang = math.radians(-60)
shepherd = sphere("ShepherdMoon", (math.cos(shep_ang) * PR * 3.05, math.sin(shep_ang) * PR * 3.05, 0),
                  (0.3, 0.3, 0.3), make_mat("ShepherdMat", (1.0, 0.55, 0.75), 0.7, emit=(1.0, 0.45, 0.7), emit_strength=0.8), 24, 12)
shepherd.parent = saturn
moon = sphere("Moon", (-6, 12, 6), (0.9, 0.9, 0.9), make_mat("MoonMat", (0.7, 0.75, 0.85), 0.9), 32, 16)

# -----------------------------------------------------------------------------
# Lights
# -----------------------------------------------------------------------------
def area(name, loc, energy, color, size, target=(0, 0, 1.9)):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy = energy; data.color = color; data.shape = 'DISK'; data.size = size
    o = bpy.data.objects.new(name, data); bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - o.location).to_track_quat('-Z', 'Y').to_euler()
    o.visible_glossy = False
    return o

area("Key", (5, -7, 9), 1100, (1.0, 0.92, 0.82), 6)
area("Fill", (-7, -5, 4), 600, (0.55, 0.72, 1.0), 7)
area("Rim", (2, 6, 7), 2600, (0.35, 0.85, 1.0), 5)
area("TorchGlow", (-3.2, -2.5, 4.6), 350, (0.35, 0.8, 1.0), 2, target=(-1.86, -0.8, 3.9))

# -----------------------------------------------------------------------------
# Final pose + camera + render
# -----------------------------------------------------------------------------
root.rotation_euler = (math.radians(6), math.radians(-10), math.radians(-13))
root.location = (0, 0, 0.15)

bpy.ops.object.camera_add(location=(2.5, -9.0, 4.2))
cam = bpy.context.object
cam.name = "Camera"
cam.rotation_euler = (Vector((-0.15, 0, 1.95)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
bpy.context.scene.camera = cam

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.use_denoising = True
scene.render.resolution_x = 900
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = r"C:\Users\Noah\Downloads\Weiss ich nicht\axolotl_space\axolotl_astronaut_v3.png"
scene.view_settings.view_transform = 'Standard'
try:
    scene.view_settings.look = 'Medium High Contrast'
except Exception:
    pass
world = scene.world or bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (0.004, 0.006, 0.02, 1)
bg.inputs[1].default_value = 1.0

# Comic-Konturen per Freestyle (Sterne ausgenommen)
nolines = bpy.data.collections.new("NoLines")
scene.collection.children.link(nolines)
for o in list(bpy.data.objects):
    if o.name.startswith(("Star", "Spark", "Frond", "Glint", "LED", "SatRing", "RingRock")) or o.name == "HelmetBubble":
        for c in list(o.users_collection):
            c.objects.unlink(o)
        nolines.objects.link(o)
scene.render.use_freestyle = True
scene.render.line_thickness = 2.4
vl = bpy.context.view_layer
vl.use_freestyle = True
fs = vl.freestyle_settings
ls = fs.linesets[0] if len(fs.linesets) else fs.linesets.new("Comic")
ls.select_by_collection = True
ls.collection = nolines
ls.collection_negation = 'EXCLUSIVE'

# Save blend + render
bpy.ops.wm.save_as_mainfile(filepath=r"C:\Users\Noah\Downloads\Weiss ich nicht\axolotl_space\axolotl_astronaut_v3.blend")
bpy.ops.render.render(write_still=True)
print("AXOLOTL_DONE")
