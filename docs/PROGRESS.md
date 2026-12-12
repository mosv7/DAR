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

## Windows 0.3.0 · 2026-12-12

- Bundled Cairo Variable for Arabic controls and plan text, extended diagnostic translations and fixed the compact layout at the sidebar breakpoint.
- Added embedded PNG/JPEG and Meshopt import with bounded allocation, per-material editing, portable slot validation, and local reference-photo palettes with preview and undo.
- Added sloping ceilings, inclined quantities, clipped wall paint, walk headroom and a room preview. The plan now distinguishes oval tables and the chaise. Walk and overlap tests use fitted table and sofa outlines.
- Delivery checks three carrying postures, jambs and open leaves. A separate straight-flight estimator checks a square landing, pitch, overhead clearance and usable width.
- Improved spot and strip illumination, environment reflections for High and above, mirror geometry and contact artifacts in Blender. The Cycles material graph skips repeat ray hits less than 0.05 mm away without changing saved geometry.
- A normal desktop close waits for queued saves. Browser navigation requests confirmation during pending or failed saves. Separated storage validation and injected the asset store after a startup regression in the production build. Rebuilt and repeated browser and packaged-app tests.

Local outputs are under release/0.3.0. The previous release remains separate because a user session was open during this build.

## Next implementation steps

1. Exercise installation, update, cancellation, uninstall and crash recovery on a disposable Windows VM. Sign only with an authorized certificate. The local checks cover executable launch and extraction, without changing the installed system.
2. Add irregular imported-object footprints and continuously rotating loads. The current delivery guide checks a fixed posture on a discrete grid, and the flight estimate is manual. It does not certify safe delivery.
3. Treat nested islands and watertight CAD solids as separate geometry work. Add corresponding area, import and undo tests before enabling them. Validate larger catalogs on lower-end GPUs.
4. Keep external AI optional and deferred. Future proposals must be explicit, previewed and applied through validated, reversible commands.
