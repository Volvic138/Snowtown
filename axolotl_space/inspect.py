import bpy
from mathutils import Vector
items = []
for o in bpy.data.objects:
    if o.type != 'MESH' or o.name.startswith('Star') or o.name.endswith('_OL'):
        continue
    corners = [o.matrix_world @ Vector(c) for c in o.bound_box]
    mn = Vector((min(c.x for c in corners), min(c.y for c in corners), min(c.z for c in corners)))
    mx = Vector((max(c.x for c in corners), max(c.y for c in corners), max(c.z for c in corners)))
    dim = mx - mn
    vol = dim.x * dim.y * dim.z
    items.append((vol, o.name, tuple(round(v, 2) for v in dim), tuple(round(v, 2) for v in mn)))
for vol, name, dim, mn in sorted(items, reverse=True)[:20]:
    print(f"{name:22s} vol={vol:7.2f} dim={dim} min={mn}")
