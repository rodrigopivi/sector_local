#!/bin/sh
# A player returns to the same version on the same renderer.
set -eu
for build in before stage; do
  start=60
  if [ "$build" = stage ]; then start=120; fi
  for api in webgl webgpu; do
    for n in 0 1 2 3 4 5; do
      while lsof -nP -iTCP:5191 -iTCP:5192 -sTCP:ESTABLISHED >/dev/null || ! pmset -g batt | grep -q 'AC Power'; do sleep 30; done
      node tasks/evidence/CORE_54/run.mjs measure "$api" "$build" "$((start+n))"
    done
  done
done
# Predeclared confirmation run on the same build in reverse API order.
for api in webgpu webgl; do
  for n in 130 131 132 133 134 135; do
    while lsof -nP -iTCP:5191 -iTCP:5192 -sTCP:ESTABLISHED >/dev/null || ! pmset -g batt | grep -q 'AC Power'; do sleep 30; done
    node tasks/evidence/CORE_54/run.mjs measure "$api" stage "$n"
  done
done
