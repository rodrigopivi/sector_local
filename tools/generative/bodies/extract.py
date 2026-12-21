"""Build matched rest bodies for the GEN_38 study. Offline only, never shipped.

  python tools/generative/bodies/extract.py ANNY_CLONE ART_14_SRC OUT

ANNY_CLONE is the revision pinned in study.json. ART_14_SRC holds the CC0
MakeHuman inputs named in tools/residents/bake.py (mh/ and sys/). Two rest
bodies are written per case, both on the baked vertex order of residents.bin,
metres, Y up, facing -Z, 1.75 m with the soles at 0, as the runtime expects:

  makehuman  the CC0 targets evaluated by our own reader, without the PCA
  anny       Anny's own phenotype interpolation

control.mjs adds the shipped body. Both arms here reach the requested stature
through their own height parameter. Network access is refused and the
non-commercial SMPL and SMPL-X paths are never imported.
"""
import hashlib, json, os, resource, socket, sys, time
from pathlib import Path

def refuse(*_, **__): raise RuntimeError('GEN_38 runs offline')
socket.socket.connect = refuse
socket.create_connection = refuse

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
STUDY = json.loads((HERE / 'study.json').read_text())
RESTRICTED = ('smplx', 'smpl', 'smplh', 'chumpy')

def verify(clone):
    """Stop on any pinned input that differs, before Anny is imported."""
    for name, want in STUDY['anny']['sha256'].items():
        path = Path(clone) / name
        if not path.is_file(): raise SystemExit('missing Anny input ' + name)
        if hashlib.sha256(path.read_bytes()).hexdigest() != want: raise SystemExit('wrong checksum for ' + name)

def used_vertices(mh, data, sources, manifest):
    """The base-mesh vertices kept by bake.py, in its order."""
    used = {c[0] for i in data.obj['groups']['body'] for c in data.obj['f'][i]}
    for a in manifest['assets']:
        folder = {'hair': 'hair'}.get(a['kind'], 'clothes')
        path = sources / 'sys' / folder / a['name'] / (a['name'] + '.mhclo')
        if a['kind'] == 'eyes': path = sources / 'mh/makehuman/data/eyes/high-poly/high-poly.mhclo'
        p = mh.read_proxy(path)
        used |= {i for r in p['refs'] for i in r[0]}
        for key in ('x_scale', 'y_scale', 'z_scale'):
            if key in p['head']: used |= {int(p['head'][key][0][0]), int(p['head'][key][0][1])}
    rig = json.loads((sources / 'mh/makehuman/data/rigs/default.mhskel').read_text())
    names = dict(hip='upperleg01', knee='lowerleg01', ankle='foot', shoulder='upperarm01', elbow='lowerarm01', wrist='wrist', eye='eye')
    lists = {k + s: rig['joints'][f'{v}.{s}____head'] for k, v in names.items() for s in 'LR'}
    lists.update(waist=rig['joints']['spine04____head'], neck=rig['joints']['neck01____head'], crown=rig['joints']['head____tail'])
    for ids in lists.values(): used |= set(ids)
    used = sorted(used); slot = {v: i for i, v in enumerate(used)}
    if len(used) != manifest['used']: raise SystemExit('vertex order differs from residents.bin')
    # The shipped joint lists prove the order, not only the count.
    for name, ids in lists.items():
        if [slot[i] for i in ids] != manifest['joints'][name]: raise SystemExit('joint order differs: ' + name)
    return used

def main(clone, sources, out):
    verify(clone)
    sources, out = Path(sources), Path(out)
    out.mkdir(parents=True, exist_ok=True)
    os.environ['ANNY_CACHE_DIR'] = str((out / 'anny-cache').resolve())
    import numpy as np
    import torch
    torch.set_num_threads(4)
    began = time.perf_counter()
    import anny
    model = anny.Anny(rig=STUDY['anny']['rig'], topology=STUDY['anny']['topology'], phenotypes='all', skinning_method='lbs').to(torch.float64)
    seconds = time.perf_counter() - began
    if any(m.split('.')[0] in RESTRICTED for m in sys.modules): raise SystemExit('restricted dependency loaded')
    sys.path.insert(0, str(ROOT / 'tools/residents'))
    import mh
    data = mh.Data(str(sources / 'mh/makehuman/data'))
    manifest = json.loads((ROOT / 'src/residents/residents.json').read_text())
    used = used_vertices(mh, data, sources, manifest)
    body = sorted({c[0] for i in data.obj['groups']['body'] for c in data.obj['f'][i]})
    if not np.array_equal(np.asarray(model.base_mesh_vertex_indices), np.arange(len(data.obj['v']))): raise SystemExit('Anny vertex order changed')

    def from_anny(v): return np.stack([-v[:, 0], v[:, 2], v[:, 1]], 1)  # Z up, facing -Y, metres
    def anny_body(p):
        # Same anchors as MakeHuman ages: young .5 and old 1 sit at 2/3 and 1.
        q = {**p, 'gender': 1 - p['gender'], 'age': 2 / 3 + (p['age'] - .5) * 2 / 3}
        r = model(pose_parameters=None, phenotype_kwargs=q)
        return from_anny(r['rest_vertices'][0].numpy()), from_anny(r['rest_bone_heads'][0].numpy())
    def make_body(p):
        return mh.body(data, p) * [-.1, .1, -.1], None
    def stature(v): return float(np.ptp(v[body, 1]))
    def solve(f, p, target):
        """Height parameter that reaches a stature, by bisection."""
        lo, hi = 0., 1.
        for _ in range(26):
            mid = (lo + hi) / 2
            if stature(f({**p, 'height': mid})[0]) < target: lo = mid
            else: hi = mid
        return (lo + hi) / 2
    r = STUDY['resident']
    base = dict(gender=r['gender'], age=r['age'], proportions=r['proportions'], asian=r['asian'], african=r['african'],
                caucasian=1 - r['asian'] - r['african'])
    report = {'cases': {}}
    arrays = {}
    for s, target in STUDY['statures'].items():
        for b, build in STUDY['builds'].items():
            for arm, f in (('makehuman', make_body), ('anny', anny_body)):
                p = {**base, **build}
                p['height'] = solve(f, p, target)
                v, heads = f(p)
                y0, k = v[body, 1].min(), 1.75 / stature(v)
                name = f'{s}-{b}-{arm}'
                arrays[name] = ((v - [0, y0, 0]) * k)[used].astype(np.float32)
                if heads is not None: arrays[name + '-heads'] = ((heads - [0, y0, 0]) * k).astype(np.float32)
                report['cases'][name] = {'height': p['height'], 'stature': stature(v)}
    # Raw parity between the two readers at one height extreme and the midpoint.
    parity = {}
    for h in (0., .5, 1.):
        p = {**base, 'weight': .5, 'muscle': .5, 'height': h}
        a, m = anny_body(p)[0][body], make_body(p)[0][body]
        e = np.linalg.norm(a - m, axis=1) * 1000
        parity[str(h)] = {'meanMm': float(e.mean()), 'maxMm': float(e.max()), 'annyM': float(np.ptp(a[:, 1])), 'makehumanM': float(np.ptp(m[:, 1]))}
    report['parity'] = parity
    # Independent check of study.py: Anny's own posed vertices for one bent pose.
    import roma
    p = {**base, **STUDY['builds']['average'], 'height': report['cases']['reference-average-anny']['height'], 'gender': 1 - base['gender'],
         'age': 2 / 3 + (base['age'] - .5) * 2 / 3}
    rest = model(pose_parameters=None, phenotype_kwargs=p)
    angles = torch.zeros(len(model.bone_labels), 3, dtype=torch.float64)
    for i, n in enumerate(model.bone_labels): angles[i] = torch.tensor([.3 * np.sin(i), .2 * np.cos(2 * i), .25 * np.sin(3 * i)])
    turn = roma.rotvec_to_rotmat(angles)
    world = torch.eye(4, dtype=torch.float64).repeat(len(angles), 1, 1)
    world[:, :3, :3] = turn @ rest['rest_bone_poses'][0, :, :3, :3]
    world[0, :3, 3] = rest['rest_bone_heads'][0, 0]
    posed = model(pose_parameters=world[None], phenotype_kwargs=p, pose_parameterization='world-orient')
    arrays['check-turn'] = turn.numpy(); arrays['check-rest'] = rest['rest_vertices'][0].numpy()
    arrays['check-heads'] = rest['rest_bone_heads'][0].numpy(); arrays['check-posed'] = posed['vertices'][0].numpy()
    arrays['weights'] = model.vertex_bone_weights.numpy().astype(np.float32); arrays['indices'] = model.vertex_bone_indices.numpy().astype(np.uint8)
    arrays['parents'] = np.asarray(model.bone_parents, np.int16); arrays['used'] = np.asarray(used, np.int32)
    slot = {v: i for i, v in enumerate(used)}
    quads = [[slot[c[0]] for c in data.obj['f'][i]] for i in data.obj['groups']['body']]
    arrays['triangles'] = np.array([t for q in quads for t in ([q[:3]] + ([[q[0], q[2], q[3]]] if len(q) == 4 else []))], np.int32)
    report['bones'] = list(model.bone_labels)
    report['blendshapes'] = list(model.blendshapes.shape)
    report['influences'] = int((np.asarray(model.vertex_bone_weights)[body] > 0).sum(1).max())
    np.savez(out / 'bodies.npz', **arrays)
    for n, a in arrays.items():
        if n.endswith(('-anny', '-makehuman')): (out / (n + '.f32')).write_bytes(a.tobytes())
    report['sha256'] = {n: hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest() for n, a in sorted(arrays.items())}
    cost = {'secondsTotal': time.perf_counter() - began, 'annyBuildSeconds': seconds, 'peakMb': resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 2 ** 20,
            'cacheBytes': sum(f.stat().st_size for f in (out / 'anny-cache').rglob('*') if f.is_file())}
    (out / 'extract.json').write_text(json.dumps(report, indent=1) + '\n')
    (out / 'cost.json').write_text(json.dumps(cost, indent=1) + '\n')
    print(json.dumps({**cost, 'parity': parity}, indent=1))

if __name__ == '__main__':
    if len(sys.argv) != 4: raise SystemExit(__doc__)
    main(*sys.argv[1:])
