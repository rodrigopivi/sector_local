# REL_01 — Package static build

Milestone: R1
Depends on: QA_07, QA_18
Priority: required
Owner: unassigned
Blocked by: none

## Outcome

Prepare clean source, lockfile, README, credits, asset licenses and production dist. Include local run, build and static hosting instructions.

## Acceptance

- [ ] Serve dist from root and a subdirectory without third-party runtime access. Test cold start, streaming, refresh and ending.
- [ ] Confirm debug features and unlicensed reference files are absent. Record tested build identity.
- [ ] Verify the deployed host's compression and cache headers for HTML, hashed assets and HDR data. Repeat the cold and warm load measurements and document the actual 30 MB margin. Check a new release updates HTML without breaking existing asset URLs.

## Evidence and handoff

Pending
