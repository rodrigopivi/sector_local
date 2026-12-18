# ENV_39 — Share plaza façades and broadleaf trees

Milestone: A3
Depends on: ENV_33
Priority: required
Owner: codex
Writes: src/streets.ts, src/streetFacade.ts, src/gardens.ts, src/broadleaf.ts, src/plaza.ts, src/sanFrancisco/route.ts, src/sanFrancisco/contracts.ts, tests/sanFranciscoRoute.test.mjs, tests/sharedPlaza.test.mjs, tasks/evidence/ENV_39
Blocked by: none

## Outcome

Reuse the established plaza stone, joinery, glazing and trees along the playable extension ahead of the four detail builders. Keep existing route dimensions and collision.

## Acceptance

- [x] Share the existing façade and tree construction across both areas, without duplicate texture loads.
- [x] Compare plaza, street and park on WebGPU and WebGL 2, verify movement, report cost and document the interfaces.

## Evidence and handoff

17 December 2026 • f560c27 integrated at f7d3565. [Matched captures, costs and builder handoff](../evidence/ENV_39/README.md). Shared plaza detailing on six frontages and six park trees. Production entry +406 gzip bytes, plaza +9 draws. Placeholder repetition, square garden beds, church detailing and full lighting remain for ENV_34–38.

Scope passed before and after commit. Worker npm test passed 339/341 with two Chrome timeouts. A sequential retry still missed the mobile canvas and the transient location notice. Both original files subsequently passed 16/16. Combined npm run build matched the worker output byte for byte and node --test --test-concurrency=2 tests/*.test.mjs passed 341/341. Headless Chrome only.
