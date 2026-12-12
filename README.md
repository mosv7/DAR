# DAR / Studio · دار

A local-first apartment editor for Windows x64 and WebGL2 browsers. The first launch opens Garden Apartment, an editable eight-space home. The catalog contains 47 original procedural models including two structural elements. Switch languages under **Settings → Language / اللغة**. The app saves before reloading in the selected language.

## Windows desktop

Use the packaged DAR Studio executable or run the NSIS installer. The host needs WebView2 already installed. It stores projects in studio.sqlite3 in the studio.dar.planner application data directory. Browser projects remain in that browser profile. Use a portable .dar file to move a project between the two.

For development install Rust stable with the MSVC toolchain, Visual Studio C++ build tools, the Windows SDK, WebView2 and the JavaScript dependencies below. Run `pnpm desktop:test` and `pnpm desktop`. The executable is in apps/desktop/src-tauri/target/release and the installer is in its bundle/nsis folder. The first build downloads build tools. The packaged editor uses local assets.

## Lighting, cameras and rendering

The sun icon controls approximate daylight, location, time zone, date and north. Change light output and temperature on individual lamps. **Camera** uses perspective. Save and recall cameras from the sun menu. Room isolation, section height and ceilings are view controls. PNG captures the WebGL viewport. GLB exports visible scene geometry with a camera and direct lights. Shader clipping and editor overlays do not become geometry.

To render locally, choose **Export → Blender render** in the Windows app. Set output size, samples and denoising, then select your trusted blender.exe and PNG destination. Tested with Blender 4.5.9. Blender is an optional separate install. The editor works without it.

## Run

Use Node.js 24 and pnpm 11.25.0. In this directory run

```powershell
pnpm install --frozen-lockfile
pnpm dev
```

Open the loopback address printed by Vite. No login, remote model service or API key is needed. The production workflow is `pnpm build` followed by `pnpm preview`. Use the same browser profile and origin each time. IndexedDB storage is specific to the origin, including the port. **Export a .dar file before clearing browser data or changing computers.**

## Design your first room

1. Open the project-name menu and choose **New project**. The demo remains under Recent projects.
2. In Architecture enter 400 cm by 500 cm, then **Add room**. The interior measures 20 m². Alternatively drag two opposite inside corners in Plan.
3. Select a wall in Plan or the inspector. Add a centered door, then add a window on another wall. To pick an offset, use Door or Window and click the wall directly.
4. For irregular layouts choose **Wall**, click the first point and continue through the corners. Close the loop on the first endpoint. Wall entry uses centerline measurements. Select a wall to drag its endpoints, edit, split, join or reverse it.
5. **Trace a plan** loads a local PNG or JPEG. Mark two known points, enter the actual distance, apply scale, adjust rotation and lock the image. Draw over it.
6. Drag assets onto the plan or cutaway. Select an item to edit dimensions, position, elevation, finish, purchasing information or group membership. Place a vase, lamp or books on a supported surface using Placement. A price is a user-entered EGP unit price.
7. In **3D**, drag empty space to orbit, right-drag to pan, and scroll to zoom. Toggle Cutaway under Settings for full walls. In **Walk**, use WASD, click for mouse look, E near a door, and Escape to exit. Set eye height, field of view and speed in Settings.
8. The calculator opens the estimate. Enter coverage, package prices, labor, extras and waste. Export CSV or print to PDF. A dash means the price is unknown.
9. Use the file menu to rename, reopen, create an independent copy or import a portable file. Export saves the current design including referenced models and tracing image. Wait for **Saved** before closing the tab.

## Shortcuts

| Keys | Action |
| --- | --- |
| Ctrl+Z / Ctrl+Shift+Z or Ctrl+Y | Undo / redo |
| Ctrl+click | Add or remove a furniture item from the selection |
| Ctrl+S | Save locally |
| Ctrl+C / Ctrl+V / Ctrl+D | Copy / paste / duplicate item or group |
| Delete | Remove selection |
| F | Fit project |
| Alt | Bypass drawing or placement grid |
| Shift | Orthogonal wall guide or 3D axis constraint |
| Escape | Cancel tool, exit Walk or leave expanded view |

In Plan, drag the circular handle above a selected item to rotate in 15° increments. Alt permits 1° increments. Use Delivery fit for an approximate upright transport check. Lock a wall to prevent edits to its geometry, shared endpoints and openings. Recover the previous committed save as a separate project from the file menu.

Drag a sidebar divider to resize it. Double-click to reset. Click an active category to collapse it. Object actions are under the inspector's three dots.

## Engineering

Run `pnpm check`, `pnpm build`, then `pnpm e2e`. Install the matching browser with `pnpm exec playwright install chromium` if needed. See [testing](docs/TESTING.md), [geometry](docs/GEOMETRY.md), [architecture](docs/ARCHITECTURE.md), [assets](docs/ASSETS.md), [progress](docs/PROGRESS.md) and [roadmap](docs/ROADMAP.md).

This is an editing and estimation tool. Validate measurements and prices before purchasing or construction. Spatial checks use simplified envelopes. Lighting is illustrative.

## Compare versions

Choose **Designs & walkability** in the project menu. Save a named local snapshot, edit the apartment, and reopen the dialog to compare layouts, priced totals and the reachable area. Adjust body width or select a different entrance when available. Restore creates one undoable change. Export a separate .dar for each version you need to transfer. See [product assumptions](docs/PRODUCT.md) for the limits of the estimates and spatial checks.
