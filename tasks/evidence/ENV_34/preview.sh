#!/bin/zsh
# Rebuild the preview copy: HEAD + working frontages.ts + patched route.ts.
set -e
cd "$(git rev-parse --show-toplevel)"
P=qa-output/ENV_34/preview
rm -rf "${P:?}"
mkdir -p $P
git archive HEAD | tar -x -C $P
ln -s ../../../node_modules $P/node_modules
cp src/sanFrancisco/frontages.ts $P/src/sanFrancisco/frontages.ts
python3 - "$P/src/sanFrancisco/route.ts" <<'PY'
import sys
p=sys.argv[1];s=open(p).read()
a=s.index("  // The layout samples the wall every few metres.")
b=s.index("  // Close the return from the passage shop")
s=s[:a]+"""  // ENV_34 preview: detailed frontages replace the study facades.
  group.add(frontages({layout,stone}).group)
"""+s[b:]
s=s.replace("  for(const b of walls.slice(frontageCount)){","  for(const b of walls.slice(frontageCount+10)){")
s=s.replace("import {district,","import {frontages} from './frontages'\nimport {district,")
open(p,'w').write(s)
PY
echo preview ready
