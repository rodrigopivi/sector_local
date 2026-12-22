"""Offline GEO_06. X,Z in fountain metres. Requires Shapely 2."""
from math import floor
from shapely import extract_unique_points, LineString, Polygon, union_all, get_parts, polygonize
from shapely.affinity import translate
from shapely.ops import substring

MIN_FRONT = 6
MIN_DEPTH = 5
ROAD_RADIUS = 2.5
EPS = 1e-6


def pieces(g):
    if g.geom_type == 'Polygon':
        if g.area > EPS:
            yield g
    elif hasattr(g, 'geoms'):
        for item in g.geoms:
            yield from pieces(item)


def polygons(g):
    return union_all(list(pieces(g)))


def outlines(streets, south, north):
    # The through streets run in increasing Z. Clip only at shared vertices.
    def edge(key, index):
        return [(p[0], p[2]) for row in streets[key]['rows'] for p in [row['vertices'][index]]]
    bottom, top = edge(south, 0), edge(north, -1)
    west, east = edge('santa', -1), edge('francisco', 0)
    def between(points, a, b):
        return LineString(points[points.index(a):points.index(b)+1])
    sides = {'santa': between(west, top[0], bottom[0]),
             'francisco': between(east, top[-1], bottom[-1]),
             north: LineString(top), south: LineString(bottom)}
    rings = list(get_parts(polygonize(list(sides.values()))))
    if len(rings) != 1 or not rings[0].is_valid:
        raise ValueError('Expected one closed block between shared joins')
    return rings[0], sides


def exclusions(source, block, cut):
    protected, buildings = [], {}
    for record in source['areas']:
        shell = Polygon(record['outer'])
        if not block.intersects(shell):
            continue
        if record['protected'] or record['role'] != 'building':
            protected.append(shell)
        else:
            buildings[record['id']] = Polygon(record['outer'], record['inner'])
            protected.extend(Polygon(h) for h in record['inner'])
    # Include the enclosed centre of a service loop.
    for road in source['streets']:
        line = LineString(road['line'])
        if road['tags']['highway'] != 'service' and not block.intersects(line):
            continue
        protected.append(line.buffer(ROAD_RADIUS))
        if line.is_ring:
            protected.append(Polygon(line))
    if cut:
        x, z, d = cut
        protected.append(Polygon([(x,z), (x+d,z), (x,z-d)]))
    return polygons(union_all(protected).intersection(block)), buildings


def gaps(line, obstacles, dx, dz):
    # Sweep the minimum depth along the frontage. Project each blocked
    # interval back to the street, leaving a small buffer at both ends.
    band = Polygon([*line.coords, *list(translate(line,dx*MIN_DEPTH,dz*MIN_DEPTH).coords)[::-1]])
    ranges = []
    for part in pieces(band.intersection(obstacles)):
        limits = [line.project(point) for point in get_parts(extract_unique_points(part.exterior))]
        ranges.append((min(limits)-.1,max(limits)+.1))
    cursor = 0
    for a,b in sorted(ranges)+[(line.length,line.length)]:
        if a-cursor >= MIN_FRONT:
            yield cursor,a
        cursor = max(cursor,b)


def infer(sides, block, used, key):
    # Process through streets first. Each accepted lot blocks later fronts.
    lots = []
    for (name,line),(dx,dz) in zip(sides.items(),[(1,0),(-1,0),(0,1),(0,-1)]):
        for lo,hi in gaps(line,used,dx,dz):
            count = max(1,floor((hi-lo)/10+.5))
            step = (hi-lo)/count
            for i in range(count):
                a,b = lo+i*step,lo+(i+1)*step
                front = substring(line,a,b)
                for depth in (14,11,8,MIN_DEPTH):
                    back = translate(front,dx*depth,dz*depth)
                    raw = Polygon([*front.coords,*list(back.coords)[::-1]])
                    lot = polygons(raw.intersection(block))
                    if lot.geom_type != 'Polygon' or lot.interiors or lot.area < .85*step*depth:
                        continue
                    if lot.intersection(used).area > EPS:
                        continue
                    if front.difference(lot.buffer(.00001)).length > EPS:
                        continue
                    lots.append(dict(id=f'{key}/{name}/{round(a*1000)}', street=name,
                                     front=front, depth=depth, geom=lot))
                    used = union_all([used,lot])
                    break
    return lots


def derive(streets, source, south, north, chamfer):
    key = south+'-'+north
    block,sides = outlines(streets,south,north)
    reserve, buildings = exclusions(source,block,chamfer)
    occupied = reserve
    mapped,conflicts = [],[]
    for id,original in sorted(buildings.items()):
        clipped = polygons(original.intersection(block).difference(occupied))
        if original.area-clipped.area > .01:
            conflicts.append(id)
        if not clipped.is_empty:
            mapped.append(dict(id=id,geom=clipped))
            occupied = union_all([occupied,clipped])
    lots = infer(sides,block,occupied,key)
    rest = polygons(block.difference(union_all([occupied,*[p['geom'] for p in lots]])))
    return dict(id=key,block=block,sides=sides,reserve=reserve,buildings=buildings,
                mapped=mapped,conflicts=conflicts,lots=lots,rest=rest)
