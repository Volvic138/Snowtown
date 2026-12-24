import bpy, math, random
from mathutils import Vector

random.seed(7)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

# -----------------------------------------------------------------------------
# Material helpers
# -----------------------------------------------------------------------------
def mat(name, color, rough=0.5, metallic=0.0, sss=0.0, sss_radius=(1, 0.35, 0.35),
        emit=None, emit_strength=0.0, transmission=0.0, ior=1.45, coat=0.0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metallic
    if sss:
        p.inputs["Subsurface Weight"].default_value = sss
        p.inputs["Subsurface Radius"].default_value = (*sss_radius,)
        p.inputs["Subsurface Scale"].default_value = 0.12
    if emit:
        p.inputs["Emission Color"].default_value = (*emit, 1)
        p.inputs["Emission Strength"].default_value = emit_strength
    if transmission:
        p.inputs["Transmission Weight"].default_value = transmission
        p.inputs["IOR"].default_value = ior
    if coat:
        p.inputs["Coat Weight"].default_value = coat
        p.inputs["Coat Roughness"].default_value = 0.06
    return m

def fabric_bump(m, scale=180, strength=0.18, distance=0.012):
    nt = m.node_tree
    tex = nt.nodes.new('ShaderNodeTexNoise')
    tex.inputs['Scale'].default_value = scale
    tex.inputs['Detail'].default_value = 2
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    bump.inputs['Distance'].default_value = distance
    nt.links.new(tex.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], nt.nodes.get('Principled BSDF').inputs['Normal'])
    return m

def smooth(o):
    if o.type == 'MESH':
        for p in o.data.polygons:
            p.use_smooth = True
    return o

def sphere(name, loc, scale, material, seg=32, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, location=loc)
    o = bpy.context.object; o.name = name; o.scale = scale
    o.data.materials.append(material)
    return smooth(o)

def rbox(name, loc, half, material, bevel=0.05):
    bpy.ops.mesh.primitive_cube_add(size=2, location=loc)
    o = bpy.context.object; o.name = name; o.scale = half
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material)
    b = o.modifiers.new('Bevel', 'BEVEL'); b.width = bevel; b.segments = 4
    return smooth(o)

def cone(name, loc, r1, r2, depth, material, rot=None):
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=r1, radius2=r2, depth=depth, location=loc)
    o = bpy.context.object; o.name = name
    if rot is not None: o.rotation_euler = rot
    o.data.materials.append(material)
    return smooth(o)

def cyl_between(name, a, b, radius, material, vertices=20):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=d.length, location=(a+b)/2)
    o = bpy.context.object; o.name = name
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(material)
    return smooth(o)

def capsule(name, a, b, radius, material):
    a, b = Vector(a), Vector(b)
    o = cyl_between(name, a, b, radius, material)
    ca = sphere(name + "_capA", a, (radius, radius, radius), material, 16, 8)
    cb = sphere(name + "_capB", b, (radius, radius, radius), material, 16, 8)
    ca.parent = root
    cb.parent = root
    return o

def tube(name, points, radius, material):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    cu.resolution_u = 16; cu.bevel_depth = radius; cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points)-1)
    for bp, co in zip(sp.bezier_points, points):
        bp.co = co; bp.handle_left_type = 'AUTO'; bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(material)
    return o

def torus(name, loc, major, minor, material, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor,
                                     major_segments=48, minor_segments=16, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.data.materials.append(material)
    return smooth(o)

# -----------------------------------------------------------------------------
# Materials - Pixar-like PBR
# -----------------------------------------------------------------------------
SKIN   = mat("Axolotl Skin", (0.96, 0.50, 0.52), 0.42, sss=0.28, sss_radius=(1.0, 0.32, 0.35), coat=0.12)
SNOUT  = mat("Snout Skin", (1.0, 0.66, 0.62), 0.45, sss=0.25, coat=0.1)
GILL   = mat("Gill Coral", (1.0, 0.35, 0.42), 0.5, sss=0.2)
GILLTIP= mat("Gill Tips", (1.0, 0.20, 0.32), 0.5, sss=0.15)
BLUSH  = mat("Blush", (1.0, 0.42, 0.48), 0.7, sss=0.12)
EYEWHITE = mat("Eye White", (0.96, 0.94, 0.88), 0.25, sss=0.1, coat=0.3)
PUPIL  = mat("Pupil", (0.02, 0.02, 0.03), 0.1, coat=0.6)
CATCH  = mat("Catchlight", (1, 1, 1), 0.1, emit=(1, 1, 1), emit_strength=1.5)

SUIT   = fabric_bump(mat("Suit Fabric", (0.70, 0.74, 0.77), 0.74, coat=0.04))
SUIT_D = fabric_bump(mat("Suit Shadows", (0.58, 0.64, 0.68), 0.78))
ORANGE = fabric_bump(mat("Suit Orange", (0.98, 0.40, 0.09), 0.62))
RUBBER = mat("Rubber", (0.10, 0.11, 0.13), 0.82)
METAL  = mat("Brushed Metal", (0.62, 0.66, 0.70), 0.28, metallic=0.85)
STEEL  = mat("Dark Steel", (0.20, 0.23, 0.27), 0.35, metallic=0.75)
GOLD   = mat("Gold Rim", (0.95, 0.68, 0.18), 0.22, metallic=0.9)
LENS   = mat("Sunglass Lens", (0.52, 0.55, 0.60), 0.06, transmission=1.0, ior=1.0, coat=0.0)
PANEL  = mat("Panel", (0.12, 0.16, 0.22), 0.5)
GREEN  = mat("LED Green", (0.15, 0.95, 0.35), 0.3, emit=(0.1, 1, 0.3), emit_strength=2)
RED    = mat("LED Red", (1, 0.15, 0.1), 0.3, emit=(1, 0.1, 0.05), emit_strength=2)
BLUELED= mat("LED Blue", (0.15, 0.6, 1), 0.3, emit=(0.1, 0.5, 1), emit_strength=2)
FLAME  = mat("Flame", (0.2, 0.6, 1), 0.3, emit=(0.08, 0.45, 1), emit_strength=3)
CORE   = mat("Flame Core", (0.6, 0.85, 1), 0.2, emit=(0.5, 0.8, 1), emit_strength=5)
SPARK  = mat("Spark", (1, 0.75, 0.2), 0.4, emit=(1, 0.6, 0.1), emit_strength=7)

# Realistic glass bubble: transparent with Fresnel-driven reflections
GLASS = bpy.data.materials.new("Bubble Glass")
GLASS.use_nodes = True
gn = GLASS.node_tree; gn.nodes.clear()
go = gn.nodes.new('ShaderNodeOutputMaterial')
gt = gn.nodes.new('ShaderNodeBsdfTransparent')
gt.inputs['Color'].default_value = (0.92, 0.97, 1.0, 1)
gg = gn.nodes.new('ShaderNodeBsdfGlossy')
gg.inputs['Color'].default_value = (0.85, 0.94, 1.0, 1)
gg.inputs['Roughness'].default_value = 0.035
gl = gn.nodes.new('ShaderNodeLayerWeight'); gl.inputs['Blend'].default_value = 0.28
gi = gn.nodes.new('ShaderNodeMath'); gi.operation = 'SUBTRACT'; gi.inputs[0].default_value = 1.0
gm = gn.nodes.new('ShaderNodeMath'); gm.operation = 'MULTIPLY'; gm.inputs[1].default_value = 0.38
gx = gn.nodes.new('ShaderNodeMixShader')
gn.links.new(gl.outputs['Facing'], gi.inputs[1])
gn.links.new(gi.outputs[0], gm.inputs[0])
gn.links.new(gm.outputs[0], gx.inputs[0])
gn.links.new(gt.outputs[0], gx.inputs[1])
gn.links.new(gg.outputs[0], gx.inputs[2])
gn.links.new(gx.outputs[0], go.inputs['Surface'])

# -----------------------------------------------------------------------------
# Root
# -----------------------------------------------------------------------------
root = bpy.data.objects.new("AXOLOTL_PIXAR", None)
bpy.context.collection.objects.link(root)
def parent(o): o.parent = root; return o

# -----------------------------------------------------------------------------
# Body (slightly smaller torso for Pixar proportions)
# -----------------------------------------------------------------------------
parent(sphere("Torso", (0, 0, 1.62), (0.74, 0.58, 0.86), SUIT))
parent(sphere("Hips", (0, 0, 0.86), (0.66, 0.54, 0.46), SUIT))
parent(rbox("ChestPanel", (0, -0.55, 1.70), (0.50, 0.10, 0.55), ORANGE, 0.07))
parent(rbox("ControlBox", (0, -0.65, 1.66), (0.30, 0.06, 0.25), PANEL, 0.03))
for i, m in enumerate((GREEN, BLUELED, RED)):
    parent(sphere("Led%d" % i, (-0.14 + i * 0.14, -0.70, 1.70), (0.04, 0.03, 0.04), m, 12, 8))
for i in range(3):
    parent(rbox("Switch%d" % i, (-0.12 + i * 0.12, -0.70, 1.60), (0.035, 0.02, 0.02), STEEL, 0.008))

# Backpack + hoses
parent(rbox("Backpack", (0, 0.58, 1.66), (0.55, 0.26, 0.70), SUIT, 0.14))
parent(rbox("PackStripe", (0, 0.85, 1.66), (0.38, 0.03, 0.60), ORANGE, 0.02))
for sx in (-0.38, 0.38):
    parent(cyl_between("Tank%s" % sx, (sx, 0.58, 1.25), (sx, 0.58, 2.02), 0.13, METAL))
    parent(sphere("TankTop%s" % sx, (sx, 0.58, 2.02), (0.14, 0.14, 0.10), ORANGE, 16, 8))
parent(tube("HoseA", [(-0.3, 0.7, 2.2), (-0.7, 0.8, 2.5), (-0.8, 0.5, 2.8), (-0.6, 0.2, 2.5)], 0.045, RUBBER))
parent(tube("HoseB", [(0.3, 0.7, 2.2), (0.7, 0.8, 2.5), (0.8, 0.5, 2.8), (0.6, 0.2, 2.5)], 0.045, RUBBER))

# -----------------------------------------------------------------------------
# Head - bigger, expressive eyes, gills INSIDE the bubble
# -----------------------------------------------------------------------------
parent(sphere("Head", (0, -0.04, 3.10), (0.82, 0.72, 0.70), SKIN, 48, 24))
parent(sphere("Snout", (0, -0.60, 2.98), (0.44, 0.30, 0.27), SNOUT))
parent(tube("Smile", [(-0.24, -0.82, 2.94), (-0.10, -0.90, 2.84), (0.10, -0.90, 2.84), (0.24, -0.82, 2.94)], 0.022, GILLTIP))
for sx in (-0.52, 0.52):
    parent(sphere("Blush%s" % sx, (sx, -0.57, 3.0), (0.13, 0.05, 0.09), BLUSH, 16, 8))

# Big Pixar eyes
for sx in (-0.30, 0.30):
    parent(sphere("EyeWhite%s" % sx, (sx, -0.63, 3.27), (0.18, 0.10, 0.19), EYEWHITE, 24, 12))
    parent(sphere("Pupil%s" % sx, (sx + 0.01, -0.75, 3.27), (0.085, 0.05, 0.095), PUPIL, 20, 10))
    parent(sphere("Catch%s" % sx, (sx - 0.035, -0.735, 3.32), (0.032, 0.014, 0.036), CATCH, 12, 8))

# Round sunglasses with gold rims - eyes visible through dark lenses
for sx in (-0.30, 0.30):
    lens = parent(sphere("Lens%s" % sx, (sx, -0.75, 3.28), (0.255, 0.045, 0.23), LENS, 32, 16))
    lens.rotation_euler = (0, math.radians(-8 if sx > 0 else 8), 0)
    rim = parent(torus("Rim%s" % sx, (sx, -0.75, 3.28), 0.245, 0.022, GOLD,
                       (math.radians(90), math.radians(-8 if sx > 0 else 8), 0)))
    rim.scale = (1.03, 0.94, 1.0)
    for k, (dx, dz, ln) in enumerate(((-0.06, 0.06, 0.055), (0.02, 0.02, 0.028))):
        g = parent(rbox("Glint%s%d" % (sx, k), (sx + dx, -0.793, 3.28 + dz), (ln, 0.006, 0.014), CATCH, 0.004))
        g.rotation_euler = (0, math.radians(-38), 0)
parent(tube("Bridge", [(-0.07, -0.75, 3.31), (0.0, -0.78, 3.36), (0.07, -0.75, 3.31)], 0.022, GOLD))
for sx in (-0.55, 0.55):
    parent(cyl_between("ShadeArm%s" % sx, (sx, -0.73, 3.30), (sx * 1.2, -0.12, 3.32), 0.018, GOLD, 10))

# Gills - kept short enough to stay within the glass sphere
def gill(side, idx):
    base = Vector((side * 0.66, 0.0 + idx * 0.08, 3.26 - idx * 0.18))
    if idx == 0: end = Vector((side * 1.08, 0.10, 3.70))
    elif idx == 1: end = Vector((side * 1.20, 0.14, 3.32))
    else: end = Vector((side * 1.10, 0.16, 2.98))
    mid = base.lerp(end, 0.55) + Vector((0, -0.10, 0.10))
    parent(tube("Gill%s%d" % (side, idx), [base, mid, end], 0.042, GILL))
    direction = (end - base).normalized()
    sv = Vector((0, 0, 1)).cross(direction).normalized()
    for j in range(6):
        t = 0.25 + j * 0.12
        p = base.lerp(end, t)
        ln = 0.16 * (1 - 0.45 * t)
        for s2 in (-1, 1):
            parent(tube("Frond%s%d%d%d" % (side, idx, j, s2), [p, p + sv * (s2 * ln) + Vector((0, -0.05, 0.04))], 0.014, GILLTIP))
    parent(sphere("GillTip%s%d" % (side, idx), end, (0.055, 0.08, 0.10), GILLTIP, 12, 8))

for s in (-1, 1):
    for i in range(3): gill(s, i)

# Collar + big glass bubble that fully contains head and gills
parent(torus("CollarOrange", (0, 0, 2.44), 0.78, 0.12, ORANGE))
parent(torus("CollarMetal", (0, 0, 2.37), 0.72, 0.09, METAL))
bubble = parent(sphere("Bubble", (0, -0.02, 3.12), (1.38, 1.30, 1.30), GLASS, 64, 32))

# -----------------------------------------------------------------------------
# Arms - torch arm on +X so it appears on the right of the frame
# -----------------------------------------------------------------------------
rs = Vector((0.78, 0, 2.10)); re = Vector((1.25, -0.12, 2.55)); rw = Vector((1.48, -0.48, 3.12))
parent(sphere("RShoulder", rs, (0.27, 0.27, 0.27), ORANGE, 20, 12))
parent(capsule("RUpper", rs, re, 0.20, SUIT))
parent(sphere("RElbow", re, (0.21, 0.21, 0.21), ORANGE, 16, 10))
parent(capsule("RFore", re, rw, 0.18, SUIT))
parent(sphere("RGlove", rw, (0.22, 0.22, 0.22), RUBBER, 20, 12))

ls = Vector((-0.78, 0, 2.10)); le = Vector((-1.28, 0.05, 1.80)); lw = Vector((-0.96, -0.36, 1.40))
parent(sphere("LShoulder", ls, (0.27, 0.27, 0.27), ORANGE, 20, 12))
parent(capsule("LUpper", ls, le, 0.20, SUIT))
parent(sphere("LElbow", le, (0.21, 0.21, 0.21), ORANGE, 16, 10))
parent(capsule("LFore", le, lw, 0.18, SUIT))
parent(sphere("LGlove", lw, (0.22, 0.22, 0.22), RUBBER, 20, 12))

# -----------------------------------------------------------------------------
# Legs + chunky moon boots
# -----------------------------------------------------------------------------
def make_boot(tag, ankle, yaw, pitch, size=1.15):
    b = bpy.data.objects.new(tag + "BootRoot", None)
    bpy.context.collection.objects.link(b); b.parent = root
    b.location = ankle
    b.rotation_euler = (math.radians(pitch), 0, math.radians(yaw))
    b.scale = (size, size, size)
    def part(o): o.parent = b; return o
    part(sphere(tag + "Heel", (0, 0.02, -0.10), (0.33, 0.35, 0.33), SUIT, 24, 12))
    part(sphere(tag + "Toe", (0, -0.32, -0.17), (0.37, 0.42, 0.31), SUIT, 24, 12))
    part(sphere(tag + "Cap", (0, -0.60, -0.21), (0.30, 0.22, 0.22), ORANGE, 24, 12))
    part(sphere(tag + "Sole", (0, -0.21, -0.37), (0.40, 0.62, 0.13), RUBBER, 32, 16))
    part(sphere(tag + "SoleStripe", (0, -0.21, -0.30), (0.415, 0.635, 0.06), ORANGE, 32, 16))
    st = part(torus(tag + "Strap", (0, -0.20, -0.17), 0.335, 0.045, RUBBER, (math.radians(90), 0, 0)))
    st.scale = (1.0, 0.8, 1.0)
    part(rbox(tag + "Buckle", (0, -0.20, 0.14), (0.09, 0.06, 0.035), METAL, 0.015))
    part(torus(tag + "Cuff", (0, 0, 0.10), 0.23, 0.085, ORANGE))

legs = [
    ("R", Vector((0.36, 0, 0.78)), Vector((0.50, -0.04, 0.22)), Vector((0.55, -0.24, -0.42)), 8, -8),
    ("L", Vector((-0.36, 0, 0.78)), Vector((-0.50, -0.02, 0.22)), Vector((-0.56, -0.26, -0.42)), -8, 8),
]
for tag, h, k, a, yaw, pitch in legs:
    parent(sphere(tag + "Hip", h, (0.26, 0.26, 0.26), ORANGE, 16, 10))
    parent(capsule(tag + "Thigh", h, k, 0.25, SUIT))
    parent(sphere(tag + "Knee", k, (0.25, 0.25, 0.25), ORANGE, 16, 10))
    parent(capsule(tag + "Shin", k, a, 0.21, SUIT))
    make_boot(tag, a, yaw, pitch)

# Tail
tail_pts = [((0, 0.40, 0.92), 0.27), ((0.05, 0.82, 0.86), 0.24), ((0.26, 1.15, 0.98), 0.19),
            ((0.50, 1.38, 1.30), 0.14), ((0.55, 1.45, 1.72), 0.09), ((0.34, 1.36, 2.05), 0.04)]
cu = bpy.data.curves.new("TailCurve", 'CURVE'); cu.dimensions = '3D'; cu.resolution_u = 16
cu.bevel_depth = 1.0; cu.bevel_resolution = 5
sp = cu.splines.new('POLY'); sp.points.add(len(tail_pts)-1)
for p, (co, r) in zip(sp.points, tail_pts): p.co = (*co, 1); p.radius = r
tail = bpy.data.objects.new("Tail", cu); bpy.context.collection.objects.link(tail)
tail.data.materials.append(SKIN); parent(tail)
verts = []
for co, r in tail_pts:
    verts += [(co[0], co[1], co[2] + r*1.9), (co[0], co[1], co[2] - r*0.5)]
faces = [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(len(tail_pts)-1)]
me = bpy.data.meshes.new("FinMesh"); me.from_pydata(verts, [], faces); me.update()
fin = bpy.data.objects.new("DorsalFin", me); bpy.context.collection.objects.link(fin)
fin.data.materials.append(mat("Fin", (1.0, 0.5, 0.55), 0.6, sss=0.1)); smooth(fin); parent(fin)

# -----------------------------------------------------------------------------
# Welding torch
# -----------------------------------------------------------------------------
h0 = Vector((1.52, -0.52, 3.10)); h1 = Vector((1.70, -0.68, 3.52)); tip = Vector((1.84, -0.82, 3.82))
parent(cyl_between("TorchHandle", h0, h1, 0.085, RUBBER, 16))
parent(cyl_between("TorchGrip", h0.lerp(h1, 0.08), h0.lerp(h1, 0.45), 0.095, ORANGE, 16))
parent(rbox("Trigger", (1.60, -0.64, 3.30), (0.055, 0.09, 0.09), METAL, 0.015))
d = (tip - h1).normalized()
parent(cone("Nozzle", (h1 + tip)/2, 0.085, 0.032, (tip - h1).length, METAL, d.to_track_quat('Z','Y').to_euler()))
parent(cone("Flame", tip + d*0.24, 0.095, 0, 0.48, FLAME, d.to_track_quat('Z','Y').to_euler()))
parent(cone("FlameCore", tip + d*0.10, 0.05, 0, 0.26, CORE, d.to_track_quat('Z','Y').to_euler()))
for i in range(18):
    a = random.uniform(0, math.tau)
    sp = tip + d * random.uniform(0.05, 0.55) + Vector((math.cos(a), math.sin(a), random.uniform(-0.35, 0.45))) * random.uniform(0.05, 0.30)
    parent(sphere("Spark%d" % i, sp, (0.018, 0.018, 0.018), SPARK, 8, 4))
parent(tube("Cable", [(1.52, -0.52, 3.02), (1.32, -0.95, 2.62), (0.82, -0.85, 2.10), (0.25, 0.45, 2.0), (0.0, 0.80, 1.9)], 0.032, RUBBER))

# -----------------------------------------------------------------------------
# Moon ground with craters
# -----------------------------------------------------------------------------
bpy.ops.mesh.primitive_grid_add(x_subdivisions=90, y_subdivisions=90, size=70, location=(0, 0, -0.62))
ground = bpy.context.object; ground.name = "MoonGround"
craters = [(random.uniform(-20, 20), random.uniform(-20, 20), random.uniform(0.8, 3.5), random.uniform(0.05, 0.25)) for _ in range(22)]
for v in ground.data.vertices:
    x, y = v.co.x, v.co.y
    h = 0.035*math.sin(x*0.5)*math.cos(y*0.45) + 0.018*math.sin(x*1.7 + y*1.2)
    for cx, cy, r, dep in craters:
        dist = math.hypot(x-cx, y-cy)
        if dist < r:
            h -= dep * (1 - dist/r)
            if dist > r*0.8: h += dep*0.3
    v.co.z += h
smooth(ground)
GROUND = fabric_bump(mat("Moon Dust", (0.20, 0.20, 0.21), 0.96), scale=90, strength=0.35, distance=0.04)
ground.data.materials.append(GROUND)

# -----------------------------------------------------------------------------
# Saturn - natural colors, big rings
# -----------------------------------------------------------------------------
sat = bpy.data.objects.new("Saturn", None); bpy.context.collection.objects.link(sat)
sat.location = (2.0, 52, 3.5)
sat.rotation_euler = (math.radians(30), math.radians(-18), math.radians(-5))
R = 5.5
PL = mat("Saturn Bands", (0.64, 0.52, 0.42), 0.9)
nt = PL.node_tree
tex = nt.nodes.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value = 2.2
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
warp = nt.nodes.new('ShaderNodeMath'); warp.operation = 'MULTIPLY_ADD'; warp.inputs[1].default_value = 0.10
band = nt.nodes.new('ShaderNodeMath'); band.operation = 'MULTIPLY_ADD'; band.inputs[1].default_value = 0.5; band.inputs[2].default_value = 0.45
ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.interpolation = 'EASE'
cols = [(0.0, (0.22,0.16,0.32)), (0.2, (0.42,0.28,0.58)), (0.35, (0.66,0.46,0.78)),
        (0.5, (0.88,0.66,0.86)), (0.65, (0.52,0.42,0.72)), (0.8, (0.38,0.30,0.60)), (1.0, (0.20,0.14,0.30))]
els = ramp.color_ramp.elements
els[0].position, els[0].color = cols[0][0], (*cols[0][1], 1)
els[1].position, els[1].color = cols[-1][0], (*cols[-1][1], 1)
for pos, col in cols[1:-1]:
    e = els.new(pos); e.color = (*col, 1)
tn = nt.nodes.get('Principled BSDF')
nt.links.new(tex.outputs['Fac'], warp.inputs[0])
sep_in = nt.nodes.new('ShaderNodeTexCoord')
nt.links.new(sep_in.outputs['Object'], sep.inputs[0])
nt.links.new(sep.outputs[2], warp.inputs[2])
nt.links.new(warp.outputs[0], band.inputs[0])
nt.links.new(band.outputs[0], ramp.inputs[0])
nt.links.new(ramp.outputs[0], tn.inputs['Base Color'])
tn.inputs['Emission Color'].default_value = (0.5, 0.35, 0.6, 1)
tn.inputs['Emission Strength'].default_value = 0.4
planet = sphere("Planet", (0, 0, 0), (R, R, R*0.94), PL, 64, 32); planet.parent = sat

def annulus(name, r0, r1, material, seg=192):
    verts, faces = [], []
    for i in range(seg):
        a = math.tau*i/seg; c, s = math.cos(a), math.sin(a)
        verts += [(c*r0, s*r0, 0), (c*r1, s*r1, 0)]
    for i in range(seg):
        j = (i+1) % seg
        faces.append((2*i, 2*i+1, 2*j+1, 2*j))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(material); o.parent = sat
    return o

rings = [(1.20,1.30,(0.52,0.44,0.40)), (1.33,1.48,(0.76,0.66,0.54)),
         (1.52,1.66,(0.92,0.84,0.70)), (1.70,1.80,(0.68,0.58,0.50)),
         (1.84,1.90,(0.96,0.92,0.84)), (1.96,2.10,(0.62,0.54,0.48))]
for i, (a, b, col) in enumerate(rings):
    rm = mat("RingMat%d" % i, col, 0.85, emit=col, emit_strength=0.25)
    annulus("Ring%d" % i, R*a, R*b, rm)
for i in range(90):
    a = random.uniform(0, math.tau); rad = R*random.uniform(1.2, 2.65)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=random.uniform(0.02, 0.06),
                                          location=(math.cos(a)*rad, math.sin(a)*rad, random.uniform(-0.03, 0.03)))
    rk = bpy.context.object; rk.name = "RingRock%d" % i
    rk.data.materials.append(mat("RockMat", (0.8,0.78,0.74), 0.8)); rk.parent = sat
sphere("TinyMoon", (math.cos(math.radians(-55))*R*3.15, math.sin(math.radians(-55))*R*3.15, 0),
       (0.35,0.35,0.35), mat("TinyMoonMat", (0.9, 0.55, 0.6), 0.8), 24, 12).parent = sat

# Stars
STAR = mat("Star", (1,1,1), 0.5, emit=(1,1,1), emit_strength=2)
for i in range(200):
    th = random.uniform(0, math.tau); ph = math.acos(random.uniform(-0.4, 1.0)); r = random.uniform(55, 90)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=random.uniform(0.05, 0.14),
        location=(r*math.sin(ph)*math.cos(th), r*math.sin(ph)*math.sin(th)+10, r*math.cos(ph)+5))
    st = bpy.context.object; st.name = "Star%d" % i; st.data.materials.append(STAR)

# -----------------------------------------------------------------------------
# Pose, cinematic lights, camera with depth of field
# -----------------------------------------------------------------------------
root.rotation_euler = (math.radians(3), math.radians(-6), math.radians(-7))
root.location = (0, 0, 0.02)

def area(name, loc, energy, color, size, target=(0, 0, 1.9), glossy=True):
    ld = bpy.data.lights.new(name, 'AREA'); ld.energy = energy; ld.color = color
    ld.shape = 'DISK'; ld.size = size
    o = bpy.data.objects.new(name, ld); bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - o.location).to_track_quat('-Z','Y').to_euler()
    o.visible_glossy = glossy
    return o

area("KeyWarm", (4.5, -6, 8), 900, (1.0, 0.86, 0.72), 5, glossy=False)
area("FillCool", (-6, -4, 4), 350, (0.55, 0.72, 1.0), 6, glossy=False)
area("RimCyan", (1.5, 5, 6), 700, (0.35, 0.82, 1.0), 3, glossy=True)
area("TopSoft", (0, -1, 10), 220, (1, 0.95, 0.9), 7, glossy=False)
area("TorchGlow", (2.6, -2.2, 4.4), 240, (0.35, 0.8, 1), 1.8, target=(1.84, -0.82, 3.82), glossy=False)

bpy.ops.object.camera_add(location=(0.7, -8.6, 3.9))
cam = bpy.context.object; cam.name = "Camera"
cam.rotation_euler = (Vector((0, 0, 1.90)) - cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens = 52
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = (cam.location - Vector((0, -0.4, 3.0))).length
cam.data.dof.aperture_fstop = 4.0
bpy.context.scene.camera = cam

s = bpy.context.scene
s.render.engine = 'CYCLES'
s.cycles.samples = 96
s.cycles.use_denoising = True
s.render.resolution_x = 900
s.render.resolution_y = 900
s.render.image_settings.file_format = 'PNG'
s.view_settings.view_transform = 'AgX'
try:
    s.view_settings.look = 'AgX - Medium High Contrast'
except Exception:
    try:
        s.view_settings.look = 'Medium High Contrast'
    except Exception:
        pass
w = s.world or bpy.data.worlds.new("World"); s.world = w; w.use_nodes = True
bg = w.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (0.008, 0.012, 0.03, 1)
bg.inputs[1].default_value = 0.7

s.render.filepath = r"C:\Users\Noah\Downloads\Weiss ich nicht\axolotl_space\axolotl_pixar_blender.png"
bpy.ops.wm.save_as_mainfile(filepath=r"C:\Users\Noah\Downloads\Weiss ich nicht\axolotl_space\axolotl_pixar_blender.blend")
bpy.ops.render.render(write_still=True)
print("PIXAR_DONE")
