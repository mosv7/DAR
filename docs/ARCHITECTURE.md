# Architecture
The root pnpm workspace owns tooling and resolves @dar source packages. apps/web hosts the React interface. packages/domain contains strict versioned plain records, never browser or renderer objects. Stable IDs address the project, floor, vertices, walls, openings, rooms and objects.

## Editor boundaries
Zustand stores a single Project and transient UI state. edit runs an Immer command against an immutable snapshot, validates it and publishes only the successful result. History keeps the last 100 states via structural sharing. Drag previews belong to scene nodes until release. Geometry supplies the same wall interval decomposition to the minimap and WebGL. The architecture subtree skips furniture-only edits. React Konva and React Three Fiber load on demand.

The Dexie adapter queues committed edits and keeps each project under its own ID. The newest saved design reopens on launch. Imports always receive a fresh ID. The .dar v1 envelope uses two required stored ZIP records, project.json and assets.json, plus a generated preview.svg, an optional reference.bin and SHA-256 named local model and texture blobs. Legacy archives without a preview are accepted. The reader regenerates the preview from validated coordinates and colors. The limits are 8 MB per record and 16 MB total. The reader requires an exact entry allowlist, checks offsets and compares a canonical archive including CRC and directory data, allowing ZIP timestamp changes. It never inflates data or writes extracted paths. v0 denotes the same initial record layout with the old version tag. Unknown fields, unsupported assets and future versions fail closed. Referenced, self-contained static models are restored from a separate IndexedDB table or the portable package. Both adapters compare the last loaded revision before saving and retain a previous database record. A stale writer gets a conflict message. Save as copy creates a separate identity. Import validates and commits the new record before switching the active editor.

## Windows host

The Tauri 2 host embeds dist and selects the native storage adapter at runtime. Rust owns SQLite in WAL mode, parameterized storage operations and native output dialogs. The application database schema is versioned independently of portable records. File exports use temporary files in the destination directory and persist after the write succeeds. The optional renderer passes a generated GLB and the embedded Python script to the selected Blender executable with factory startup and automatic script execution disabled. It stages the resulting PNG before committing it.

## Visualization

The same project feeds Plan, orthographic cutaway, perspective Camera and Walk. Room isolation derives a transient subset. Camera positions and targets use Three.js world meters, while editor geometry stays in millimeters. A fractional-year approximation maps local time, latitude, longitude, UTC offset and a north rotation to the sunlight vector. Illumination and lamp powers are visual estimates. Editor preferences stay outside the portable model.

Storage validation and asset discovery live in persistence/validation.ts. Hydration receives the caller's model store, which keeps native and browser initialization independent. The browser and native stores share the validation path. Desktop grants the main WebView event listening and close/destroy permissions for the save guard. WebAssembly compilation is enabled for the bundled Meshopt decoder.

The local palette sampler downsamples a photo to at most 128 pixels per side. It discards almost transparent pixels and uses alpha-weighted RGB bins with deterministic seeding and up to twelve clustering passes. It supplies at most six preview colors. Only a confirmed finish change enters undo history.

Future suggestions should return proposed domain commands for a separate preview. Run the same validators on a draft and submit the accepted command through edit. No generative provider is required.
