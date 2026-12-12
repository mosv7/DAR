# DAR / Studio · دار

Design a measured apartment on a desktop without an account or a paid service. Start from a shared editable floor plan, furnish it, explore it and keep the work locally. Measurements and recoverable edits take priority over automation.

## Current experience

Garden Apartment is built from standard domain commands. The project contains two bedrooms, a study, hall, bathroom, open reception with entrance, seating and dining zones, kitchen and balcony. The eight closed regions include 117.05 m² of interior-boundary floor area including the balcony. Its furniture, door locations and finishes can be edited or removed.

The reference informed the ivory and petrol workspace, typography, composition, selection overlay and material palette. Models, textures and lighting are generated in the browser. The model list, controls, mini plan and inspector operate on the project itself.

## Estimates and space checks

Calculate quantities per closed interior polygon. Paint uses the interior length of each room face times its visible height up to the ceiling, minus the visible opening rectangles. Shared walls contribute one painted face per room. Baseboard excludes floor-level openings. Outdoor floors receive flooring only. Package coverage is measured in m² or linear meters, waste is applied before rounding each package count up, and the grid tile count assumes 600 × 600 mm tiles. Quantity on an item affects purchasing only. Labor and additional costs are separate totals. Missing rates and item prices are excluded and counted explicitly. Cost and remaining budget are provisional until all lines are priced.

Planar conflicts use rotated rectangular footprints with overlapping vertical intervals. Rugs can sit below items. The door sweep checks furniture bounds at two-degree intervals. Real hinge hardware, irregular silhouettes and interlocking furniture can produce different results. These are layout aids.

Walk uses a 1,800 mm tall body, 450 mm width and independently adjustable eye height. Its collision model considers wall segments, jambs, window openings, door state, open door leaves and solid furniture. The comparison map checks a 100 mm grid at a configurable body width, using cardinal neighbors. It measures reachable body-center locations, separate from area available for construction or code compliance. Where there is no external door it uses an available room starting point. Plans above 100,000 cells or eight million cell-obstacle pairs skip the map to protect interaction.

## Storage

Changes save to IndexedDB under the current browser origin or to SQLite in the Windows app. Each committed edit is autosaved. A previous saved record can be recovered under a new ID. Normal desktop shutdown blurs the active input, waits for the save queue and asks before discarding changes after a save failure. The browser requests a leave warning during pending or failed saves. Crashes and forced process exits may lose unsaved edits. Export includes one current design and the binary assets referenced by that design. Local snapshots, undo history, application preferences and the recent list stay on the device. A saved copy has an independent project ID. Snapshot restoration is a single reversible command. If a newer or damaged file cannot be validated the open project is left untouched.
