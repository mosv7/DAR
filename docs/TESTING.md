# Verification
Run pnpm check, pnpm build and pnpm e2e in order. Install Chromium via pnpm exec playwright install chromium when absent. Playwright runs against the built Vite preview on 127.0.0.1:5187. Software WebGL is allowed for functional checks. Do not use it to certify GPU frame rate.

Milestone 1 checks use an empty project and a 4 × 5 m clear room. Verify 20 m², 90 cm door, 150 cm window, solid wall intervals, rotated/recolored sofa, price, IndexedDB reload, undo/redo, .dar export and clean-context import. A separate pointer test covers plan drag and history. Inspect %TEMP%/dar-1366.png, dar-1920.png, dar-plan.png and dar-room.png. The browser plugin was unavailable, so validation uses local Chromium with Playwright. GPU ReadPixels warnings associated with headless capture are filtered. The benchmark scene is Garden Apartment. Open Settings and enable live metrics for an interactive sample. RTX 3050 frame-rate targets remain unmeasured.

