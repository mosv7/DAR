# Verification
Run pnpm check, pnpm build and pnpm e2e in order. Install Chromium via pnpm exec playwright install chromium when absent. Playwright runs against the built Vite preview on 127.0.0.1:5187. Software WebGL is allowed for functional checks. Do not use it to certify GPU frame rate.

Milestone 1 checks use an empty project and a 4 × 5 m clear room. Verify 20 m², 90 cm door, 150 cm window, solid wall intervals, rotated/recolored sofa, price, IndexedDB reload, undo/redo, .dar export and clean-context import. A separate pointer test covers plan drag and history. Inspect %TEMP%/dar-1366.png, dar-1920.png, dar-plan.png and dar-room.png. The browser plugin was unavailable, so validation uses local Chromium with Playwright. GPU ReadPixels warnings associated with headless capture are filtered. The benchmark scene is Garden Apartment. Open Settings and enable live metrics for an interactive sample. RTX 3050 frame-rate targets remain unmeasured.

## Rendering measurement

Build first, then run node tools/benchmark.mjs. For a separate hardware trial run node tools/benchmark.mjs --headed on the intended laptop and verify the reported GL renderer. Each preset gets a 1.8 s warm-up followed by an approximately six-second requestAnimationFrame sample. The live panel forces continuous drawing of the static Garden Apartment view. This is a redraw sample and excludes editing, asset loading and camera motion. Timings are single runs, sensitive to system load.

On 2026-12-12, Windows headless Chromium 147.0.7727.15, 1920 × 1080, device scale 1, ANGLE Vulkan SwiftShader, 153,808 triangles, 399 geometries and nine textures, gave the following results.

| Renderer | Preset | Frames / seconds | FPS | Median frame ms | Draw calls |
| --- | --- | ---: | ---: | ---: | ---: |
| Initial | Balanced | 25 / 6.180 | 4.0 | 249.9 | 741 |
| Initial | High | 18 / 6.233 | 2.9 | 350.0 | 741 |
| Cached shadows and vertex-colored walls | Balanced | 27 / 6.115 | 4.4 | 233.3 | 426 |
| Cached shadows and vertex-colored walls | High | 20 / 6.010 | 3.3 | 300.0 | 426 |

Software rendering missed both target rates. The RTX 3050 laptop, 60 FPS Balanced editing and 30 FPS High editing targets have not been verified. The main and model chunks still trigger Vite size advisories.

## Scope of tests

Vitest and Testing Library cover conversions, geometry and network mutations, surface placement, group isolation, dimensions, swing obstruction, walk collision, budgets, imports, history, validation and storage. The browser suite covers the editable demo, the full 20 m² workflow, free drawing, single-step drag history, L walls, calibration, archived images, WebGL drag, compact layout, dark mode, keyboard walk, restored local models, printed estimates and group copying. Mobile testing uses an emulated 390 × 844 viewport. Touch drawing and other browsers have not been certified.

The screenshot review found an unsupported sofa leg, a floor tiling gap, a preview that ignored recoloring, a premature Konva mount, a clipped compact title and a hidden total in print styles. Each was corrected. Detail, lighting, model count and layout intentionally differ from the supplied photorealistic concept. Captures are local test outputs outside the checkout.

The final suite also verifies entrance reachability with a blocked connecting door, wider footprint and closed entry. A named-snapshot scenario verifies independent purchase totals, restored color and undo in the current project. The final run passed 19 Vitest tests and 12 Playwright scenarios.
