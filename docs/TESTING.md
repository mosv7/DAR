# Verification

## 0.3.0 verification · 2026-12-12

- Ran pnpm check (TypeScript, ESLint and 33 Vitest tests), a production Vite build and 19 Playwright scenarios with DAR_GPU=1. The build reports a chunk-size advisory for the WebGL application.
- Added fixtures for ceiling clipping, walk headroom, jamb and open-leaf clearance, carrying posture, stairs, fitted table and sofa outlines, palette clustering and invalid material slots. Browser tests verify that an embedded PNG on a two-material Meshopt model survives import and a slot edit persists across export, clean import and reload. The scenario checks slot values and reset, without asserting pixel identity.
- Browser tests also exercise Arabic numeric input and font loading, photo finish preview and undo, high-quality ceiling preview and saved fall direction. Inspected the Arabic interface and plan on desktop and at an emulated 390 × 844. No physical phone was tested.
- For the Windows build, run the commands below with the scene and executable in release/0.3.0. The isolated startup check also loads Cairo, initializes Meshopt WebAssembly, saves a burst of edits and requests normal window close. The archive test and extracted-program check do not modify the user's installed applications.
- Chromium 147.0.7727.15 with ANGLE Direct3D 11 and an RTX 3050 Laptop GPU, 1920 × 1080, five seconds per action on Garden Apartment. Balanced measured 100.1 / 100.1 / 100.0 browser callbacks per second for still / orbit / drag. High measured 99.7 / 100.2 / 100.2. These are requestAnimationFrame samples with metrics enabled, not a guarantee of displayed frame rates or other hardware performance.
Run pnpm check, pnpm build and pnpm e2e in order. Install Chromium via pnpm exec playwright install chromium when absent. Playwright runs against the built Vite preview on 127.0.0.1:5187. Software WebGL is allowed for functional checks. Do not use it to certify GPU frame rate.

Milestone 1 checks use an empty project and a 4 × 5 m clear room. Verify 20 m², 90 cm door, 150 cm window, solid wall intervals, rotated/recolored sofa, price, IndexedDB reload, undo/redo, .dar export and clean-context import. A separate pointer test covers plan drag and history. Inspect %TEMP%/dar-1366.png, dar-1920.png, dar-plan.png and dar-room.png. The browser plugin was unavailable, so validation uses local Chromium with Playwright. GPU ReadPixels warnings associated with headless capture are filtered. The benchmark scene is Garden Apartment. Open Settings and enable live metrics for an interactive sample. See the hardware measurements below.

## Earlier static SwiftShader baseline

The previous benchmark ran a six-second static redraw with the live panel enabled. It excluded editing and camera motion.

On 2026-12-12, Windows headless Chromium 147.0.7727.15, 1920 × 1080, device scale 1, ANGLE Vulkan SwiftShader, 153,808 triangles, 399 geometries and nine textures, gave the following results.

| Renderer | Preset | Frames / seconds | FPS | Median frame ms | Draw calls |
| --- | --- | ---: | ---: | ---: | ---: |
| Initial | Balanced | 25 / 6.180 | 4.0 | 249.9 | 741 |
| Initial | High | 18 / 6.233 | 2.9 | 350.0 | 741 |
| Cached shadows and vertex-colored walls | Balanced | 27 / 6.115 | 4.4 | 233.3 | 426 |
| Cached shadows and vertex-colored walls | High | 20 / 6.010 | 3.3 | 300.0 | 426 |

Software rendering missed both target rates. Use the accelerated browser for measurements. Vite flags the main JavaScript chunk, around 694 kB minified and 230 kB gzipped after separating model and texture code.

## Hardware benchmark · 2026-12-12

Run `pnpm benchmark` after building. Use `node tools/benchmark.mjs --software` for the software path. Windows headless Chromium 147.0.7727.15 reported ANGLE NVIDIA GeForce RTX 3050 Laptop GPU, Direct3D 11. The 1920 × 1080 page at device scale 1 includes the editor panels. Garden Apartment generated 405 calls and 157,834 triangles. After warm-up the test counts requestAnimationFrame callbacks for five seconds per case with live rendering enabled. Orbit uses adaptive resolution. Drag changes the selected sofa position and then undoes the edit. The script fails if the projected position or object coordinate fails to change.

| Preset | Static FPS | Orbit FPS | Drag FPS | Median interval |
| --- | ---: | ---: | ---: | ---: |
| Balanced | 100.2 | 100.1 | 100.2 | 10 ms |
| High | 100.1 | 99.6 | 94.8 | 10 ms |

These single-run browser samples exclude initial loading, GLB export and Blender work. They do not measure displayed frames in WebView2 or predict heavier scenes.

## Scope of tests

Vitest and Testing Library cover conversions, geometry and network mutations, surface placement, group isolation, dimensions, swing obstruction, walk collision, budgets, imports, history, validation and storage. The browser suite covers the editable demo, the full 20 m² workflow, free drawing, single-step drag history, L walls, calibration, archived images, WebGL drag, compact layout, dark mode, keyboard walk, restored local models, printed estimates and group copying. Mobile testing uses an emulated 390 × 844 viewport. Touch drawing and other browsers have not been certified.

The screenshot review found an unsupported sofa leg, a floor tiling gap, a preview that ignored recoloring, a premature Konva mount, a clipped compact title and a hidden total in print styles. Each was corrected. Detail, lighting, model count and layout intentionally differ from the supplied photorealistic concept. Captures are local test outputs outside the checkout.

The final suite also verifies entrance reachability with a blocked connecting door, wider footprint and closed entry. A named-snapshot scenario verifies independent purchase totals, restored color and undo in the current project. The 0.2.0 run passed 28 Vitest tests and 16 Chromium scenarios using `$env:DAR_GPU=1` with `pnpm e2e`. New tests exercise wall locks, stepped widths, selection, delivery, concurrent saves, portable textures, Arabic input, camera recall, viewport and GLB output, cabinet layout, lighting and backup recovery.

## Windows and Cycles

Run `pnpm desktop:test` for SQLite and `pnpm desktop` for an NSIS package. The optional renderer test needs an exported scene and Blender. Run from the repository root after setting the two absolute fixture paths.

```powershell
$env:DAR_BLENDER = (Resolve-Path '.runtime/blender-4.5.9-windows-x64/blender.exe').Path
$env:DAR_SCENE = (Resolve-Path 'release/Garden Apartment.glb').Path
cargo test --manifest-path apps/desktop/src-tauri/Cargo.toml --release --locked -- --include-ignored
$process = Start-Process -FilePath 'release/DAR-Studio.exe' -ArgumentList '--self-check' -PassThru -Wait -WindowStyle Hidden
$process.ExitCode
```

Both Rust tests passed including a 960 × 700 Cycles PNG with a Unicode destination name. The separate example render used 1600 × 1300, 16 samples and denoising. The NSIS archive passed a 7-Zip integrity test. Both the standalone and extracted executables exited 0 in isolated self-check mode with embedded assets, temporary SQLite, a WebView2 profile, a saved edit, recovery, a WebGL canvas and binary GLB output. No live Vite service is needed by the release build. These tests do not exercise the interactive installation, system registry changes, user file dialogs, a disconnected clean machine or code signing.
