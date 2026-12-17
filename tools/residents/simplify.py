"""Reduce clothing, hair and body meshes for residents (ART_14).

Quadric simplification (pyfqmr, MIT) runs on the render mesh, where every
texture seam is an open border, so seams and borders stay in place. Each kept
vertex snaps to its nearest original render vertex of the same uv island:
kept vertices keep their MakeHuman references, skin weights, deletion masks
and uv, and only the triangles change.
"""
import numpy as np

def islands(tris, n):
    parent = np.arange(n)
    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]; a = parent[a]
        return a
    for a, b, c in tris:
        ra, rb, rc = find(a), find(b), find(c)
        parent[rb] = ra; parent[find(rc)] = ra
    return np.array([find(i) for i in range(n)])

def simplify(points, tris, pos, uv, target):
    """points: positions; tris: (T, 3) render-vertex triangles; pos: render
    vertex -> position; uv: (R, 2). Returns new render-vertex triangles."""
    import pyfqmr
    pos = np.asarray(pos); tris = np.asarray(tris)
    if len(tris) <= target: return tris
    used = np.unique(tris); local = -np.ones(len(pos), int); local[used] = np.arange(len(used))
    p = points[pos[used]].astype(np.float64)
    s = pyfqmr.Simplify()
    s.setMesh(p, local[tris].astype(np.int32))
    s.simplify_mesh(target_count=int(target), aggressiveness=5, preserve_border=True, verbose=False)
    v, f, _ = s.getMesh()
    island = islands(local[tris], len(used))
    # Every new vertex: the original render vertices at the nearest spot.
    cands = []
    for a in range(0, len(v), 256):
        d = ((v[a:a + 256, None] - p[None]) ** 2).sum(-1)
        best = d.min(1, keepdims=True)
        for row, b in zip(d, best): cands.append(np.where(row <= b[0] + 1e-12)[0])
    out = []
    for tri in f:
        c = [cands[k] for k in tri]
        single = [x[0] for x in c if len(x) == 1]
        home = np.bincount(island[single]).argmax() if single else island[c[0][0]]
        pick = [next((r for r in x if island[r] == home), x[0]) for x in c]
        if len(set(pick)) == 3: out.append(pick)
    return used[np.array(out)]

def compact(tris, n):
    """Drop unused render vertices: returns (kept indices, remapped tris)."""
    keep = np.unique(tris); remap = -np.ones(n, int); remap[keep] = np.arange(len(keep))
    return keep, remap[tris]
