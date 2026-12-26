#!/bin/sh
# Run from this checkout through the shared machine queue.
set -eu
for round in ${ROUNDS:-1 2 3 4 5}; do
  versions=${BUILDS:-"before final"}
  if [ $((round%2)) -eq 0 ]; then versions=${BUILDS:-"final before"}; fi
  for api in webgl webgpu; do
    for build in $versions; do
      while lsof -nP -iTCP:5191 -iTCP:5192 -sTCP:ESTABLISHED >/dev/null || ! pmset -g batt | grep -q 'AC Power'; do sleep 30; done
      node tasks/evidence/CORE_54/run.mjs measure "$api" "$build" "$round"
    done
  done
done
