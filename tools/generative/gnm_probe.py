"""Offline GEN_25 feasibility probe. Supply a trusted Google GNM checkout via PYTHONPATH."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import platform
import sys
import time

import numpy as np
from gnm.shape import gnm_numpy

MODEL = "89bfb586614cf9baf7afbbe552877d6e96ea9d1877117fb8d01ebca0b0a2fc44"


def identity(seed, count):
    # Synthetic diagnostics only. Perturb just the first 16 head components.
    weights = np.zeros(count, np.float32)
    weights[:16] = np.random.default_rng(seed).uniform(-1, 1, 16)
    return weights


def run(path):
    with path.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != MODEL:
            raise ValueError("Expected the pinned GNM Head v4.0 model")
    start = time.perf_counter()
    model = gnm_numpy.GNM.from_custom_file(str(path))
    load_ms = (time.perf_counter() - start) * 1000
    neutral = model()
    faces = model.triangles
    if not np.isfinite(neutral).all() or faces.min() < 0 or faces.max() >= len(neutral):
        raise ValueError("Invalid topology")
    with np.load(path, allow_pickle=False) as data:
        expression = np.zeros(model.expression_dim, np.float32)
        expression[list(data["expression_names"]).index("lower_face_region_000")] = 1
        basis = data["vertex_identity_basis"][:16].copy()
        eyes = data["template_joint_positions"][2:]
        components = data["mesh_component_names"].tolist()
        dense = data["expression_basis"].nbytes + data["vertex_identity_basis"].nbytes

    weights = [identity(i, model.identity_dim) for i in range(32)]
    heads, times = [], []
    for w in weights:
        start = time.perf_counter()
        head = model(identity=w)
        times.append((time.perf_counter() - start) * 1000)
        heads.append(head)
    replay = model(identity=identity(0, model.identity_dim))
    acted = model(identity=weights[0], expression=expression)
    if not np.array_equal(replay, heads[0]) or np.array_equal(replay, acted):
        raise ValueError("Unstable replay or ineffective expression")
    if len({h.tobytes() for h in heads}) != len(heads) or not np.isfinite([*heads, acted]).all():
        raise ValueError("Duplicate or nonfinite samples")

    # Compare only position payloads. Both paths need indices, UVs, materials and animation.
    # Quantize each component independently and compare to actual GNM output.
    scales = np.max(np.abs(basis), axis=(1, 2), keepdims=True) / 32767
    q = np.rint(basis / scales).astype("<i2")
    decoded = (q * scales).reshape(16, -1)
    reconstructed = neutral + (np.stack(weights)[:, :16] @ decoded).reshape(-1, *neutral.shape)
    error = np.linalg.norm(reconstructed - heads, axis=2) * 1000
    base = neutral.astype("<f4").tobytes()
    payload = base + scales.astype("<f4").tobytes() + q.tobytes()
    # Alternative: same neutral, then one int16 displacement mesh per actor.
    def compressed(data):
        return len(gzip.compress(data, compresslevel=6, mtime=0))

    baked = compressed(base)
    shared = compressed(payload)
    crossover = None
    for n, head in enumerate(heads, 1):
        delta = head - neutral
        scale = np.max(np.abs(delta)) / 32767
        packed = np.rint(delta / scale).astype("<i2")
        baked += compressed(np.asarray(scale, dtype="<f4").tobytes() + packed.tobytes())
        if crossover is None and shared + n*16*4 < baked:
            crossover = n

    return {
        "model_sha256": MODEL, "file_bytes": path.stat().st_size,
        "python": platform.python_version(), "numpy": np.__version__, "machine": platform.machine(),
        "vertices": len(neutral), "triangles": len(faces), "components": components,
        "identity": model.identity_dim, "expression": model.expression_dim,
        "dense_position_bases_bytes": dense, "joints": model.num_joints,
        "neutral_bounds_m": [neutral.min(0).tolist(), neutral.max(0).tolist()],
        "eye_spacing_mm": float(np.linalg.norm(eyes[0]-eyes[1])*1000),
        "unique_samples": len(heads), "seed0_sha256": hashlib.sha256(replay.tobytes()).hexdigest(),
        "expression_max_delta_mm": float(np.linalg.norm(replay-acted, axis=1).max()*1000),
        "load_ms": round(load_ms, 2), "warm_ms_median_p95": np.percentile(times, [50, 95]).round(3).tolist(),
        "positions_only": {
            "single_float32_bytes": len(base),
            "base_plus_16_int16_modes_bytes": len(payload),
            "shared_gzip6_bytes": shared,
            "baked_gzip6_bytes_with_base_32": baked,
            "shared_bytes_with_weights_32": shared + len(weights)*16*4,
            "first_shared_win_count": crossover,
            "float32_bytes_per_identity": 16*4,
            "reconstruction_max_mm": float(error.max()),
        },
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path)
    json.dump(run(parser.parse_args().model), sys.stdout, indent=2)
    print()
