"""Run from any directory with Python 3.9+. Read-only."""
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parent
states = ('todo', 'in-progress', 'done')
cards, owners, errors = {}, {}, []
for state in states:
    folder = root / state
    if not folder.is_dir():
        errors.append(f'Missing {folder}')
    for path in sorted(folder.glob('*.md')):
        match = re.fullmatch(r'([A-Z]+_[0-9]{2})_[A-Z]+(?:_[A-Z0-9]+)*', path.stem)
        if not match:
            errors.append(f'Invalid filename {path}')
            continue
        key = match[1]
        if key in cards:
            errors.append(f'Duplicate {key}')
            continue
        body = path.read_text(encoding='utf-8')
        fields = dict(re.findall(r'^([A-Za-z ]+): (.+)$', body, re.M))
        if not body.startswith('# ' + key + ' — ') or not all(
            fields.get(k) for k in ('Owner','Blocked by','Depends on','Priority','Milestone')
        ):
            errors.append(f'{key} invalid header')
            continue
        deps = fields['Depends on']
        fields['deps'] = [] if deps == 'none' else [d.strip() for d in deps.split(',')]
        fields['state'] = state
        cards[key] = fields
        if fields['Priority'] not in ('required','optional') or fields['Milestone'] not in 'A1 A2 A2P A3 B1 B2 R1'.split():
            errors.append(f'{key} invalid priority or milestone')
        owner = fields['Owner']
        if state != 'todo' and (owner == 'unassigned' or fields['Blocked by'] != 'none'):
            errors.append(f'{key} requires owner and cleared blocker')
        if state == 'in-progress':
            if owner in owners:
                errors.append(f'{owner} already owns {owners[owner]}')
            owners[owner] = key
        checks = re.findall(r'^- \[([ xX])\] ', body, re.M)
        evidence = body.partition('## Evidence and handoff')[2].strip()
        if not checks or not evidence or (state == 'done' and (' ' in checks or evidence.startswith('Pending'))):
            errors.append(f'{key} check acceptance and evidence')

seen = set()
def visit(key, trail):
    if key in trail:
        errors.append('Cycle ' + ' -> '.join(trail + [key]))
    elif key not in cards:
        errors.append(f'{trail} missing dependency {key}')
    elif key not in seen:
        seen.add(key)
        for dep in cards[key]['deps']:
            visit(dep, trail + [key])

visit('REL_02', [])
required = {key for key,c in cards.items() if c['Priority'] == 'required'}
for key in sorted(required - seen):
    errors.append(f'{key} disconnected from release')
ready = []
for key,c in cards.items():
    visit(key, [])
    waiting = [d for d in c['deps'] if cards.get(d,{}).get('state') != 'done']
    if waiting and c['state'] != 'todo':
        errors.append(f'{key} waits for {waiting}')
    if not waiting and c['state'] == 'todo' and c['Blocked by'] == 'none':
        ready.append((c['Milestone'],key))
if errors:
    sys.exit('\n'.join(errors))
for state in states:
    print(state, sum(c['state']==state for c in cards.values()))
print('Ready:', ', '.join(k for _,k in sorted(ready)) or 'none')
print('Active:', owners)
print('External blockers:', {k:c['Blocked by'] for k,c in cards.items() if c['Blocked by'] != 'none'})
