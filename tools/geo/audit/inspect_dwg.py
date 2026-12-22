"""Compare LibreDWG JSON to ASCII DXF by handle. Emit aggregates only."""
import collections
import json
import math
import sys


def records(stream):
    fields = collections.defaultdict(list)
    lines = iter(stream)
    for line in lines:
        code = int(line)
        value = next(lines).strip()
        if code == 0:
            if fields.get(5):
                yield int(fields[5][0], 16), fields
            fields = collections.defaultdict(list)
        fields[code].append(value)
    if fields.get(5):
        yield int(fields[5][0], 16), fields


def geometry(obj):
    kind = obj['entity']
    if kind == 'SPLINE':
        if obj.get('fit_pts'):
            return 11, obj['fit_pts']
        return 10, [[p['x'], p['y'], p['z']] for p in obj['ctrl_pts']]
    if kind == 'VERTEX_2D':
        return 10, [obj['point']]
    if kind == 'LWPOLYLINE':
        return 10, [[x, y, obj.get('elevation', 0)] for x, y in obj['points']]
    raise ValueError(kind)


def compare(obj, fields, layer):
    kind = obj['entity']
    expected = 'VERTEX' if kind == 'VERTEX_2D' else kind
    if fields[0] != [expected] or fields[8] != [layer]:
        raise ValueError('DXF type or layer mismatch')
    code, points = geometry(obj)
    axes = [fields[code + offset] for offset in (0, 10, 20)]
    if kind == 'LWPOLYLINE':
        axes[2] = fields.get(38, ['0']) * len(points)
    if not points or any(len(axis) != len(points) for axis in axes):
        raise ValueError('point count mismatch')
    for p, q in zip(points, zip(*axes)):
        if len(p) != 3 or not math.dist(p, list(map(float, q))) <= 1e-6:
            raise ValueError('coordinate mismatch')
    return points


def audit(data, stream):
    objects = data['OBJECTS']
    layers = {o['handle'][-1]: o['name'] for o in objects if o.get('object') == 'LAYER'}
    counts = {name: collections.Counter() for name in layers.values()}
    checks = {}
    labels = set()
    for o in objects:
        if 'entity' not in o:
            continue
        name = layers[o['layer'][-1]]
        kind = o['entity']
        counts[name][kind] += 1
        if name == 'texto cota' and kind == 'TEXT':
            value = o['text_value'].replace(' ', '')
            if value.isdigit():
                labels.add(int(value))
        if name in ('curvas1', 'curvas5', 'Plaza de Armas'):
            if kind == 'SEQEND' or (kind == 'POLYLINE_2D' and o['elevation'] == 0):
                continue
            if o.get('extrusion', [0, 0, 1]) != [0, 0, 1]:
                raise ValueError('nonstandard object coordinates')
            checks[o['handle'][-1]] = (o, name)
    points = collections.Counter()
    z = collections.Counter()
    for handle, fields in records(stream):
        if handle not in checks:
            continue
        obj, name = checks.pop(handle)
        try:
            coords = compare(obj, fields, name)
        except ValueError as error:
            raise ValueError(f'handle {handle:X}: {error}') from error
        points[name] += len(coords)
        if name.startswith('curvas'):
            z.update(p[2] for p in coords)
    if checks or not z or not points['Plaza de Armas']:
        raise ValueError(f'incomplete comparison, {len(checks)} handles missing')
    return dict(reader=data['created_by'], version=data['FILEHEADER']['version'],
                header={k: data['HEADER'][k] for k in ('EXTMIN', 'EXTMAX', 'INSUNITS')},
                geodata=sum(o.get('object') == 'GEODATA' for o in objects),
                layers=counts, checked_points=points, contour_z_counts=z,
                numeric_labels=sorted(labels))


if __name__ == '__main__':
    with open(sys.argv[1], encoding='utf8') as source, open(sys.argv[2], encoding='latin1') as dxf:
        print(json.dumps(audit(json.load(source), dxf), indent=2, sort_keys=True))
