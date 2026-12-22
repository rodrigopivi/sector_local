# DCC_01 · Offline Blender bootstrap

Tested from the 300aac5 worktree on macOS 15.6.1 (24G90), native Apple silicon,
Node 22.19.0. The [pin](../../../tools/blender/bootstrap/pin.json) selects Blender
4.5.18 LTS, build 4b433dc91dcc, bundled Python 3.11.15 and bundled glTF exporter
4.5.51. Intel Macs, Rosetta, Windows, Linux and other Blender builds are unsupported
by this pin. A different platform requires its own verified pin and repeat run.

## One-time local setup

Use the [official release directory](https://download.blender.org/release/Blender4.5/)
and [published checksums](https://download.blender.org/release/Blender4.5/blender-4.5.18.sha256).
The following commands assume a fresh directory, run from the repository root.
Network access is needed for the two downloads only. The copy is local to ignored
storage and requires no system installation or administrator privileges.

```sh
(
  set -eu
  mkdir -p qa-output/DCC_01
  cd qa-output/DCC_01
  test ! -e Blender.app
  url=https://download.blender.org/release/Blender4.5/blender-4.5.18
  dmg=blender-4.5.18-macos-arm64.dmg
  curl -fsSL "$url.sha256" -o checksums
  curl -fsSL "$url-macos-arm64.dmg" -o "$dmg"
  grep 'macos-arm64.dmg$' checksums | shasum -a 256 -c -
  echo "b3d17097e7ae8550183897d4a7455cabb96cfb4dfe9c377d7a9085d23c6cf507  $dmg" | shasum -a 256 -c -
  mkdir mount
  hdiutil attach -readonly -nobrowse -mountpoint "$PWD/mount" "$dmg"
  trap 'hdiutil detach "$PWD/mount"' EXIT
  ditto mount/Blender.app Blender.app
  codesign --verify --deep --strict Blender.app
  codesign -dv Blender.app 2>&1 | grep '^TeamIdentifier=68UA947AUU$'
)
```

The DMG digest, signature verification and team ID matched. Preserve the signed bundle
intact. The [Blender license](https://www.blender.org/about/license/) and bundle
`Contents/Resources/text/copyright.txt` identify Blender Foundation and GPL-2.0-or-later.
Keep the bundled license directory and component notices, including the glTF-Blender-IO
authors' Apache-2.0 notice. No Blender, Python, exporter code or third-party artwork is
redistributed here. The door is original test geometry.

## Run and compare

```sh
export BLENDER_BIN="$PWD/qa-output/DCC_01/Blender.app/Contents/MacOS/Blender"
node tools/blender/bootstrap/run.mjs
DCC_01_TEST_BIN="$BLENDER_BIN" node --test tests/dcc_01.test.mjs
```

BLENDER_BIN overrides the default /Applications/Blender.app/Contents/MacOS/Blender.
The runner verifies the executable digest before starting a process. It uses a fresh
working directory, home, temporary directory and user resources for each invocation.
The two commands below describe the internal invocation (one per fresh OUT).
Use the runner above for the digest check and comparison.

```sh
RECIPE="$PWD/tools/blender/bootstrap/door.py"
"$BLENDER_BIN" --background --factory-startup --disable-autoexec --offline-mode \
  --python-exit-code 7 --python "$RECIPE" -- "$OUT"
```

Only the committed recipe runs. No pack supplies scripts, add-ons or input scenes.
The initial sandboxed version probe crashed during Blender startup. The native run
required permission outside the agent sandbox. Blender confirmed background mode,
disabled auto-execution and offline mode. These flags do not sandbox Python.

Exit 0 means both reports matched. The wrapper returns 1 for an unavailable or
mismatched executable, bad arguments, timeout, failed child or differing reports.
The fixed `--fail-probe` triggers a Python exception and propagates Blender status 7
as a wrapper failure. All five focused checks passed, including the real negative probe.

## DCC_02 and DCC_03 handoff

[Normalized report](report.json) SHA-256
`d09af89718cbbea426d3e828f57798596b6bf4024cb7e086aac27a1dcbfc4d66`.
Both fresh sessions built a 1.20 × 0.08 × 2.40 m leaf. The handle is offset to +X
and protrudes on +Y. The threshold is the origin. The left hinge is (−0.6, 0, 1.2).
For DCC_02 expect (−0.6, 1.2, 0) and forward −Z in engine coordinates before city yaw.
DCC_03 still needs actual GLB export and independent readback. This comparison checks
world bounds and anchors rounded to six decimals, not binary .blend equality or rendered quality.

The versioned recipe and pin are the recoverable source for this fixture. Generated
.blend files in scratch are disposable. For hand-edited masters use separately backed-up,
versioned artifact storage with immutable revisions and SHA-256 recorded in the source
manifest. Verify a clean restore before depending on a master. No store is provisioned here.
Keep binaries, backups and caches outside Git and the web root.

## Ordinary development

```sh
env -u DCC_01_TEST_BIN BLENDER_BIN="$PWD/qa-output/DCC_01/missing" npm test
python3 tasks/dispatch.py scope DCC_01
python3 tasks/check.py
```

The build completed. Without DCC_01_TEST_BIN the three negative checks run and the two
native Blender checks skip. No package, lockfile, web asset or runtime code changed.

Tested implementation ff54ea1. Both saved scenes reopened independently with only
the four expected objects, unit scale, correct leaf dimensions and opposite hinge/handle sides.
All 46 distribution files matched a fresh build of 300aac5 byte-for-byte.

Parallel npm test had 842 passes, 4 skips (two local Blender checks, GNM and Anny)
and 3 failures (GEN_34 input comparison, cycling timeout and cycling frame interval).
With the same missing Blender path, the serial rerun passed 6/7. WebGL 2 riding
exceeded its CPU budget there and passed alone at 8.69 ms CPU and 16.83 ms frame
interval. The full parallel run remains non-green. No game assertions changed.

```sh
export BLENDER_BIN="$PWD/qa-output/DCC_01/missing"
unset DCC_01_TEST_BIN
node --test --test-concurrency=1 tests/gen_34.test.mjs tests/riding.integration.test.mjs
node --test --test-name-pattern='ride a parked bicycle with the keyboard on WebGL 2' tests/riding.integration.test.mjs
```
