"""Optional independent acceptance run against Google's NumPy evaluator (GEN_25 environment)."""
import gzip
import json
from pathlib import Path
import struct
import sys

import numpy as np
from gnm.shape import gnm_numpy


def parse(path):
    raw = path.read_bytes()
    length = struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:20+length])
    p = doc['meshes'][0]['primitives'][0]

    def positions(attrs):
        acc = doc['accessors'][attrs['POSITION']]
        view = doc['bufferViews'][acc['bufferView']]
        return np.frombuffer(raw, '<f4', count=3*acc['count'],
                             offset=28+length+view['byteOffset']).reshape(-1, 3)

    return positions(p['attributes']), [positions(target) for target in p['targets']]


def measure(model, root):
    gnm = gnm_numpy.GNM.from_custom_file(str(model))
    report = {}
    for name in ['neutral', 'a', 'light', 'bank']:
        directory = root / name
        m = json.loads((directory/'manifest.json').read_text())
        geo = m['geometry']
        path = directory/'head.glb'
        report[name] = {k: geo[k] for k in ('seed', 'vertices', 'triangles', 'mode')}
        report[name].update(bytes=m['bytes'], gzip6=len(gzip.compress(path.read_bytes(), 6)),
                            sha256=m['sha256'], targets=len(geo['channels']))

    # Recover the buffer's sorted source indices independently of the compiler.
    with np.load(model, allow_pickle=False) as d:
        combined = np.column_stack([d['triangles'].ravel(), d['triangle_uvs'].reshape(-1, 2)])
        ids = np.unique(combined, axis=0)[:, 0].astype(int)
    w = np.zeros(gnm.identity_dim, np.float32)
    w[:16] = np.random.default_rng(42).uniform(-1, 1, 16)
    head, poses = parse(root/'a/head.glb')
    template, channels = parse(root/'bank/head.glb')
    reconstructed = template + np.einsum('i,ijk->jk', w[:16], np.stack(channels[4:]))
    errors = {'bank_to_baked': float(abs(reconstructed-head).max())}
    for i, channel in enumerate([None, 0, 100, 200, 201]):
        expression = np.zeros(gnm.expression_dim, np.float32)
        actual = head
        if channel is not None:
            expression[channel] = 1
            actual = head + poses[i-1]
        reference = gnm(w, expression)[ids] * [-1, 1, -1]
        errors[f'gnm_{channel if channel is not None else "neutral"}'] = float(abs(reference-actual).max())
    if not all(e < 1e-6 for e in errors.values()):
        raise ValueError(errors)
    report['max_axis_error_m'] = errors
    return report


if __name__ == '__main__':
    print(json.dumps(measure(*map(Path, sys.argv[1:])), indent=2))
