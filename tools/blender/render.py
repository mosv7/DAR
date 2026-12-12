"""Render one self-contained scene exported from DAR with local Blender."""
from pathlib import Path
import sys
import json
import struct
import bpy

source, output, width, height, samples, denoise = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(Path(source).resolve()))
scene = bpy.context.scene
scene.camera = next(obj for obj in scene.objects if obj.type == 'CAMERA')
scene.render.engine = 'CYCLES'
scene.cycles.samples = int(samples)
scene.cycles.use_denoising = denoise == "1"
scene.render.resolution_x = int(width)
scene.render.resolution_y = int(height)
scene.render.resolution_percentage = 100
# Preserve the exported vertical frame when changing the output aspect ratio.
with open(source, "rb") as stream:
    stream.seek(12)
    size, kind = struct.unpack("<II", stream.read(8))
    if kind != 0x4E4F534A:
        raise ValueError("Missing GLB metadata")
    lens = json.loads(stream.read(size))["cameras"][0]
aspect = max(1, int(width) / int(height))
if lens["type"] == "orthographic":
    ortho = lens["orthographic"]
    scene.camera.data.ortho_scale = 2 * max(ortho["xmag"], ortho["ymag"] * aspect)
else:
    scene.camera.data.sensor_fit = "VERTICAL"
    scene.camera.data.angle_y = lens["perspective"]["yfov"]
scene.render.image_settings.file_format = 'PNG'
scene.world = bpy.data.worlds.new('Daylight')
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes.get('Background')
sky.inputs['Color'].default_value = (0.98, 0.91, 0.79, 1)
sky.inputs['Strength'].default_value = 0.65
for obj in scene.objects:
    if obj.type == 'LIGHT':
        if obj.data.type == 'SUN':
            obj.data.angle = 0.12
            obj.data.energy = min(6, obj.data.energy * 683)
        else:
            obj.data.energy = min(400, obj.data.energy * 120)
scene.render.filepath = str(Path(output).resolve())
bpy.ops.render.render(write_still=True)
