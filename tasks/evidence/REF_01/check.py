import json,math,xml.etree.ElementTree as ET
from pathlib import Path
folder=Path(__file__).parent
data=json.loads((folder/'plan.json').read_text())
ET.parse(folder/'plan.svg')
def inside(x,z,p):
    return sum((a>z)!=(b>z) and x<(v-u)*(z-a)/(b-a)+u for (u,a),(v,b) in zip(p,p[1:]))%2
assert len(data['fronts'])==4 and len(data['paths'])==14
assert len(data['cameras'])==7
for cam in data['cameras']:
    x,y,z=cam['position']
    assert (folder.parents[2]/'references'/(cam['reference']+'.jpg')).is_file()
    for group in ['lawns','buildings','basinProxy']:
        for key,p in data[group].items():
            assert p[0]==p[-1]
            assert not inside(x,z,p),(cam['id'],key)
p=data['plaza']['23811932']
print('Extent',*[round(max(a)-min(a),1) for a in zip(*p)])
for name,p in data['fronts'].items():
    print(name,round(math.dist(*p),1))
print('Plan checks passed')
