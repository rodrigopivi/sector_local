"""Run from the built repository root. No decoding or browser needed."""
import json
import re
import struct
from collections import defaultdict
from pathlib import Path

here = Path(__file__).parent
textures = {p.read_bytes(): p.parent.name for p in Path('assets/textures').glob('*/*.png')
            if p.parent.name in ('bronze', 'sillar')}
groups = {
    'index': 'shell', 'bark': 'garden', 'grass': 'garden', 'leaf-cluster': 'garden',
    'ridges': 'skyline', 'kiara_1_dawn_2k': 'environment', 'face': 'player',
    'clothes': 'crowd', 'faces': 'crowd', 'residents': 'crowd',
    'basis_transcoder': 'upgrade', 'textureLoader': 'upgrade',
    'basis-license': 'notice', 'terrain': 'notice', 'pilot': 'pilot',
    'rain': 'rain', 'sunrise': 'study',
}

def group(path, raw):
    if path.startswith('pilot/'):
        return 'pilot'
    stem = re.sub(r'-[\w-]{8}$', '', Path(path).stem)
    if stem in ('arm', 'diff', 'nor_gl'):
        if path.endswith('.png'):
            return textures[raw]
        return {'.jpg': 'preview', '.ktx2': 'upgrade'}[Path(path).suffix]
    return groups[stem]

def dimensions(raw, suffix):
    if suffix == '.png':
        return struct.unpack_from('>II', raw, 16)
    if suffix == '.ktx2':
        return struct.unpack_from('<II', raw, 20)
    if suffix == '.hdr':
        h, w = re.search(rb'-Y (\d+) \+X (\d+)', raw[:1024]).groups()
        return int(w), int(h)
    if suffix == '.jpg':
        i = 2
        while raw[i:i+2] not in (b'\xff\xc0', b'\xff\xc1', b'\xff\xc2'):
            i += 2 + struct.unpack_from('>H', raw, i+2)[0]
        h, w = struct.unpack_from('>HH', raw, i+5)
        return w, h
    if suffix == '.webp':
        if raw[12:16] == b'VP8X':
            return tuple(int.from_bytes(raw[i:i+3], 'little')+1 for i in (24, 27))
        assert raw[12:16] == b'VP8 '
        return tuple(x & 16383 for x in struct.unpack_from('<HH', raw, 26))

def estimate(size, suffix):
    if not size:
        return 0
    w, h = size
    if suffix == '.hdr':
        return w*h*8
    total = 0
    while True:
        total += w*h*4
        if max(w,h) == 1:
            return total
        w,h = max(1,w//2), max(1,h//2)

runs = {}
for key in ('gpu','gl'):
    samples = json.loads((here/(key+'.json')).read_text())['samples']
    for sample in samples:
        if sample['fault'] is not None:
            continue
        requests = sample['requests']
        assert len({r['path'] for r in requests}) == len(requests)
        runs[key+sample['quality']] = {r['path']:r['transfer'] for r in requests}
assert len(runs) == 4
for tier in ('low','high'):
    assert runs['gpu'+tier].keys() == runs['gl'+tier].keys()
totals = defaultdict(lambda:[0,0,0,0])
rows = []
seen = set()
for f in sorted(Path('dist').rglob('*')):
    if not f.is_file():
        continue
    path = f.relative_to('dist').as_posix()
    seen.add(path)
    raw = f.read_bytes()
    name = group(path,raw)
    size = dimensions(raw,f.suffix)
    values = [len(raw),runs['gpulow'].get(path,0),runs['gpuhigh'].get(path,0),estimate(size,f.suffix)]
    totals[name] = [x+y for x,y in zip(totals[name],values)]
    rows.append([name,path,' × '.join(map(str,size)) if size else '—',*values])
assert all(set(run)<=seen for run in runs.values()), 'Trace does not match build'
print('# CORE_23 · Production inventory\n')
print('Bytes per group and file. Low and High are completed WebGPU transfers including deferred traffic. WebGL 2 requested the same paths. Texture estimates assume RGBA8 with full mip chains including uncompressed KTX2 fallback, and RGBA16F without mipmaps for HDR. Zero excludes non-image memory. See [scope and limits](README.md).\n')
print('| Group | Disk | Low | High | Texture estimate |\n|---|---:|---:|---:|---:|')
for name,values in sorted(totals.items()):
    print('|',name,'|',' | '.join(map(str,values)),'|')
print('| Total |',' | '.join(str(sum(v)) for v in zip(*totals.values())),'|')
print('\n| Group | Path | Dimensions | Disk | Low | High | Texture estimate |\n|---|---|---|---:|---:|---:|---:|')
for row in sorted(rows):
    print('|',' | '.join(map(str,row)),'|')
