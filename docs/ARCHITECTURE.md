# Architecture
The root pnpm workspace owns tooling and resolves @dar source packages. apps/web hosts the React interface. packages/domain contains strict versioned plain records, never browser or renderer objects. Stable IDs address the project, floor, vertices, walls, openings, rooms and objects.

## Editor boundaries
Zustand stores a single Project and transient UI state. edit runs an Immer command against an immutable snapshot, validates it and publishes only the successful result. History keeps the last 100 states via structural sharing. Drag previews belong to scene nodes until release. Geometry supplies the same wall interval decomposition to the minimap and WebGL. The architecture subtree skips furniture-only edits. React Konva and React Three Fiber load on demand.

The Dexie adapter queues committed edits and keeps each project under its own ID. The newest saved design reopens on launch. Imports always receive a fresh ID. The .dar v1 envelope uses two required stored ZIP records, project.json and assets.json, plus an optional reference.bin. The limits are 8 MB per record and 16 MB total. The reader requires an exact entry allowlist, checks offsets and compares a canonical archive including CRC and directory data, allowing ZIP timestamp changes. It never inflates data or writes extracted paths. v0 denotes the same initial record layout with the old version tag. Unknown fields, unsupported assets and future versions fail closed. Portable custom furniture and native storage remain future work.

Future suggestions should return proposed domain commands for a separate preview. Run the same validators on a draft and submit the accepted command through edit. No generative provider is required.

