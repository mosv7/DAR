# Architecture
The root pnpm workspace owns tooling and resolves @dar source packages. apps/web hosts the React interface. packages/domain contains strict versioned plain records, never browser or renderer objects. Stable IDs address the project, floor, vertices, walls, openings, rooms and objects.
