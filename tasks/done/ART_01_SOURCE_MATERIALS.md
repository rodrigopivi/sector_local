# ART_01 — Source materials

Milestone: A1
Depends on: none
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Catalog locally usable CC0 sillar, cobble, bronze, palm bark and grass maps plus a licensed HDRI.

## Acceptance

- [x] List source, creator, license, dimensions and local path for each asset.
- [x] Separate reference-only images from shipped art and record scale in metres.

## Evidence and handoff

2026-12-14 • [Asset catalog](../../assets/README.md) · [File inventory](../../assets/SHA256SUMS) · [Generator](../../tools/materials.py)

Matched all ten downloaded files against Poly Haven MD5 metadata. Checked 15 map dimensions with sips and inspected all five base colors. Three HDRLoader decoded 2048 × 1024 RGBe. Regenerated six procedural maps and checked all 16 files with shasum -a 256 -c assets/SHA256SUMS. Sillar and bronze are approximations. Palm vertical scale is provisional. ENV_02 should validate material response before wider use. No runtime imports yet.
