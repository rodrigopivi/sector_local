# ENV_34 — Build reusable street frontages

Milestone: A3
Depends on: ENV_33, ENV_39
Priority: required
Owner: iris
Writes: src/sanFrancisco/frontages.ts, tests/sanFranciscoFrontages.test.mjs, tasks/evidence/ENV_34
Blocked by: none

## Outcome

Use the [shared plaza components](../evidence/ENV_39/README.md#builder-handoff) for stone, joinery and glazing. Replace the repeated preview façades with the specific building families in the reference ledger. Build deterministic modular exteriors for both sides of each block, excluding the church and park parcels. Return grouped geometry and solid footprints to ENV_38.

Follow the [route plan, reference ledger and review protocol](../SAN_FRANCISCO.md).

## Acceptance

- [x] Supply at least four distinct families including low shops, carved sillar houses, balconied upper floors and a modern gridded corner. Vary bay spacing, height, shutters, recesses and wear by parcel.
- [x] Match the corner sequence in 06–10 and 13–18. Build substantial returns, parapets, recessed doors and ironwork. No business interiors or repeated adjacent identical facades.
- [x] Inspect all six block faces and side returns from both directions. Ray-test trim joints for duplicate faces and compare grouped draw cost at near and far distances.

## Evidence and handoff

Iris supplied 8789274, reviewed and merged as e240bed. Seven families across 36 parcels, 10 corner returns and 59 footprints. [Matched views and measurements](../evidence/ENV_34/README.md) cover the six faces and returns. The gridded Ugarte corner and low terrace at Zela break up the repeated bays. The pointed windows at Moral still show stepped edges. Dimensions remain estimates.

The combined suite passed 374/374 and 52 focused tests passed on main. Gate rays to the portal and tower top cleared the frontage meshes, including a provisional grade offset. Confirm visibility in the assembled scene. Production output stayed byte-identical pending ENV_38. Headless timings only.
