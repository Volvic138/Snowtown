"""Zweite Modell-Batch fuer Ultimate Open World (Blender 5.x, headless)."""
import bpy, math, sys, os
OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.dirname(__file__)
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color, metallic=0.0, rough=0.6, emission=None, power=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*color, 1)
    bs.inputs['Metallic'].default_value = metallic
    bs.inputs['Roughness'].default_value = rough
    if emission:
        bs.inputs['Emission Color'].default_value = (*emission, 1)
        bs.inputs['Emission Strength'].default_value = power
    m.diffuse_color = (*color, 1); return m

def obj(name, verts, faces, material, loc=(0,0,0), rot=(0,0,0), coll=None):
    me = bpy.data.meshes.new(name+'_mesh'); me.from_pydata(verts, [], faces); me.update()
    ob = bpy.data.objects.new(name, me); (coll or bpy.context.scene.collection).objects.link(ob)
    ob.location = loc; ob.rotation_euler = rot
    if material: ob.data.materials.append(material)
    return ob

def cube(name, size, loc, material, coll=None, bevel=0.0, rot=(0,0,0)):
    sx,sy,sz = size
    v=[(x*sx/2,y*sy/2,z*sz/2) for z in (-1,1) for y in (-1,1) for x in (-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=obj(name,v,f,material,loc,rot,coll)
    if bevel:
        bpy.context.view_layer.objects.active=o; o.select_set(True)
        m=o.modifiers.new('bev','BEVEL'); m.width=bevel; m.segments=3
        bpy.ops.object.modifier_apply(modifier=m.name); o.select_set(False)
    return o

def cyl(name, r, h, loc, material, coll=None, rot=(0,0,0), seg=16):
    v=[]
    for i in range(seg):
        a=i/seg*math.tau
        v += [(r*math.cos(a), r*math.sin(a), -h/2), (r*math.cos(a), r*math.sin(a), h/2)]
    f=[]
    for i in range(seg):
        j=(i+1)%seg; f.append((2*i,2*j,2*j+1,2*i+1))
    f.append(tuple(2*i+1 for i in range(seg)))
    f.append(tuple(2*i for i in range(seg-1,-1,-1)))
    return obj(name,v,f,material,loc,rot,coll)

def sphere(name, r, loc, material, coll=None, scale=(1,1,1), rings=8, segs=14):
    v=[]
    for i in range(rings+1):
        phi=math.pi*i/rings
        for j in range(segs):
            th=math.tau*j/segs
            v.append((r*math.sin(phi)*math.cos(th)*scale[0], r*math.sin(phi)*math.sin(th)*scale[1], r*math.cos(phi)*scale[2]))
    f=[]
    for i in range(rings):
        for j in range(segs):
            a=i*segs+j; b=i*segs+(j+1)%segs; f.append((a,b,b+segs,a+segs))
    return obj(name,v,f,material,loc,(0,0,0),coll)

def cone(name, r, h, loc, material, coll=None, seg=4):
    v=[(r*math.cos(i/seg*math.tau), r*math.sin(i/seg*math.tau), -h/2) for i in range(seg)]+[(0,0,h/2)]
    f=[(i,(i+1)%seg,seg) for i in range(seg)]+[tuple(range(seg-1,-1,-1))]
    return obj(name,v,f,material,loc,(0,0,0),coll)

def coll(name):
    c=bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c); return c

def export(c, filename):
    bpy.ops.object.select_all(action='DESELECT')
    for o in c.all_objects: o.select_set(True)
    bpy.context.view_layer.objects.active=next(iter(c.all_objects))
    p=os.path.join(OUT,filename)
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
    print('EXPORTED', filename, os.path.getsize(p)); bpy.data.collections.remove(c)

PAINT=mat('Paint',(0.85,0.85,0.87),.7,.3)
GLASS=mat('Glass',(0.16,0.3,0.4),.4,.1)
TIRE=mat('Tire',(0.03,0.035,0.04),rough=.9)
RIM=mat('Rim',(0.65,0.68,0.72),.9,.25)
DARK=mat('Dark',(0.06,0.07,0.08),rough=.8)
LAMP=mat('Lamp',(1,.94,.78),emission=(1,.9,.65),power=2)
RED=mat('Red',(.9,.05,.08),emission=(1,.05,.08),power=1.6)
YELLOW=mat('Yellow',(.95,.7,.1),emission=(1,.7,.1),power=1.2)
GREEN=mat('Green',(.1,.8,.3),emission=(.1,1,.3),power=1.2)
WOOD=mat('Wood',(.35,.23,.14),rough=.9)
WALL=mat('Wall',(.82,.78,.7),rough=.85)
ROOF=mat('Roof',(.42,.23,.2),rough=.9)
METAL=mat('Metal',(.5,.54,.58),.8,.4)

# ---- LKW ----
c=coll('Truck')
cube('Cab',(2.6,2.4,2.6),(0,-2.6,1.8),PAINT,c,bevel=.2)
cube('Cargo',(2.7,5.2,3.0),(0,.8,2.4),mat('CargoWhite',(.88,.89,.9),rough=.7),c,bevel=.15)
cube('Windshield',(2.2,.1,1.0),(0,-3.82,2.3),GLASS,c)
for s in (-1,1):
    cube('Mirror%s'%s,(.3,.2,.25),(s*1.45,-3.2,2.4),DARK,c,bevel=.04)
    cube('Head%s'%s,(.4,.1,.25),(s*.9,-3.85,1.15),LAMP,c)
    cube('Tail%s'%s,(.35,.1,.2),(s*.9,3.45,1.0),RED,c)
    for y in (-2.7,-.8,1.8,2.8):
        cyl('Wheel%s%s'%(s,y),.62,.34,(s*1.35,y,.65),TIRE,c,rot=(0,math.pi/2,0))
        cyl('Hub%s%s'%(s,y),.34,.36,(s*1.38,y,.65),RIM,c,rot=(0,math.pi/2,0))
export(c,'Truck.glb')

# ---- BUS ----
c=coll('Bus')
cube('Body',(2.8,11.2,3.1),(0,0,1.9),mat('BusPaint',(.85,.68,.2),.5,.4),c,bevel=.25)
cube('Stripe',(2.85,11.25,.3),(0,0,1.15),mat('Stripe',(.15,.2,.28),rough=.6),c)
for y in [i*.85-3.4 for i in range(9)]:
    for s in (-1,1): cube('Win%s%s'%(s,y),(.06,7.0,.85),(s*1.42,y,2.5),GLASS,c)
cube('FrontWin',(2.2,.08,1.1),(0,-5.65,2.5),GLASS,c)
cube('Destination',(1.9,.08,.35),(0,-5.67,3.22),DARK,c)
for s in (-1,1):
    cube('Head%s'%s,(.45,.1,.25),(s*.95,-5.65,1.15),LAMP,c)
    cube('Tail%s'%s,(.4,.1,.2),(s*.95,5.65,1.15),RED,c)
    for y in (-3.8,3.6):
        cyl('Wheel%s%s'%(s,y),.62,.34,(s*1.42,y,.65),TIRE,c,rot=(0,math.pi/2,0))
        cyl('Hub%s%s'%(s,y),.34,.36,(s*1.45,y,.65),RIM,c,rot=(0,math.pi/2,0))
export(c,'Bus.glb')

# ---- MOTORRAD ----
c=coll('Bike')
for y in (-.82,.82):
    cyl('Wheel%s'%y,.5,.2,(0,y,.5),TIRE,c,rot=(0,math.pi/2,0))
    cyl('Hub%s'%y,.28,.22,(0,y,.5),RIM,c,rot=(0,math.pi/2,0))
cyl('Frame',.1,1.7,(0,0,1.1),METAL,c,rot=(math.pi/2,0,0))
cyl('Fork',.08,1.1,(0,-.65,1.15),METAL,c,rot=(math.pi/4,0,0))
cube('Tank',(.55,.9,.5),(0,-.05,1.35),mat('BikePaint',(.8,.15,.15),.75,.25),c,bevel=.18)
cube('Seat',(.45,.7,.16),(0,.45,1.45),DARK,c,bevel=.06)
cube('Handle',(.85,.1,.1),(0,-.75,1.75),METAL,c)
cube('Light',(.3,.1,.25),(0,-.9,1.5),LAMP,c)
export(c,'Bike.glb')

# ---- BOOT ----
c=coll('Boat')
cube('Hull',(2.5,6.4,.95),(0,0,.45),mat('HullWhite',(.92,.93,.94),.3,.35),c,bevel=.35)
cube('Deck',(2.1,4.6,.12),(0,.2,.98),WOOD,c,bevel=.05)
cube('Cabin',(1.9,2.0,1.25),(0,.6,1.65),mat('CabinWhite',(.95,.95,.93),.3,.3),c,bevel=.2)
cube('Wind',(1.7,.08,.7),(0,-.45,1.8),GLASS,c)
cube('Console',(1.4,.5,.5),(0,-1.3,1.4),DARK,c,bevel=.08)
for s in (-1,1):
    cyl('Rail%s'%s,.04,4.6,(s*1.15,.2,1.5),METAL,c,rot=(math.pi/2,0,0))
    cube('Seat%s'%s,(.55,1.2,.4),(s*.6,-.1,1.25),mat('Seat',(.2,.25,.32),rough=.8),c,bevel=.08)
export(c,'Boat.glb')

# ---- FLUGZEUG ----
c=coll('Plane')
cyl('Fuselage',.85,8.5,(0,0,0),mat('PlaneWhite',(.94,.95,.96),.35,.28),c,rot=(math.pi/2,0,0))
cube('Wing',(12,2.0,.2),(0,.4,-.4),mat('PlaneWhite',(.94,.95,.96),.35,.28),c,bevel=.08)
cube('TailWing',(4.2,1.2,.18),(0,3.7,0),mat('PlaneWhite',(.94,.95,.96),.35,.28),c,bevel=.06)
cube('Fin',(.18,1.5,2.0),(0,3.5,1.0),mat('PlaneAccent',(.2,.45,.75),.4,.3),c,bevel=.05)
cube('Cockpit',(1.1,1.7,.7),(0,-1.6,.65),GLASS,c,bevel=.25)
cyl('PropellerHub',.18,.3,(0,-4.3,0),METAL,c,rot=(math.pi/2,0,0))
cube('Propeller',(.15,2.8,.12),(0,-4.45,0),DARK,c)
export(c,'Plane.glb')

# ---- HAUS ----
c=coll('House')
cube('Walls',(9,8,5),(0,0,2.5),WALL,c,bevel=.12)
cone('Roof',7.2,3.6,(0,0,6.6),ROOF,c,seg=4)
cube('Door',(1.6,.2,2.9),(0,-4.05,1.45),WOOD,c)
cube('Porch',(4,.14,1.6),(0,-4.8,.1),mat('Concrete',(.7,.7,.68),rough=.9),c)
for s in (-1,1):
    cube('Window%s'%s,(1.8,.15,1.5),(s*2.7,-4.05,3.0),GLASS,c,bevel=.05)
    cube('Shutter%s'%s,(.35,.16,1.6),(s*3.85,-4.08,3.0),ROOF,c)
cube('Chimney',(1,1,2.4),(2.6,1.6,7.6),ROOF,c)
export(c,'House.glb')

# ---- TURM ----
c=coll('Tower')
cube('Base',(14,14,26),(0,0,13),mat('TowerGlass',(.18,.28,.38),.45,.18),c,bevel=.3)
cube('Mid',(11,11,22),(0,0,37),mat('TowerGlass2',(.22,.33,.43),.45,.18),c,bevel=.25)
cube('Top',(8,8,14),(0,0,55),mat('TowerGlass',(.18,.28,.38),.45,.18),c,bevel=.2)
for z,side in ((13,15),(37,12),(55,9)):
    cube('Band%s'%z,(side,side,.3),(0,0,z),METAL,c)
cyl('Antenna',.14,7,(0,0,66),METAL,c,seg=8)
sphere('Beacon',.5,(0,0,70),RED,c)
export(c,'Tower.glb')

# ---- BANK ----
c=coll('Bench')
cube('Seat',(2.2,.7,.14),(0,0,.55),WOOD,c,bevel=.04)
cube('Back',(2.2,.7,.14),(0,.3,1.1),WOOD,c,bevel=.04)
for s in (-1,1): cube('Leg%s'%s,(.14,.7,.5),(s*.9,0,.25),METAL,c)
export(c,'Bench.glb')

# ---- AMPEL ----
c=coll('TrafficLight')
cyl('Pole',.14,5.2,(0,0,2.6),METAL,c,seg=10)
cube('Box',(.5,.38,1.4),(0,0,5.0),DARK,c,bevel=.08)
sphere('Red',.16,(0,-.21,5.45),RED,c)
sphere('Yellow',.16,(0,-.21,5.0),YELLOW,c)
sphere('Green',.16,(0,-.21,4.55),GREEN,c)
export(c,'TrafficLight.glb')
print('DONE')
