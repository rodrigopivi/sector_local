"""Curl the residents' fingers inside residents.bin (ART_33). Run after bake.py.

  qa-output/ART_14/venv/bin/python tools/residents/relax_hands.py \
      qa-output/ART_14/src/mh/makehuman/data qa-output/ART_14/src/sys src/residents OUT_DIR

The runtime skeleton ends at the forearm, so the fingers keep whatever shape is
baked. This poses them once with MakeHuman's own CC0 finger joints and weights
and stores the result in the body model. Only finger vertices change, in the
sections mean, basis, child0 and child1. Section layout and file size stay the
same, so residents.json needs no change. Reads residents.bin and residents.json
from the third argument and writes residents.bin and hands.json to OUT_DIR.
"""
import hashlib, json, os, sys, warnings
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import bake, mh
warnings.filterwarnings('ignore')

# Degrees of bend at the knuckle, middle and end joints, little finger last.
# A hand at rest curls more toward the little finger. MakeHuman's rest fingers
# already bend a little, so these are small.
CURL = {2: (5, 12, 6), 3: (8, 16, 8), 4: (11, 19, 10), 5: (13, 21, 11)}
THUMB = (5, 7, 8)
SPLAY = .6          # share of the spread between fingers removed
THUMB_IN = .3       # share of the thumb's angle to the index finger removed
SIDE = {'L': 1.0, 'R': .88}   # the right hand is slightly more open
SAMPLES = 500

def unit(v): return v / np.linalg.norm(v)
def turn(axis, degrees):
    a = unit(axis); t = np.radians(degrees); k = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * k + (1 - np.cos(t)) * k @ k
def signed(a, b, n):
    """Degrees from a to b about n, measured in the plane across n."""
    a, b = unit(a - n * (a @ n)), unit(b - n * (b @ n))
    return np.degrees(np.arctan2(np.cross(a, b) @ n, a @ b))

class Hands:
    def __init__(self, data_dir):
        rig = json.load(open(os.path.join(data_dir, 'rigs/default.mhskel')))
        table = json.load(open(os.path.join(data_dir, 'rigs/default_weights.mhw')))
        if (rig['license'], table['license']) != ('CC0', 'CC0'): raise SystemExit('unexpected rig licence')
        self.rig, self.weights = rig, table['weights']
        rows = {}
        for s in 'LR':
            for f in range(1, 6):
                for j in range(1, 4):
                    for i, w in self.weights[f'finger{f}-{j}.{s}']: rows.setdefault(i, []).append((s, f, j, w))
        self.ids = np.array(sorted(rows)); self.rows = [rows[i] for i in self.ids]
        total = np.zeros(1 + max(max(i for i, _ in r) for r in self.weights.values() if r))
        for r in self.weights.values():
            for i, w in r: total[i] += w
        self.total = total[self.ids]
    def at(self, v, name): return v[self.rig['joints'][name]].mean(0)
    def joints(self, v, s):
        return {f: [self.at(v, f'finger{f}-{j}.{s}____head') for j in (1, 2, 3)] + [self.at(v, f'finger{f}-3.{s}____tail')] for f in range(1, 6)}
    def transforms(self, v, s):
        J = self.joints(v, s); wrist = self.at(v, f'wrist.{s}____head')
        across = J[5][0] - J[2][0]; along = unit(J[3][1] - J[3][0])
        palm = unit(np.cross(across, J[3][0] - wrist))
        # The rest hand hangs palm down.
        if palm[1] > 0: palm = -palm
        out = {}
        for f in range(1, 6):
            p = J[f]; d = [unit(p[k + 1] - p[k]) for k in range(3)]; R = np.eye(3); origin = p[0]
            for k in range(3):
                if f == 1:
                    toward = unit(unit(across) + .6 * palm); angle = THUMB[k]
                    first = turn(palm, THUMB_IN * signed(d[0], J[2][1] - J[2][0], palm))
                else:
                    toward = palm; angle = CURL[f][k]
                    first = turn(palm, SPLAY * signed(d[0], along, palm))
                bend = turn(np.cross(d[k], toward), angle * SIDE[s])
                # Child joints ride on their parent's turn; the hinge is in the rest frame.
                at = origin if k == 0 else out[f, k][0] @ p[k] + out[f, k][1]
                R = R @ (first @ bend if k == 0 else bend)
                out[f, k + 1] = (R, at - R @ p[k])
        return out
    def offsets(self, v):
        """Displacement of every finger vertex, in the units of v."""
        T = {s: self.transforms(v, s) for s in 'LR'}; out = np.zeros((len(self.ids), 3))
        for n, (i, row) in enumerate(zip(self.ids, self.rows)):
            for s, f, j, w in row:
                R, t = T[s][f, j]; out[n] += w / self.total[n] * (R @ v[i] + t - v[i])
        return out

def used_vertices(data, data_dir, sys_dir, manifest):
    """bake.py's vertex order, proven by the shipped joint lists."""
    rig = json.load(open(os.path.join(data_dir, 'rigs/default.mhskel')))
    used = {c[0] for i in data.obj['groups']['body'] for c in data.obj['f'][i]}
    for a in manifest['assets']:
        path = os.path.join(data_dir, 'eyes/high-poly/high-poly.mhclo') if a['kind'] == 'eyes' else \
            os.path.join(sys_dir, 'hair' if a['kind'] == 'hair' else 'clothes', a['name'], a['name'] + '.mhclo')
        p = mh.read_proxy(path); used |= {i for r in p['refs'] for i in r[0]}
        for key in ('x_scale', 'y_scale', 'z_scale'):
            if key in p['head']: used |= {int(p['head'][key][0][0]), int(p['head'][key][0][1])}
    names = dict(hip='upperleg01', knee='lowerleg01', ankle='foot', shoulder='upperarm01', elbow='lowerarm01', wrist='wrist', eye='eye')
    lists = {k + s: rig['joints'][f'{v}.{s}____head'] for k, v in names.items() for s in 'LR'}
    lists.update(waist=rig['joints']['spine04____head'], neck=rig['joints']['neck01____head'], crown=rig['joints']['head____tail'])
    for ids in lists.values(): used |= set(ids)
    used = np.array(sorted(used)); slot = -np.ones(len(data.obj['v']), int); slot[used] = np.arange(len(used))
    if len(used) != manifest['used'] or any([int(slot[i]) for i in ids] != manifest['joints'][n] for n, ids in lists.items()):
        raise SystemExit('vertex order differs from residents.bin')
    return used, slot

def main(data_dir, sys_dir, shipped, out_dir):
    data = mh.Data(data_dir); hands = Hands(data_dir)
    manifest = json.load(open(os.path.join(shipped, 'residents.json')))
    raw = bytearray(open(os.path.join(shipped, 'residents.bin'), 'rb').read()); before = hashlib.sha256(raw).hexdigest()
    def section(n):
        o, size, t = manifest['sections'][n]; return np.frombuffer(raw, t, size, o)
    used, slot = used_vertices(data, data_dir, sys_dir, manifest)
    body = sorted({c[0] for i in data.obj['groups']['body'] for c in data.obj['f'][i]})
    # Some cuffs are fitted to a few vertices at the thumb's root, which would
    # move under .2 mm. Leave those alone so that every garment stays identical.
    fitted = np.unique(np.concatenate([section(a['name'] + '.ref') for a in manifest['assets']]))
    keep = (slot[hands.ids] >= 0) & ~np.isin(slot[hands.ids], fitted); ids = slot[hands.ids][keep]; K = bake.K
    def full(p):
        v = mh.body(data, p); y = v[body, 1]
        return bake.our((v - [0, y.min(), 0]) * (bake.STATURE / np.ptp(y) * 10))
    child_params = lambda sex: dict(gender=sex, age=.1875, muscle=.4, weight=.48, height=.5, proportions=.5, asian=.55, caucasian=.45, african=0)
    # Applying this twice would curl the hands into fists. The shipped children
    # equal their MakeHuman targets until their fingers are moved.
    children = [full(child_params(s)) for s in (0, 1)]
    for s, v in enumerate(children):
        if np.abs(section(f'child{s}').reshape(-1, 3)[ids] - v[used][ids] * 16000).max() > 1.01:
            raise SystemExit('residents.bin hands are already posed; run bake.py first')

    rng = np.random.default_rng(33); P, D = [], []
    for _ in range(SAMPLES):
        p = bake.sample_params(rng); P.append([p[k] for k in bake.PARAMS]); D.append(hands.offsets(full(p))[keep].ravel())
    D = np.array(D); C = bake.features(np.array(P)) @ section('map').reshape(-1, K)
    A = np.hstack([np.ones((SAMPLES, 1)), C]); fit, *_ = np.linalg.lstsq(A, D, rcond=None)
    error = np.linalg.norm((A @ fit - D).reshape(SAMPLES, -1, 3), axis=2) * 1000

    xyz = (ids[:, None] * 3 + np.arange(3)).ravel()
    mean = section('mean').copy(); mean[xyz] += fit[0].astype(np.float32)
    basis = section('basis').reshape(K, -1).astype(int).copy(); q = np.round(fit[1:] / section('basisScale')[:, None])
    basis[:, xyz] += q.astype(int); limit = int(np.abs(basis[:, xyz]).max())
    if limit > 32767: raise SystemExit(f'hand basis does not fit in 16 bits: {limit}')
    new = {'mean': mean, 'basis': basis.astype(np.int16).ravel()}
    for s, v in enumerate(children):
        c = section(f'child{s}').astype(int).copy(); c[xyz] += np.round(hands.offsets(v)[keep].ravel() * 16000).astype(int)
        if np.abs(c).max() > 32767: raise SystemExit('child hand does not fit in 16 bits')
        new[f'child{s}'] = c.astype(np.int16)
    for n, a in new.items():
        o, size, t = manifest['sections'][n]; b = a.astype(t).tobytes(); raw[o:o + len(b)] = b
    os.makedirs(out_dir, exist_ok=True); open(os.path.join(out_dir, 'residents.bin'), 'wb').write(raw)
    # Dominant finger segment of each vertex, such as L23: left index, last bone.
    rows = [r for r, k in zip(hands.rows, keep) if k]
    segment = ['%s%d%d' % max(r, key=lambda x: x[3])[:3] for r in rows]
    report = dict(before=before, after=hashlib.sha256(raw).hexdigest(), bytes=len(raw), vertices=[int(i) for i in ids], segment=segment,
                  fitMeanMm=round(float(error.mean()), 3), fitMaxMm=round(float(error.max()), 3), basisPeak=limit,
                  moveMaxMm=round(float(np.linalg.norm(D.reshape(SAMPLES, -1, 3), axis=2).max() * 1000), 1))
    json.dump(report, open(os.path.join(out_dir, 'hands.json'), 'w'), separators=(',', ':'))
    print({k: v for k, v in report.items() if k not in ('vertices', 'segment')}, len(ids), 'finger vertices')

if __name__ == '__main__':
    if len(sys.argv) != 5: raise SystemExit(__doc__)
    main(*sys.argv[1:])
