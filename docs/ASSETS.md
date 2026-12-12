# Asset provenance

The supplied apartment image informs the composition and art direction. No pixels from it ship in the viewport or thumbnails. DM Sans is bundled through Fontsource (OFL). Lucide icons use the ISC license.

The 26 furniture, cabinetry, bathroom, lighting, plant and accessory definitions and two architectural components are original procedural geometry for this workspace. No external model license is required for them. The WebP catalog images are built from the same meshes as the scene. Rebuild them with `node tools/thumbnails.mjs` after installing Chromium. Canvas-based wood, tile, fabric grain, ambient gradients and the framed artwork are generated locally.

## Local import

Use only files you own or are licensed to use. The Imported category accepts self-contained GLB and glTF 2.0 static triangle meshes with embedded buffers. It preserves flat base color, vertex colors and node transforms. A centered bottom pivot and editable real-world dimensions are derived from the bounds. Specify source units before placement. Texture images, animations, skins, compression extensions, external files, sparse accessors and zero-volume meshes are unsupported. Complex authored shading is simplified. The original binary is stored separately by SHA-256. Catalog entries are registered when imported or when opening a design referencing them.

Limits include 8 MB per input, 100,000 triangles per imported scene, 500 nodes, up to 12 distinct imported models per design and 16 MB per portable file. Tracing images are PNG or JPEG up to 24 megapixels with at most 10,000 pixels per side. Removing references does not immediately garbage-collect local asset records, so undo and independent copies can still use them.
