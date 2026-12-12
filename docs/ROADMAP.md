# Roadmap · 2026-12-12

| Milestone | Delivered and exercised | Open scope |
| --- | --- | --- |
| 0 · Foundations | Strict schema, integer units, persistence boundary, tests and locks | Maintain validation on schema changes |
| 1 · Working slice | Room creation through editing, reload, undo, export and import into a fresh profile | Retain the complete regression |
| 2 · Plan editor | Shared walls, polygon discovery, junctions, stepped offsets, snapping, wall locks, tracing, dimensions and structural pieces | Nested islands and arbitrary solid booleans remain unsupported |
| 3 · Furniture and materials | 47 procedural models, static GLB/glTF import, previews, selection, grouping, textures, normal maps, UV controls, finishes and surface placement | Embedded PNG and JPEG, Meshopt and editable material slots are supported in 0.3. Draco, animation and advanced material extensions are outside this import profile |
| 4 · Visualization | Interactive cutaway, perspective views, walk, solar and lamp controls, section, isolation, ceilings, adaptive orbit resolution, high-quality reflections, spotlights, strip lighting and hardware sampling | Validate low-end hardware and larger scenes. Interior lighting is approximate |
| 5 · Spatial intelligence | Overlap, wall gaps, nearest object, access checks, window obstruction, sweeps, route map and clearance advice | Round tables and sectional sofas have fitted footprints. Other objects use envelopes. Door movement is sampled |
| 6 · Projects and estimates | Editable packages, shopping CSV, print to PDF, local snapshots and comparisons, thumbnails, portable archives, recovery and stale-write checks | Version history stays local. Normal desktop close waits for queued saves. Forced termination may lose pending edits |
| 7 · Windows and rendering | Tauri 2, SQLite, native save dialogs, NSIS package, extracted executable test and local Blender Cycles render | Clean Windows install, upgrade, uninstall and signing remain unverified |
| 8 · Advanced features | English and Arabic RTL editing with bundled Cairo, cabinet grids, sloping ceilings, three carrying positions, stair measurements and photo palettes | Continuous tilt, multi-floor route solving and optional future AI |

See [progress](PROGRESS.md) and [verification](TESTING.md) for test conditions. The application makes no requests to an AI service.
