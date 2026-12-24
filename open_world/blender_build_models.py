"""Erzeugt GLB-Modelle fuer Ultimate Open World (headless Blender 5.x).
Aufruf: blender.exe --background --factory-startup --python blender_build_models.py -- <ausgabedir>
"""
import bpy, math, sys, os
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.dirname(__file__)
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color, metallic=0.0, rough=0.6, emission=None, power=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*color, 1)
    bs.inputs['Metallic'].default_value = metallic
    bs.inputs['Roughness'].default_value = rough
    if emission:
        bs.inputs['Emission Color'].default_value = (*emission, 1)
        bs.inputs['Emission Strength'].default_value = power
    m.diffuse_color = (*color, 1)
    return m

def mesh_obj(name, verts, faces, material, loc=(0, 0, 0), rot=(0, 0, 0), coll=None):
    me = bpy.data.meshes.new(name + '_mesh')
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    (coll or bpy.context.scene.collection).objects.link(ob)
    ob.location = loc
    ob.rotation_euler = rot
    if material:
        ob.data.materials.append(material)
    return ob

def cube(name, size, loc, material, coll=None, bevel=0.0, rot=(0, 0, 0)):
    sx, sy, sz = size
    v = [(x*sx/2, y*sy/2, z*sz/2) for z in (-1, 1) for y in (-1, 1) for x in (-1, 1)]
    f = [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    ob = mesh_obj(name, v, f, material, loc, rot, coll)
    if bevel:
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        mod = ob.modifiers.new('bev', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        bpy.ops.object.modifier_apply(modifier=mod.name)
        ob.select_set(False)
    return ob

def cyl(name, r, h, loc, material, coll=None, rot=(0, 0, 0), vertices=20):
    v = []
    for i in range(vertices):
        a = i / vertices * math.tau
        v.append((r*math.cos(a), r*math.sin(a), -h/2))
        v.append((r*math.cos(a), r*math.sin(a),  h/2))
    f = []
    for i in range(vertices):
        j = (i+1) % vertices
        f.append((2*i, 2*j, 2*j+1, 2*i+1))
    f.append(tuple(2*i+1 for i in range(vertices)))
    f.append(tuple(2*i for i in range(vertices-1, -1, -1)))
    return mesh_obj(name, v, f, material, loc, rot, coll)

def UVsphere(name, r, loc, material, coll=None, scale=(1,1,1), rings=10, segs=16):
    v = []
    for i in range(rings+1):
        phi = math.pi * i / rings
        for j in range(segs):
            th = math.tau * j / segs
            v.append((r*math.sin(phi)*math.cos(th)*scale[0],
                      r*math.sin(phi)*math.sin(th)*scale[1],
                      r*math.cos(phi)*scale[2]))
    f = []
    for i in range(rings):
        for j in range(segs):
            a = i*segs+j; b = i*segs+(j+1)%segs
            f.append((a, b, b+segs, a+segs))
    return mesh_obj(name, v, f, material, loc, (0,0,0), coll)

def limb(name, size, joint, material, coll):
    """Arm/Bein mit Ursprung am Gelenk, Geometrie nach unten."""
    sx, sy, sz = size
    v = [(x*sx/2, y*sy/2, z*sz/2 - sz/2) for z in (-1,1) for y in (-1,1) for x in (-1,1)]
    f = [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    return mesh_obj(name, v, f, material, joint, (0,0,0), coll)

def new_coll(name):
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c

def export(coll, filename):
    bpy.ops.object.select_all(action='DESELECT')
    for ob in coll.all_objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = next(iter(coll.all_objects))
    path = os.path.join(OUT, filename)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True,
                              export_apply=True, export_yup=True)
    print('EXPORTED', path, os.path.getsize(path))
    bpy.data.collections.remove(coll)

# ---------------- SPORTWAGEN ----------------
c = new_coll('CarSport')
paint = mat('Paint', (0.78, 0.12, 0.14), metallic=.75, rough=.24)
glass = mat('Glass', (0.18, 0.32, 0.42), metallic=.35, rough=.08)
tire = mat('Tire', (0.04, 0.045, 0.05), rough=.9)
rim = mat('Rim', (0.72, 0.75, 0.79), metallic=.9, rough=.2)
dark = mat('Dark', (0.06, 0.07, 0.08), rough=.8)
head = mat('Headlight', (1, .95, .8), emission=(1, .88, .6), power=2.2)
tail = mat('Taillight', (.9, .05, .08), emission=(1, .05, .08), power=1.8)
plate = mat('Plate', (.9, .92, .94), rough=.4)

cube('Body', (2.0, 4.35, .72), (0, 0, .62), paint, c, bevel=.22)
cube('Cabin', (1.72, 2.0, .62), (0, .1, 1.22), glass, c, bevel=.18)
cube('Roof', (1.7, 1.8, .12), (0, .1, 1.56), paint, c, bevel=.06)
cube('Hood', (1.85, 1.15, .16), (0, -1.5, 1.0), paint, c, bevel=.08)
cube('Grille', (1.2, .12, .32), (0, -2.2, .58), dark, c, bevel=.04)
cube('PlateFront', (.62, .05, .18), (0, -2.27, .5), plate, c)
cube('PlateRear', (.62, .05, .18), (0, 2.2, .55), plate, c)
for s in (-1, 1):
    cube('Headlight_' + str(s), (.42, .1, .22), (s*.7, -2.2, .78), head, c, bevel=.03)
    cube('Taillight_' + str(s), (.42, .1, .2), (s*.7, 2.2, .8), tail, c, bevel=.03)
    cube('Mirror_' + str(s), (.26, .18, .14), (s*1.08, -.55, 1.24), paint, c, bevel=.04)
    for y in (-1.45, 1.45):
        cyl('Tire_%s_%s' % (s, y), .49, .3, (s*1.0, y, .52), tire, c, rot=(0, math.pi/2, 0))
        cyl('Rim_%s_%s' % (s, y), .29, .32, (s*1.02, y, .52), rim, c, rot=(0, math.pi/2, 0))
cube('Spoiler', (1.7, .26, .08), (0, 2.0, 1.5), paint, c, bevel=.03)
for s in (-1, 1):
    cube('SpoilerFoot_' + str(s), (.09, .12, .32), (s*.7, 2.0, 1.3), dark, c)
# --- Extra-Details ---
for s in (-1, 1):
    cube('DoorSeamFront_%s'%s, (.03, .9, .02), (s*1.01, -.55, .82), dark, c)
    cube('DoorSeamRear_%s'%s, (.03, .9, .02), (s*1.01, .75, .82), dark, c)
    cube('DoorHandle_%s'%s, (.05, .22, .06), (s*1.03, -.05, 1.05), rim, c, bevel=.02)
    cube('SideSkirt_%s'%s, (.1, 2.2, .12), (s*1.0, 0, .32), dark, c)
    cyl('Exhaust_%s'%s, .13, .5, (s*.62, 2.22, .42), rim, c, rot=(math.pi/2,0,0), vertices=12)
    cyl('Brake_%s_%s'%(s,-1.45), .34, .05, (s*1.03,-1.45,.52), dark, c, rot=(0,math.pi/2,0))
    cyl('Brake_%s_%s'%(s,1.45), .34, .05, (s*1.03,1.45,.52), dark, c, rot=(0,math.pi/2,0))
    for k in range(5):
        a=k/5*math.tau
        UVsphere('Lug_%s_%s_%s'%(s,-1.45,k), .045,
                 (s*1.06, -1.45+math.cos(a)*.18, .52+math.sin(a)*.18), rim, c, rings=4, segs=6)
cube('WiperL', (.9, .05, .04), (-.45, -1.05, 1.02), dark, c, rot=(0,0,.12))
cube('WiperR', (.9, .05, .04), (.45, -1.05, 1.02), dark, c, rot=(0,0,.12))
cube('SeatL', (.62, .7, .16), (-.45, .15, 1.05), dark, c, bevel=.08)
cube('SeatR', (.62, .7, .16), (.45, .15, 1.05), dark, c, bevel=.08)
cyl('SteeringWheel', .22, .05, (-.45, -.55, 1.25), dark, c, rot=(math.pi/3,0,0))
cube('FogLampL', (.22, .08, .12), (-.62, -2.23, .42), head, c, bevel=.02)
cube('FogLampR', (.22, .08, .12), (.62, -2.23, .42), head, c, bevel=.02)
export(c, 'Car_Sport.glb')

# ---------------- CHARAKTER ----------------
c = new_coll('Character')
skin = mat('Skin', (.72, .49, .34), rough=.75)
hair = mat('Hair', (.09, .06, .045), rough=.8)
jacket = mat('Jacket', (.58, .12, .22), rough=.72)
jeans = mat('Jeans', (.13, .16, .22), rough=.85)
shoe = mat('Shoes', (.05, .055, .06), rough=.7)
shades = mat('Shades', (.03, .035, .05), metallic=.6, rough=.1)
gold = mat('Gold', (.85, .66, .3), metallic=.9, rough=.2)

cube('Torso', (.95, .55, 1.05), (0, 0, 1.34), jacket, c, bevel=.12)
cube('Belt', (.95, .56, .12), (0, 0, 1.02), shoe, c, bevel=.03)
UVsphere('Head', .32, (0, 0, 2.18), skin, c, (1, .93, 1.05))
UVsphere('Hair', .345, (0, .02, 2.38), hair, c, (1.02, 1.0, .55))
cyl('Ponytail', .11, .62, (0, .34, 2.34), hair, c, rot=(math.pi/5, 0, 0))
for s in (-1, 1):
    limb('Arm%s' % ('L' if s < 0 else 'R'), (.24, .26, .95), (s*.6, 0, 1.8), jacket, c)
    limb('Leg%s' % ('L' if s < 0 else 'R'), (.3, .34, .92), (s*.25, 0, .96), jeans, c)
    cube('Shoe%s' % ('L' if s < 0 else 'R'), (.34, .5, .16), (s*.25, -.08, .08), shoe, c, bevel=.04)
    cube('Lens%s' % ('L' if s < 0 else 'R'), (.19, .06, .15), (s*.13, -.3, 2.2), shades, c, bevel=.02)
    UVsphere('Earring%s' % ('L' if s < 0 else 'R'), .05, (s*.34, -.02, 2.08), gold, c)
cube('GlassesBridge', (.08, .05, .05), (0, -.32, 2.2), shades, c)
cube('JacketCollar', (.95, .58, .16), (0, 0, 1.84), shoe, c, bevel=.04)
# --- Extra-Details ---
for s in (-1, 1):
    UVsphere('Eye%s'%s, .045, (s*.13, -.295, 2.205), mat('EyeWhite',(.9,.9,.88),rough=.4), c, rings=5, segs=8)
    UVsphere('Pupil%s'%s, .022, (s*.13, -.325, 2.205), shades, c, rings=5, segs=8)
    cube('Brow%s'%s, (.13, .04, .035), (s*.13, -.31, 2.29), hair, c)
    UVsphere('Ear%s'%s, .075, (s*.32, 0, 2.18), skin, c, rings=5, segs=8)
    UVsphere('Hand%s'%s, .15, (s*.6, 0, .9), skin, c, rings=6, segs=10)
    cube('Lapel%s'%s, (.18, .08, .62), (s*.18, -.29, 1.45), jacket, c, bevel=.03)
    cube('Pocket%s'%s, (.22, .05, .16), (s*.26, -.29, 1.16), shoe, c)
    cube('BeltLoop%s'%s, (.06, .06, .12), (s*.3, -.29, 1.03), shoe, c)
cyl('Nose', .05, .14, (0, -.3, 2.13), skin, c, rot=(math.pi/2,0,0), vertices=10)
cube('Mouth', (.13, .025, .04), (0, -.305, 2.02), mat('Mouth',(.45,.2,.2),rough=.8), c)
cyl('PonytailTie', .13, .08, (0, .34, 2.36), gold, c)
cube('Zipper', (.025, .05, .8), (0, -.3, 1.42), gold, c)
export(c, 'Character.glb')

# ---------------- BAUM ----------------
c = new_coll('Tree')
bark = mat('Bark', (.32, .21, .13), rough=.95)
leaf = mat('Leaves', (.22, .48, .2), rough=.9)
leaf2 = mat('Leaves2', (.28, .55, .24), rough=.9)
cyl('Trunk', .38, 5.2, (0, 0, 2.6), bark, c, vertices=12)
UVsphere('Canopy1', 2.7, (0, 0, 6.1), leaf, c, (1, 1, .95))
UVsphere('Canopy2', 2.1, (.5, -.3, 7.8), leaf2, c)
UVsphere('Canopy3', 1.6, (-.6, .4, 8.8), leaf, c)
export(c, 'Tree.glb')

# ---------------- STRASSENLATERNE ----------------
c = new_coll('StreetLamp')
metal = mat('Metal', (.36, .39, .42), metallic=.7, rough=.45)
glow = mat('Lamp', (1, .86, .6), emission=(1, .8, .45), power=3.0)
cyl('Pole', .18, 8, (0, 0, 4), metal, c, vertices=12)
cube('Arm', (2.6, .14, .14), (-1.3, 0, 7.9), metal, c)
UVsphere('Bulb', .35, (-2.6, 0, 7.65), glow, c, (1, 1, .7))
export(c, 'StreetLamp.glb')

print('DONE')
