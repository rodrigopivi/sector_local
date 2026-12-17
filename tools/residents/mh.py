"""MakeHuman 1.1 CC0 data readers and the macro morph model (ART_14).

Reimplements the weighting of makehuman/apps/human.py and humanmodifier.py:
every macro target applies with the product of the factor values named in its
file name. Coordinates stay in MakeHuman decimetres until export.
"""
import json, os, re
import numpy as np

class Data:
    def __init__(self, root):
        self.root = root  # .../makehuman/data
        self.obj = read_obj(os.path.join(root, '3dobjs/base.obj'))
        self._targets = {}

    def target(self, rel):
        if rel not in self._targets:
            d = np.zeros_like(self.obj['v'])
            path = os.path.join(self.root, 'targets', rel)
            if os.path.exists(path):
                rows = np.loadtxt(path, comments='#', ndmin=2)
                if len(rows):
                    d[rows[:, 0].astype(int)] = rows[:, 1:4]
            else:
                raise FileNotFoundError(path)
            self._targets[rel] = d
        return self._targets[rel]

def read_obj(path):
    v, vt, faces, groups, g = [], [], [], {}, None
    for line in open(path):
        if line.startswith('v '):
            v.append([float(x) for x in line.split()[1:4]])
        elif line.startswith('vt '):
            vt.append([float(x) for x in line.split()[1:3]])
        elif line.startswith('g '):
            g = line[2:].strip()
        elif line.startswith('f '):
            corners = []
            for t in line.split()[1:]:
                p = t.split('/')
                corners.append((int(p[0]) - 1, int(p[1]) - 1 if len(p) > 1 and p[1] else -1))
            faces.append(corners)
            groups.setdefault(g, []).append(len(faces) - 1)
    return {'v': np.array(v, np.float64), 'vt': np.array(vt, np.float64), 'f': faces, 'groups': groups}

def _ramp(x):
    hi = max(0.0, x * 2 - 1); lo = max(0.0, 1 - x * 2)
    return lo, 1 - hi - lo, hi

def factors(p):
    """Factor values for a parameter set, as in human.py."""
    f = {'female': 1 - p['gender'], 'male': p['gender']}
    a = p['age']
    if a < .5:
        young = max(0.0, (a - .1875) * 3.2)
        f.update(baby=max(0.0, 1 - a * 5.333), young=young, old=0.0,
                 child=max(0.0, min(1.0, 5.333 * a) - young))
    else:
        old = max(0.0, a * 2 - 1)
        f.update(baby=0.0, child=0.0, old=old, young=1 - old)
    for name, key in (('muscle', 'muscle'), ('weight', 'weight')):
        lo, avg, hi = _ramp(p[key])
        f['min' + name], f['average' + name], f['max' + name] = lo, avg, hi
    h = p['height']
    f['maxheight'] = max(0.0, h * 2 - 1); f['minheight'] = max(0.0, 1 - h * 2)
    q = p.get('proportions', .5)
    f['idealproportions'] = max(0.0, q * 2 - 1); f['uncommonproportions'] = max(0.0, 1 - q * 2)
    for race in ('african', 'asian', 'caucasian'):
        f[race] = p[race]
    return f

AGES = ('baby', 'child', 'young', 'old')
def macro_targets():
    out = []
    for g in ('female', 'male'):
        for a in AGES:
            for r in ('african', 'asian', 'caucasian'):
                out.append((f'macrodetails/{r}-{g}-{a}.target', (r, g, a)))
            for m in ('minmuscle', 'averagemuscle', 'maxmuscle'):
                for w in ('minweight', 'averageweight', 'maxweight'):
                    out.append((f'macrodetails/universal-{g}-{a}-{m}-{w}.target', (g, a, m, w)))
                    for h in ('minheight', 'maxheight'):
                        out.append((f'macrodetails/height/{g}-{a}-{m}-{w}-{h}.target', (g, a, m, w, h)))
                    for q in ('idealproportions', 'uncommonproportions'):
                        out.append((f'macrodetails/proportions/{g}-{a}-{m}-{w}-{q}.target', (g, a, m, w, q)))
    return out

def body(data, p):
    """Vertex positions (decimetres) of the base mesh for macro parameters p."""
    f = factors(p)
    v = data.obj['v'].copy()
    for rel, parts in macro_targets():
        w = 1.0
        for part in parts:
            w *= f[part]
            if w == 0: break
        if w > 1e-6:
            v += w * data.target(rel)
    return v

def read_proxy(path):
    """A .mhclo or .proxy: header fields, reference rows, scale data and deleted vertices."""
    head, refs, delete, section = {}, [], [], None
    for raw in open(path):
        line = raw.split('#', 1)[0].strip()
        if not line: continue
        words = line.split()
        key = words[0]
        if key == 'verts': section = 'verts'; continue
        if key == 'delete_verts': section = 'delete'; continue
        if section == 'verts' and re.match(r'^-?\d', key):
            if len(words) == 1:
                refs.append(([int(words[0])] * 3, [1.0, 0, 0], [0.0, 0, 0]))
            else:
                refs.append(([int(x) for x in words[:3]], [float(x) for x in words[3:6]], [float(x) for x in words[6:9]]))
            continue
        if section == 'delete' and re.match(r'^\d', key):
            # Ranges are written "a - b" with spaces.
            nums = re.findall(r'\d+|-', line); i = 0
            while i < len(nums):
                if i + 2 < len(nums) and nums[i + 1] == '-':
                    delete.extend(range(int(nums[i]), int(nums[i + 2]) + 1)); i += 3
                else:
                    delete.append(int(nums[i])); i += 1
            continue
        head.setdefault(key, []).append(words[1:])
    return {'head': head, 'refs': refs, 'delete': sorted(set(delete))}

def fit_proxy(proxy, coords, ref_coords):
    """Proxy vertex positions on a morphed body, as proxy.py getCoords."""
    idx = np.array([r[0] for r in proxy['refs']]); w = np.array([r[1] for r in proxy['refs']])
    off = np.array([r[2] for r in proxy['refs']])
    scale = np.ones(3)
    for axis, key in enumerate(('x_scale', 'y_scale', 'z_scale')):
        if key in proxy['head']:
            a, b, den = proxy['head'][key][0]
            scale[axis] = abs(coords[int(a), axis] - coords[int(b), axis]) / float(den)
    return (coords[idx] * w[..., None]).sum(1) + off * scale

def joints(data, coords):
    """Centre of every joint-* vertex group."""
    out = {}
    for name, fis in data.obj['groups'].items():
        if name.startswith('joint-'):
            vs = sorted({c[0] for fi in fis for c in data.obj['f'][fi]})
            out[name[6:]] = coords[vs].mean(0)
    return out
