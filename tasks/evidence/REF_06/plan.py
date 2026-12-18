"""Validate the frozen extract and regenerate both reference plates."""
import json
import math
from pathlib import Path

here = Path(__file__).parent
data = json.loads((here / 'layout.json').read_text())
ways = {k: v['xz'] for k, v in data['ways'].items()}
p, m, u, z = data['mapped'].values()
prior = json.loads((here.parent / 'REF_05/layout.json').read_text())
assert p == prior['ways']['127637373']['xz'][0] == ways['127637373'][0]
route = ways['532762161'] + ways['557992128'][1:] + ways['1186024101'][1:] + ways['391465236'][1:]
assert ways['532762161'][-1] == ways['557992128'][0]
assert ways['557992128'][-1] == ways['1186024101'][0] == m
assert ways['1186024101'][-1] == ways['391465236'][0] == u
assert ways['391465236'][-1] == z and p in route
assert all(a[1] > b[1] for a,b in zip(route,route[1:]))
assert data['ways']['23994451']['tags']['oneway'] == 'yes'
assert all(a[0] > b[0] for a,b in zip(ways['23994451'], ways['23994451'][1:]))
park = ways['97799651']
statue = data['nodes']['4197552250']['xz'][0]
est = data['provisional']
assert max(x for x,y in park) < statue[0] < est['portal'][0]
assert [sum(pair)/2 for pair in zip(*ways['402179849'][:2])] == est['portal']
ink, teal, rust = '#18324a','#00766b','#b54826'
def start(w,h):
    return [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" font-family="Arial,sans-serif" fill="{ink}"><rect width="100%" height="100%" fill="#faf8f1"/>']
def label(x,y,s,size=15,color=ink):
    svg.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}">{s}</text>')
def line(points,color,width=2,fill="none"):
    coords = ' '.join(f'{x:.2f},{y:.2f}' for x,y in points)
    svg.append(f'<polyline points="{coords}" stroke="{color}" stroke-width="{width}" fill="{fill}"/>')
def save(name):
    (here / name).write_text('\n'.join(svg+['</svg>'])+'\n')

svg = start(770,1050)
label(30,36,'SAN FRANCISCO    /    Plaza to park',24)
label(30,62,'X →     −Z ↑     •     metres from the fountain     •     orange links provisional')
def project(pt):
    return 130+2*pt[0],1080+2*pt[1]
for key in ['110817424','568365755','127637373','23994451','23798530','110829876']:
    # Clip the walk north of the garden.
    line(map(project,[pt for pt in ways[key] if pt[1]>=-490]),'#b6bcb9',5)
for key,fill in [('97799651','#b8dbc1'),('402179849','#ebc2a9')]:
    # Clip the walk north of the garden.
    line(map(project,[pt for pt in ways[key] if pt[1]>=-490]),ink,1,fill)
line(map(project,route),teal,5)
line(map(project,[z,est['fenceOpening'],est['portal']]),rust)
line(map(project,[est['fenceOpening'],est['parkEntry']]),rust)
for pt,name,x,y in [(park[0],'Park',36,112),(statue,'Statue',36,165),(est['portal'],'Church portal ≈ (69, −453.65)',365,130),(est['fenceOpening'],'Gate ≈ (69, −436)',365,164),(est['parkEntry'],'Park access ≈',25,207),(data['gameGate'],'Game gate',65,805)]:
    a,b=project(pt)
    line([(a,b),(x-6 if x>a else x+95,y-5)],rust,1)
    label(x,y,name,14,rust)
for (name,pt),key in zip(data['mapped'].items(),['127637373','23994451','23798530','110829876']):
    assert pt in ways[key]
    a,b=project(pt)
    label(335,b-10,name+('   ←   one way' if pt==m else '')+f'     ({pt[0]}, {pt[1]})',17)
for a,b in zip([p,m,u],[m,u,z]):
    length=math.dist(a,b)
    label(305,project(a)[1]-length,f'{length:.1f} m',17,teal)
label(305,965,'Existing approach',16,teal)
line([(560,958),(660,958)],ink,5)
label(590,945,'50 m')
label(30,1025,'© OpenStreetMap contributors  •  ODbL 1.0  •  17 Dec 2026  •  REF_01 projection',13)
save('plan.svg')

svg = start(1140,800)
label(24,36,'PASSAGE    /    Clear sections toward the church',24)
label(24,63,'Wall to curb   /   cobbles   /   curb to wall     •     metres before furniture     •     orange curbs')
for col,(key,edges) in enumerate(est['profilesWestToEast'].items()):
    widths=[round(b-a,1) for a,b in zip(edges,edges[1:])]
    assert min(widths)>=2.1 and (key!='C' or widths==[2.7,9.4,3.8])
    x=380*col+12
    label(x,100,['A   Existing','B   Shift west curb','C   Widen span  ·  preferred'][col],19,teal)
    label(x,124,'    /    '.join(map(str,widths))+f'      ({sum(widths):.1f} m)')
    for row,(ref,eye,station) in enumerate([(13,68,-121),(16,68,-105),(18,65,-69)]):
        y=145+row*195
        label(x,y+14,f'#{ref}    X {eye}    Z {station}',13)
        svg.append(f'<svg x="{x}" y="{y+24}" width="355" height="158" overflow="hidden">')
        f=177.5/math.tan(math.radians(37.5))
        def pixel(edge,d,h=0):
            vx,vy = [(225,60),(195,55),(158,73)][row]
            return vx+f*(edge-eye)/d,vy+f*(1.65-h)/d
        for a,b,c in zip(edges,edges[1:],['#dfd2b7','#aab7bf','#dfd2b7']):
            line([pixel(a,4),pixel(b,4),pixel(b,330),pixel(a,330)],c,1,c)
        for i,edge in enumerate(edges):
            line([pixel(edge,4),pixel(edge,330)],rust if i in (1,2) else ink)
            if i in (0,3):
                line([pixel(edge,4,5),pixel(edge,330,5)],ink)
                for depth in range(5,60,5):
                    line([pixel(edge,depth,5),pixel(edge,depth)],ink,1)
        svg.append('</svg>')
label(24,762,'Eye 1.65 m    •    horizontal FOV 75°    •    shifted perspective toward −Z    •    constant test sections, approximate viewpoints')
label(24,785,'Compare gate-side margin in 13 and 16 and convergence in 18. No change to the existing plaza approach.',14)
save('profiles.svg')
print('REF_06 continuity, traffic, portal, park and sections passed')
