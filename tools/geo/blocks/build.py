"""Run after rebuilding GEO_03 and GEO_05. No downloads or game imports."""
import json
from pathlib import Path
from shapely.geometry import mapping
from shapely import normalize, union_all
from derive import derive, MIN_FRONT, EPS

OUT = Path('qa-output/GEO_06')


def check(d):
    block = d['block']
    groups = [d['reserve'], d['rest']]
    for item in d['mapped']:
        shape = item['geom']
        if shape.difference(d['buildings'][item['id']]).area > EPS:
            raise ValueError('Changed source footprint')
        groups.append(shape)
    for lot in d['lots']:
        front = lot['front']
        if front.length < MIN_FRONT or not front.is_simple:
            raise ValueError('Short or invalid frontage')
        for edge in (lot['geom'].boundary,d['sides'][lot['street']]):
            if front.difference(edge.buffer(.00001)).length > EPS:
                raise ValueError('No direct street access')
        groups.append(lot['geom'])
    if any(not g.is_valid for g in groups):
        raise ValueError('Invalid area')
    merged = union_all(groups)
    overlap = sum(g.area for g in groups)-merged.area
    gap = merged.symmetric_difference(block).area
    if max(overlap,gap)>EPS:
        raise ValueError(f'Area mismatch {overlap}, {gap}')
    return dict(total=block.area, mapped=sum(p['geom'].area for p in d['mapped']),
                inferred=sum(p['geom'].area for p in d['lots']), protected=d['reserve'].area,
                unassigned=d['rest'].area, overlap=abs(overlap), mismatch=gap)


def shape(g):
    return mapping(normalize(g.simplify(.000001)))


def export(d):
    totals = check(d)
    corners = []
    for key in list(d['sides'])[2:]:
        for index in [0,-1]:
            corner = d['sides'][key].boundary.geoms[index]
            owners = [p['id'] for p in d['mapped']+d['lots'] if p['geom'].distance(corner)<EPS]
            if len(owners)>1:
                raise ValueError('Ambiguous corner')
            corners.append(dict(xz=corner.coords[0],owner=owners[0] if owners else 'reserved'))
    return dict(id=d['id'],areaM2=totals,corners=corners,boundary=shape(d['block']),
                protected=shape(d['reserve']),unassigned=shape(d['rest']),
                sourceIds=sorted(d['buildings']),review=d['conflicts'],
                mapped=[dict(id=p['id'],mask=shape(p['geom'])) for p in d['mapped']],
                inferred=[dict(id=p['id'],street=p['street'],front=p['front'].simplify(.000001).coords[:],
                               depth=p['depth'],polygon=shape(p['geom'])) for p in d['lots']])


def plan(blocks):
    from shapely.geometry import shape as geometry
    from derive import pieces
    def svg_path(g,fill):
        lines=[]
        for p in pieces(geometry(g)):
            for ring in [p.exterior,*p.interiors]:
                lines.append('M'+' '.join(f'{x:.3f},{z:.3f}' for x,z in ring.coords)+'Z')
        return f'<path d="{" ".join(lines)}" fill="{fill}" stroke="#faf7ef" stroke-width=".18" fill-rule="evenodd"/>'
    parts=['''<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="-84 -460 180 320" font-family="Arial,sans-serif" font-size="3.6" fill="#1b3641">
<rect x="-84" y="-460" width="180" height="320" fill="#faf7ef"/>
<text x="-75" y="-449" font-size="6" font-weight="bold">Arequipa · Manzanas del centro</text>
<text x="-75" y="-442">GEO_06   /   Estudio de lotes   ·   Límites provisionales</text>
<g text-anchor="middle" font-weight="bold">
<text x="6" y="-430">ZELA</text><text x="6" y="-307">UGARTE</text><text x="6" y="-182">MORAL</text>
<text transform="translate(-56 -307) rotate(-90)">SANTA CATALINA</text>
<text transform="translate(70 -307) rotate(90)">SAN FRANCISCO</text></g>''']
    for block in blocks:
        parts.extend([svg_path(block['unassigned'],'#e0dace'),svg_path(block['protected'],'#76aa87')])
        for p in block['mapped']:
            parts.append(svg_path(p['mask'],'#526e86'))
        for p in block['inferred']:
            parts.append(svg_path(p['polygon'],'#e09243'))
    for i,(label,color) in enumerate([('Edificio OSM','#526e86'),('Lote propuesto','#e09243'),
                                       ('Reserva / acceso','#76aa87'),('Sin asignar','#e0dace')]):
        x=-75+i*41
        parts.append(f'<rect x="{x}" y="-173" width="4" height="4" fill="{color}"/><text x="{x+6}" y="-169.6">{label}</text>')
    parts.append('''<path stroke="#1b3641" stroke-width=".5" fill="none" d="M-75 -161v2h25v-2"/>
<text x="-47" y="-158">25 m</text><text x="-75" y="-148">© OpenStreetMap contributors · ODbL 1.0 · openstreetmap.org/copyright</text></svg>''')
    return '\n'.join(parts)+'\n'


def main():
    data=json.loads(Path('qa-output/GEO_05/streets.json').read_text())
    source=json.loads(Path('qa-output/GEO_03/pilot.json').read_text())
    if data['frame']!=source['frame']:
        raise ValueError('Mixed coordinate systems')
    streets={s['id']:s for s in data['streets']}
    # The Moral chamfer faces the diagonal entrance (ENV_47).
    x,_,z=streets['moral']['rows'][0]['vertices'][0]
    blocks=[export(derive(streets,source,'moral','ugarte',(x,z,2.6))),
            export(derive(streets,source,'ugarte','zela',None))]
    OUT.mkdir(parents=True,exist_ok=True)
    result=dict(frame=data['frame'],attribution=data['attribution'],blocks=blocks)
    (OUT/'blocks.json').write_text(json.dumps(result,sort_keys=True,ensure_ascii=False)+'\n')
    (OUT/'plan.svg').write_text(plan(blocks))
    for block in blocks:
        print(block['id'],block['areaM2'],block['corners'])


if __name__=='__main__':
    main()
