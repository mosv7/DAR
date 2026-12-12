# Delivery log
1. Establish the workspace, units, schema, visual tokens, test harness and build.
2. Implement and validate one continuous workflow across plan, 3D, local storage and portable files.
3. Extend geometry tools only after the workflow passes. Keep incomplete features out of the interface.

## Visual plan
Ivory #faf6ef, stone #eee8e1, ink #20211f, petrol #073f40, line #ded7cf. Georgia titles and DM Sans controls. Align text to the left and center model renders in their wells.

    identity | project                   history | save | export
    tools | library        orbiting cutaway           inspector
                         plan inset   mode switch

Keep the apartment dominant, with thin dividers and flat panels as in the supplied reference. The visible dimension belongs to the object and moves with the camera. Use the inspector for real measurements and prices.

## Foundation verified
Milestone 0 passed type checking, lint, two unit/property tests, production build and a Chromium shell check at 1366 × 768. The inspected shell establishes typography and spacing only.

## Milestone 1 verified
The working browser slice passed strict type checks, lint, eight automated tests, production build and three Playwright scenarios. Inspected 1366 × 768 and 1920 × 1080 screenshots, the dimensioned plan and restored room. Fixed premature Konva drawing, ZIP field ordering, a detached sofa leg, floor pattern gaps and the static finish preview. Vite reports large application and Three.js chunks.

Delivered rectangle creation, 3D cutaway, genuine openings, 24 procedural assets, furniture transforms and colors, floor and wall finishes, local autosave/reopen, history, a limited portable format and a CSV shopping list. The editable example has eight spaces. Lighting is illustrative. Desktop packaging, unrestricted geometry editing and later milestones are pending.

## Architecture tools verified
Eleven unit/property/component tests, strict TypeScript, ESLint, production build and seven Chromium scenarios passed after the architecture changes. Visual inspection covered the desktop cutaway, net-area plan, L-shaped room, recolored 3D sofa and compact layout. Changed the compact project title to truncate with an ellipsis. The first L workflow exposed a collapsed tools panel on return from 3D, fixed and re-tested.

Milestone 2 coverage includes shared vertices, intersection splitting, room discovery, wall length, angle, split, join, reverse, endpoint dragging, interior measurements, snapping, columns, beams and calibrated PNG/JPEG tracing with archive restoration. Remaining professional-editor work includes exact oblique mesh joins, unrestricted offset polygons, more advanced constraints, wall locks and selection across object types. Nested room islands are rejected. Endpoint movement into crossings requires an explicit split first.

## Later work delivered within the browser build

- Furniture studio includes 26 procedural catalog objects plus two structural elements, real-model thumbnails, original generated textures, floor patterns, color and surface presets, group transforms, independent copies, surface placement and constrained local GLB/glTF import.
- Walk uses perspective, mouse look, pointer lock requests, collision tests and nearby hinged door interaction. The initial bathroom door sweep hit the vanity at about 80 degrees. Repositioned it and added a demo regression. The overhead scene uses a fixed-direction cutaway and five user-selected raster quality presets. The highest setting remains a WebGL preview.
- Inspector checks cover rectangular bounds, vertical separation, wall distances and sampled door swing intersections. Comparison includes reachable grid area, named local snapshots and priced totals.
- User-entered EGP pricing supports objects, walls, floors, baseboard, ceiling, coverage, labor, extras and waste. Print uses the browser PDF workflow. The initial A4 check found the total hidden by a narrow-viewport style. The corrected printed page was rendered and inspected.
- Using one vertex-color draw per solid wall block and refreshing shadow maps only after scene changes reduced draw calls from 741 to 426 in the reference view. Software-renderer timings remain well below the hardware targets. See TESTING.md for the measured conditions.

## Windows and editor expansion · 2026-12-12

The sections above record the earlier browser-only milestones. The current distribution includes an x64 Windows executable and NSIS installer. The editor keeps one domain model for the plan, cutaway, saved perspective and walk. SQLite and IndexedDB have independent stores. Exchange a single current design with the portable archive.

1. Added exterior joins, stepped offsets, lock checks, parallel and perpendicular drawing guides, Ctrl selection, drag ghosts, axis constraints and a rotation handle. Room labels now sit above objects and search for clear space on rectangular plans.
2. Expanded the catalog to 47 models and verified all normalized bounds. Cabinet subdivisions, light sources, custom surface and normal maps, texture transforms, ceiling drops and floor pattern controls persist. Corrected three plant bounds and the dining chair spacing. The fixture checks every door swing, pairwise envelope overlap and access to all eight rooms.
3. Added solar and artificial lighting, wall cutaway that follows the view, isolation, sections and camera recall. Added primary Arabic RTL workflows, Arabic numeral parsing and local language switching after save. Some validation errors and technical labels still use English.
4. Added access warnings, projected furniture distances and a conservative delivery search. The search starts in the doorway and assumes an upright rectangular load. It cannot certify delivery.
5. Added portable thumbnails, binary texture entries, revision checks and previous-save recovery. Imported projects commit before the editor switches to them. An early browser run exposed a reload race. The final portable restoration scenarios cover custom images and local meshes.
6. Added a Tauri desktop shell with SQLite, user-selected output paths, a bundled Blender script and an isolated launch check. GLB camera framing accounts for the pinned exporter's orthographic extents. PNG files are staged before native replacement.

## Verification

The strict build and automated checks are recorded in [TESTING.md](TESTING.md). Local deliverables live in the ignored release directory. The browser preview uses http://127.0.0.1:5191/. Keep that origin to reopen browser data. Recreate the preview with `pnpm preview --host 127.0.0.1 --port 5191 --strictPort` after building.

## Next implementation steps

1. Run a clean Windows VM install, update and uninstall with WebView2 present. Test save-dialog cancellation, non-ASCII paths and crash recovery across process restarts. Sign release binaries only with an authorized certificate.
2. Add non-rectangular collision fixtures, swept door leaves in the delivery planner and tilted-load tests before broadening delivery guidance.
3. Improve final-render seams at touching faces, extend the validated importer to embedded image buffers with bounded decode budgets and support separately editable submesh slots. Keep the GLB importer and exporter limitations visible.
4. Translate remaining technical diagnostics, check long Arabic labels on compact layouts and profile substantially larger catalogs. Add further ceiling shapes and finish schedules. Optional external AI stays deferred. Route future user-approved changes through validated, reversible editor commands.
