# World and player capability bindings

Base f53f669 with GEN_20. The Arequipa study profile binds all 69 stages across 31 missions. The product strings for location, weather, objective and payoff live in the scenario and are checked against the design table by GEN_20. Area IDs here name logical volumes. They do not establish surveyed positions or register playable encounter routes. Climate intensities, the two-second full-scale blend, faction labels and lens clearance margin are tuning assumptions.

## Using the adapter

1. Validate the scenario with compileCampaign and the installed local profile with bindProfiles before applying overrides. Use trusted city data. This check does not approve third-party area definitions. It rejects unknown actions, missing stages, unknown weather and unavailable equipment. M05 has a separate ambush action because the pistol is earned afterward.
2. Create capabilities with the campaign read function and the current exploration rig and climate. Attach to a host that can capture, apply and restore the actual world and player services. Derive area, shelter and unobstructed camera distance from the simulation. Supply seconds since the last update. Rain blends outdoors while shelter suppresses local rain. The named time and weather identify the lighting target. The renderer still owns the light interpolation.
3. Check allows with the original stage ticket and current host inputs immediately before processing an action. Keep actor identity, targeting, navigation and objective validation in the encounter. Feed pressure and witness state to campaign.response. Movement does not select a camera. Pause and cinematics suppress gameplay input. Both siege stages force FPS only inside their own volumes.
4. On exit run the campaign transition and update the adapter or call release. Restore transient state once, then apply the destination campaign's durable flags independently, including breached doors and the final bright sky. A host apply failure restores the snapshot and propagates the error. Abort the corresponding attempt in the caller. Survival needs an explicit postgame selection and the plaza volume.

## Verification

Run `node --test tests/gen_20.test.mjs tests/sz_02.test.mjs` for the 13 focused checks. These use simulated controls and a reversible host. Run `node tasks/evidence/SZ_02/probe.mjs` to measure a late-game policy call including reconstruction of the checkpoint snapshot. During concurrent tests, Node 22 reported median 0.068 ms and p95 0.249 ms across twenty batch means of 500 calls. These are CPU observations on a loaded machine. They exclude rendering, real collision queries, host work and physical device latency.

The 8,768-byte profile stays outside the production bundle. The production directory matched all 39 baseline files byte for byte. No visible change or per-frame work in the shipped game. SZ_03 must supply live actor checks, volumes, host mapping, UI and matched browser evidence. The simulation did not exercise a physical phone, GPU or actual Cathedral combat.

Final npm test with both cards recorded 738 passes, two optional local-model skips and one failure. The default keyboard riding test measured 19.27 ms against 16.67 ms. Running that case alone passed with the original threshold. Focused checks, type checking, scope and board checks passed.
