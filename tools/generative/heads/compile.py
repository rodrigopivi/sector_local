"""GEN_26: compile the pinned GNM v4 bind pose to self-contained glTF 2.0."""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import tempfile

import numpy as np

MODEL = "89bfb586614cf9baf7afbbe552877d6e96ea9d1877117fb8d01ebca0b0a2fc44"
LICENSE = "ba12fffb7f905c67daa3e0d9656e8638d3a0d0eee70862ec17da7db429be19f0"
SOURCE = "https://github.com/google/GNM/tree/90ba15b0d4ab97c32414a363463f66e8e9215b18"
WEIGHTS = "https://huggingface.co/google/gnm-v4/blob/e79c193317f634d9d608118cd15035fe7ed69a03/v4_0/gnm_head.npz"
ROTATE = np.array([-1, 1, -1], dtype='<f4')
CHANNELS = ['left_eye_region_000', 'right_eye_region_000',
            'lower_face_region_000', 'lower_face_region_001']


def digest(data):
    return hashlib.sha256(data).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def neck_ring(pos, faces):
    # The only open boundary below 15 cm in the pinned neutral topology.
    edges = np.vstack([faces[:, [i, (i+1) % 3]] for i in range(3)])
    edges, counts = np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)
    graph = {}
    for a, b in edges[(counts == 1) & (pos[edges, 1] < .15).all(axis=1)]:
        graph.setdefault(a, []).append(b)
        graph.setdefault(b, []).append(a)
    require(len(graph) == 110 and all(len(v) == 2 for v in graph.values()), "neck boundary")
    ring = [min(graph)]
    while len(ring) < len(graph):
        candidates = [i for i in graph[ring[-1]] if i not in ring]
        require(candidates, "disconnected neck")
        ring.append(min(candidates))
    require(ring[0] in graph[ring[-1]], "open neck")
    return np.asarray(ring)


def normals(points, faces):
    # Accumulate before UV splits so the lighting stays continuous across seams.
    a, b, c = points[faces].transpose(1, 0, 2)
    area = np.cross(b-a, c-a)
    require(np.all(np.linalg.norm(area, axis=1) > 0), "collapsed triangle")
    n = np.zeros_like(points)
    for i in range(3):
        np.add.at(n, faces[:, i], area)
    lengths = np.linalg.norm(n, axis=1, keepdims=True)
    require(np.all(lengths[np.unique(faces)] > 0), "invalid normal")
    return n / np.where(lengths > 0, lengths, 1)


def glb(attributes, indices, morphs, metadata):
    binary = bytearray()
    views, accessors = [], []

    def store(array, bounds=False):
        array = np.ascontiguousarray(array)
        require(np.isfinite(array).all(), "nonfinite data")
        binary.extend(bytes(-len(binary) % 4))
        view = len(views)
        views.append(dict(buffer=0, byteOffset=len(binary), byteLength=array.nbytes))
        binary.extend(array.tobytes())
        acc = dict(bufferView=view, count=len(array),
                   componentType={'<u2': 5123, '<f4': 5126}[array.dtype.str],
                   type='SCALAR' if array.ndim == 1 else 'VEC'+str(array.shape[1]))
        if bounds:
            acc.update(min=array.min(0).tolist(), max=array.max(0).tolist())
        accessors.append(acc)
        return view

    def encode(attrs):
        return {k: store(v.astype('<f4', copy=False), k == 'POSITION') for k, v in attrs.items()}

    primitive = dict(attributes=encode(attributes), indices=store(indices),
                     targets=[encode(m) for m in morphs.values()])
    mesh = dict(primitives=[primitive], weights=[0]*len(morphs),
                extras=dict(targetNames=list(morphs), sectorLocal=metadata))
    doc = dict(asset=dict(version='2.0', generator='SectorLocal GEN_26 v1',
                          copyright='Google GNM and Salvador Medina. See LICENSE and manifest.json.'),
               scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0)], meshes=[mesh],
               buffers=[dict(byteLength=len(binary))], bufferViews=views, accessors=accessors)
    header = json.dumps(doc, separators=(',', ':'), allow_nan=False).encode()
    header += b' ' * (-len(header) % 4)
    binary.extend(bytes(-len(binary) % 4))
    return (struct.pack('<4sIII4s', b'glTF', 2, 28+len(header)+len(binary), len(header), b'JSON')
            + header + struct.pack('<I4s', len(binary), b'BIN\0') + binary)


def build(data, seed, mode):
    require(str(data['version']) == '4.0' and str(data['variant']) == 'head', 'wrong model version')
    faces = data['triangles']
    base = data['template_vertex_positions']
    require(faces.min() >= 0 and faces.max() < len(base), 'index out of range')
    ring = neck_ring(base, faces)
    groups = dict(zip(data['vertex_group_names'], data['vertex_groups']))
    regions = data['mesh_component_names'].tolist()
    order, ranges = [], {}
    for name in regions:
        ids = np.flatnonzero((groups[name][faces] > .5).all(axis=1))
        ranges[name] = [len(order), len(ids)]
        order.extend(ids)
    require(len(set(order)) == len(order) == len(faces), 'incomplete mesh regions')
    if mode == 'light':
        ranges = {name: ranges[name] for name in ('skin', 'left_eye', 'right_eye')}
        order = order[:sum(count for _, count in ranges.values())]
    faces = faces[order]
    uv = data['triangle_uvs'][order].reshape(-1, 2)
    require(uv.min() >= 0 and uv.max() <= 1, 'invalid UV')
    # One vertex per (source point, UV) pair. All six regions retain local UVs.
    pairs, remap = np.unique(np.column_stack([faces.ravel(), uv]), axis=0, return_inverse=True)
    ids = pairs[:, 0].astype(int)
    require(len(ids) < 65536, 'index width')
    basis = data['vertex_identity_basis'][:16]
    weights = np.zeros(16, np.float32)
    if seed is not None:
        weights[:] = np.random.default_rng(seed).uniform(-1, 1, 16)
    pos = (base + np.einsum('i,ijk->jk', weights, basis)) * ROTATE
    joints = (data['template_joint_positions'] +
              np.einsum('i,ijk->jk', weights, data['joint_identity_basis'][:16])) * ROTATE
    n = normals(pos, faces)
    attrs = dict(POSITION=pos[ids], NORMAL=n[ids], TEXCOORD_0=pairs[:, 1:])
    deltas = dict(zip(data['expression_names'].tolist(), data['expression_basis']))
    selected = {k: deltas[k] for k in CHANNELS}
    if mode == 'bank':
        selected.update(zip(data['identity_names'][:16].tolist(), basis))
    morphs = {}
    for k, delta in selected.items():
        delta = delta * ROTATE
        if k in CHANNELS:
            require(not delta[ring].any(), 'expression moves neck')
        morphs[k] = dict(POSITION=delta[ids], NORMAL=(normals(pos+delta, faces)-n)[ids])
    anchors = np.searchsorted(ids, ring)
    require(np.array_equal(ids[anchors], ring), 'missing neck')
    meta = dict(schema=1, mode=mode, seed=seed, units='m', up='+Y', forward='-Z',
                neckRing=anchors.tolist(), triangleRanges=ranges,
                bindJoints=dict(zip(data['joint_names'].tolist(), joints.tolist())),
                vertices=len(ids), triangles=len(faces), channels=list(morphs))
    return glb(attrs, remap.ravel().astype('<u2'), morphs, meta), meta


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('model', type=Path)
    parser.add_argument('license', type=Path)
    parser.add_argument('out', type=Path)
    parser.add_argument('--mode', choices=['full', 'light', 'bank'], default='full')
    parser.add_argument('--seed', type=int)
    args = parser.parse_args()
    if args.seed is not None and (args.mode == 'bank' or not 0 <= args.seed < 2**32):
        parser.error('use an unsigned 32-bit seed for baked heads only')
    if args.out.exists():
        parser.error('choose a new output directory')
    notice = args.license.read_bytes()
    require(digest(notice) == LICENSE, 'wrong upstream license')
    with args.model.open('rb') as f:
        require(hashlib.file_digest(f, 'sha256').hexdigest() == MODEL, 'wrong v4.0 model checksum')
        f.seek(0)
        with np.load(f, allow_pickle=False) as data:
            binary, meta = build(data, args.seed, args.mode)
    manifest = dict(schema=1, model='GNM Head 4.0', source=SOURCE, weights=WEIGHTS,
                    modelSha256=MODEL, license='Apache-2.0 AND MIT', notice='LICENSE',
                    noticeSha256=LICENSE, asset='head.glb', bytes=len(binary),
                    sha256=digest(binary), geometry=meta,
                    changes='Selected GNM bind geometry and modes, rotated axes, split UVs and computed normals.')
    with tempfile.TemporaryDirectory(dir=args.out.parent) as tmp:
        dest = Path(tmp)
        (dest/'LICENSE').write_bytes(notice)
        (dest/'head.glb').write_bytes(binary)
        (dest/'manifest.json').write_text(json.dumps(manifest, indent=2, sort_keys=True)+'\n')
        dest.rename(args.out)


if __name__ == '__main__':
    main()
