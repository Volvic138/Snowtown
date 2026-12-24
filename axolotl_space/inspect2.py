import bpy
from mathutils import Vector
for o in bpy.data.objects:
    if o.name.startswith(('Star','RingRock','Spark')):
        continue
    p = o.matrix_world.translation
    if 0.8 < p.x < 2.5 and 2.3 < p.z < 3.6:
        print(o.name, tuple(round(v,2) for v in p), o.type)
