#!/bin/sh
# Rounds, each a separate command in the queue, so that others get their turn between them. A disturbed round is repeated.
#   QUEUE=COMMAND sh tasks/evidence/QA_35/rounds.sh fill          makes the stores of the browsers
#   QUEUE=COMMAND sh tasks/evidence/QA_35/rounds.sh large 0 4     only the test with the chip as the limit
#   QUEUE=COMMAND sh tasks/evidence/QA_35/rounds.sh all 0 4
M="node tasks/evidence/QA_35/measure.mjs"
one() { for k in 1 2 3 4 5 6 7 8; do $M calm; $QUEUE $M "$@"; c=$?; [ $c = 0 ] && return; [ $c = 75 ] || break; done; echo "FAILED $*"; }
if [ "$1" = fill ]; then for r in webgpu webgl; do one play $r -1; one trip $r -1 before; one trip $r -1 after; one large $r -1; done; exit; fi
for i in $(seq "$2" "$3"); do
  if [ $((i % 2)) = 0 ]; then a=before b=after; else a=after b=before; fi
  for r in webgpu webgl; do
    if [ "$1" = large ]; then one large $r "$i"; continue; fi
    one start $r "$i"; one play $r "$i"
    for m in first trip still; do one $m $r "$i" $a; one $m $r "$i" $b; done
  done
done
