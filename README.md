# DAR / Studio · دار

A local-first desktop-browser editor for measured apartments, room layouts and real-time 3D walkthroughs. The current release runs in a browser with WebGL2. It starts in an editable, fully furnished example. A packaged Windows app is still on the roadmap.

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
| Ctrl+S | Save locally |
| Ctrl+C / Ctrl+V / Ctrl+D | Copy / paste / duplicate item or group |
| Delete | Remove selection |
| F | Fit project |
| Alt | Bypass drawing or placement grid |
| Shift | Orthogonal wall guide or 3D axis constraint |
| Escape | Cancel tool, exit Walk or leave expanded view |

Drag a sidebar divider to resize it. Double-click to reset. Click an active category to collapse it. Object actions are under the inspector's three dots.

## Engineering

Run `pnpm check`, `pnpm build`, then `pnpm e2e`. Install the matching browser with `pnpm exec playwright install chromium` if needed. See [testing](docs/TESTING.md), [geometry](docs/GEOMETRY.md), [architecture](docs/ARCHITECTURE.md), [assets](docs/ASSETS.md), [progress](docs/PROGRESS.md) and [roadmap](docs/ROADMAP.md).

This is an editing and estimation tool. Validate measurements and prices before purchasing or construction. Spatial checks use simplified envelopes. Lighting is illustrative.

## Compare versions

Choose **Designs & walkability** in the project menu. Save a named local snapshot, edit the apartment, and reopen the dialog to compare layouts, priced totals and the reachable area. Adjust body width or select a different entrance when available. Restore creates one undoable change. Export a separate .dar for each version you need to transfer. See [product assumptions](docs/PRODUCT.md) for the limits of the estimates and spatial checks.
