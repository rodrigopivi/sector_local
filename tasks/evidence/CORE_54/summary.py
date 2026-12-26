import json
from pathlib import Path
from statistics import median

rows = [json.loads(s) for s in Path(__file__).with_name('measure.jsonl').read_text().splitlines()]
for api in ('webgl','webgpu'):
    for name,base in [('before',60),('stage',120),('stage',130)]:
        sample = [r for r in rows if r['backend']==api and r['name']==name and base<int(r['round'])<=base+5]
        assert len(sample)==5 and min(r['frames'] for r in sample)>0
        print(api,name,base,'control',median(r['control'] for r in sample),'longest',[r['slow'][0][1] for r in sample])
