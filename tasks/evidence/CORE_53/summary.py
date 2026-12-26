"""Summarize 40 visits. Keep the individual frames and view positions for review."""
import json
from pathlib import Path
from statistics import median

data = Path('qa-output/CORE_53')
runs = [json.loads(line) for line in (data / 'measure.jsonl').read_text().splitlines()]
assert len(runs) == 40
for api, renderer in [('webgpu', 'WebGPU'), ('webgl', 'WebGL 2')]:
    for visit in ['first', 'return']:
        for name in ['before', 'after']:
            group = [r for r in runs if (r['backend'], r['visit'], r['name']) == (api, visit, name)]
            assert all(r['renderer'] == renderer for r in group)
            assert sorted(r['round'] for r in group) == list('12345')
            start = [r['control'] for r in group]
            gaps = [r['slow'][0]['gap'] for r in group]
            print(api, visit, name, 'start', median(start), start, 'peak', median(gaps), gaps)
