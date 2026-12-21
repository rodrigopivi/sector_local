"""Rebuild only the shipped body basis of tools/residents/bake.py and time it.

  qa-output/ART_14/venv/bin/python tools/generative/bodies/control_basis.py ART_14_SRC OUT

Reuses bake.py's sampler and features, so the result can be compared with
residents.bin. Clothes, atlases and faces are left out: Anny provides none.
"""
import json, resource, sys, time, warnings
from pathlib import Path
import numpy as np
warnings.filterwarnings('ignore')
HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[2]
sys.path[:0] = [str(ROOT / 'tools/residents'), str(HERE)]
import bake, mh
from extract import used_vertices

def main(sources, out):
    sources, out = Path(sources), Path(out); began = time.perf_counter()
    manifest = json.loads((ROOT / 'src/residents/residents.json').read_text())
    data = mh.Data(str(sources / 'mh/makehuman/data'))
    used = np.array(used_vertices(mh, data, sources, manifest))
    body = sorted({c[0] for i in data.obj['groups']['body'] for c in data.obj['f'][i]})
    rng = np.random.default_rng(14); X, P = [], []
    for _ in range(bake.SAMPLES):
        p = bake.sample_params(rng); v = mh.body(data, p)
        y0 = v[body, 1].min(); h = v[body, 1].max() - y0
        X.append(bake.our((v - [0, y0, 0]) * (bake.STATURE / h * 10))[used].ravel()); P.append([p[k] for k in bake.PARAMS])
    X = np.array(X); mean = X.mean(0)
    _, _, Vt = np.linalg.svd(X - mean, full_matrices=False); basis = Vt[:bake.K]
    F = bake.features(np.array(P)); W, *_ = np.linalg.lstsq(F, (X - mean) @ basis.T, rcond=None)
    error = np.linalg.norm((F @ W @ basis + mean - X).reshape(len(X), -1, 3), axis=2) * 1000
    raw = (ROOT / 'src/residents/residents.bin').read_bytes()
    def section(name):
        o, n, t = manifest['sections'][name]; return np.frombuffer(raw, t, n, o)
    shipped = section('basis').reshape(bake.K, -1) * section('basisScale')[:, None]
    result = {'seconds': time.perf_counter() - began, 'peakMb': resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 2 ** 20,
              'meanDifferenceMm': float(np.abs(section('mean') - mean).max() * 1000),
              'basisAgreement': float(np.abs((shipped * basis).sum(1)).min()),
              'fitMeanMm': float(error.mean()), 'fitMaxMm': float(error.max())}
    (out / 'control-cost.json').write_text(json.dumps(result, indent=1) + '\n'); print(json.dumps(result))

if __name__ == '__main__': main(*sys.argv[1:3])
