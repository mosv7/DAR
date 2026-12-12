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

## Next implementation steps

1. Start with the geometry tests. Add acute and reflex junction fixtures and variable-thickness offsets. Generate the same trimmed joins for Plan and WebGL. Add parallel constraints and locked wall rules before enabling further editing tools.
2. Extend the selection command to handle unrelated items without requiring a saved group. Add drop ghosts and direct rotation grips. Extend validated model input to embedded texture resources with decoded-size budgets. Add real material slots, normal maps, physical UV controls and 14 or more distinct furnishings.
3. Add saved cameras, rotation-aware cutaways and section planes. Add the Mansoura daylight model and controlled artificial lights. Benchmark camera motion, drags and memory on the target RTX 3050, then tune adaptive pixel ratio, shadow volume and cache eviction.
4. Add exact footprint decompositions, configurable furniture-use clearances and window obstruction reports. Extend estimates and portable archives to include thumbnails and optional version histories. Add transactional recovery and concurrent-tab handling.
5. Implement a Tauri host against StoragePort, including native binary asset tables, SQLite migrations, file dialogs and an offline Windows installer. Verify native round trips before adding Blender export. Arabic/RTL and other milestone 8 work remain pending.

## Final verification · 2026-12-12

Strict type checking, ESLint, 19 Vitest tests, the production build and all 12 Playwright scenarios passed. The additional scenarios cover local mesh restoration, grouped copies, the cost print layout, keyboard walking and a one-command snapshot restore with independent finishes and costs. The served production preview was opened separately at http://127.0.0.1:5191/ and displayed Garden Apartment, 240 cm selection, 117.05 m² interior and 47.44 m² of connected body-center grid space at the default width, with no captured application errors. Keep this origin to reopen work saved there. Restart with pnpm preview --host 127.0.0.1 --port 5191 --strictPort after building.

Only milestones 0 and 1 are marked complete. Later capabilities are separately tested portions of the roadmap. The Windows installer, hardware acceptance, photometric validation and unrestricted model support have not been delivered.
