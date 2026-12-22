"""Validate the exported mask overlay and synthetic edge cases."""
import json
from shapely import LineString, box, union_all
from shapely.geometry import shape
from build import OUT
from derive import exclusions, outlines, EPS, infer

source=json.loads(open('qa-output/GEO_03/pilot.json').read())
streets={s['id']:s for s in json.loads(open('qa-output/GEO_05/streets.json').read())['streets']}
for record in json.loads((OUT/'blocks.json').read_text())['blocks']:
    south,north=record['id'].split('-')
    block,sides=outlines(streets,south,north)
    protected=shape(record['protected'])
    assert block.symmetric_difference(shape(record['boundary'])).area < EPS
    groups=[protected,shape(record['unassigned'])]
    groups.extend(shape(p['mask']) for p in record['mapped'])
    for lot in record['inferred']:
        g=shape(lot['polygon'])
        front=LineString(lot['front'])
        assert front.length>=6 and front.within(sides[lot['street']].buffer(.00001))
        assert front.within(g.boundary.buffer(.00001))
        groups.append(g)
    assert all(g.is_valid for g in groups)
    assert block.symmetric_difference(union_all(groups)).area < EPS
    for i,g in enumerate(groups):
        assert all(g.intersection(h).area < EPS for h in groups[:i])
    for road in source['streets']:
        if road['tags']['highway']=='service':
            lane=LineString(road['line']).buffer(2.5).intersection(block)
            assert lane.difference(protected).area < EPS

# A protected landmark, a courtyard and an unbroken diagonal corner.
test=box(0,0,40,40)
fixture=dict(streets=[],areas=[
    dict(id='house',role='building',protected=False,outer=list(box(5,5,19,19).exterior.coords),
         inner=[list(box(9,9,12,12).exterior.coords)]),
    dict(id='church',role='building',protected=True,outer=list(box(20,0,40,10).exterior.coords),inner=[])])
protected,buildings=exclusions(fixture,test,(0,40,2.6))
assert protected.covers(box(9,9,12,12)) and protected.covers(box(20,0,40,10))
assert protected.covers(box(0,39,1,40)) and set(buildings)=={'house'}
# A vacant corner belongs to the first eligible frontage only.
roads={'west':LineString([(0,0),(0,40)]),'east':LineString([(40,0),(40,40)]),
       'north':LineString([(0,0),(40,0)]),'south':LineString([(0,40),(40,40)])}
lots=infer(roads,test,box(15,15,25,25),'synthetic')
assert len(lots)>4
assert sum(lot['geom'].area for lot in lots)-union_all([p['geom'] for p in lots]).area < EPS
print('Serialized coverage, access, reserves, holes and corner priority passed')
