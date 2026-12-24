import bpy
for o in bpy.data.objects:
    if o.name.endswith('_OL'):
        o.hide_render = True
s = bpy.context.scene
s.cycles.samples = 16
s.render.resolution_x = 600
s.render.resolution_y = 600
s.render.filepath = r"C:\Users\Noah\Downloads\Weiss ich nicht\axolotl_space\test_no_outline.png"
bpy.ops.render.render(write_still=True)
