"""Overlay local summit sightlines on a copy of REF_01."""
from pathlib import Path
import json,math
root=Path(__file__).resolve().parents[1]
source=(root/'tasks/evidence/REF_01/plan.svg').read_text()
peaks=json.loads((root/'assets/terrain/peaks.json').read_text())['peaks']
layers=[]
def ray(x,z,key,end,color,label):
    peak=peaks[key]
    t=(end-z)/(peak['z']-z)
    u=x+t*(peak['x']-x)
    a,b=475+5*x,610+5*z
    c,d=475+5*u,610+5*end
    layers.append(f'<path d="M{a} {b}L{c} {d}" stroke="{color}" stroke-width="3" stroke-dasharray="9 4"/><circle cx="{a}" cy="{b}" r="7" fill="{color}"/><text x="{c}" y="{d-10}" font-size="17" text-anchor="middle" fill="{color}" stroke="#faf7ed" stroke-width="4" paint-order="stroke">{label}</text>')
    print(label,'x at cathedral',round(x+(-72-z)*(peak['x']-x)/(peak['z']-z),1))
layers.append('<path d="M475 880L141 410H960Z" fill="#ae8539" opacity=".12"/>')
ray(0,54,'Misti',-80,'#a93216','A → Misti')
ray(0,54,'Chachani',-80,'#215673','Chachani')
ray(-54,32,'Misti',-80,'#00684f','H → Misti')
ray(0,54,'Pichu Pichu',37.6,'#544383','Pichu Pichu')
layers.append('<text x="475" y="921" text-anchor="middle" font-size="17">A · 1.65 m · 028° true     /     H · 8.55 m · 048° true</text>')
source=source.replace('REF_01','REF_04').replace('</svg>',''.join(layers)+'</svg>')
(root/'tasks/evidence/REF_04/sightlines.svg').write_text(source)
