"""Render the planning diagram from the local map extract. No network access."""
import json
from math import dist
from pathlib import Path
from xml.etree import ElementTree as ET

root = Path(__file__).parent
data = json.loads((root / 'layout.json').read_text())
ways = {int(k): v['xz'] for k, v in data['ways'].items()}
west, lane, east = (ways[i] for i in (419739135, 127637373, 532762161))
assert west[0] == lane[-1] and east[-1] == lane[0]
assert 119 < dist(*lane) < 120
assert ways[402523841] == json.loads((root.parent / 'REF_01/plan.json').read_text())['buildings']['402523841']
barrier = data['designOnly']['proposedBarrierZ']
assert barrier < min(p[1] for p in lane) - 5
out = ['''<svg xmlns="http://www.w3.org/2000/svg" width="1240" height="940" viewBox="0 0 1240 940">
<title>Pasaje de la Catedral • proposed walking loop</title>
<desc>Both northbound barriers move beyond the passage. The Cathedral rear connection is conceptual.</desc>
<style>text{font-family:Arial,sans-serif;fill:#183534;font-size:19px}.small{font-size:16px}.label{font-size:21px;font-weight:bold}.cap{font-size:15px;font-weight:bold;letter-spacing:2px}</style>
<rect width="1240" height="940" fill="#f9f7f0"/>
<text x="48" y="44" class="cap">AREQUIPA   /   REF_05                       ROUTE STUDY     •     PROPOSED</text>
<text x="46" y="99" style="font-size:45px;font-family:Georgia,serif">Pasaje de la Catedral</text>
<text x="1190" y="61" text-anchor="end">Plaza coordinates   ·   −Z up</text>
<text x="1190" y="91" text-anchor="end" class="small">True north is 20° left of up</text>
<clipPath id="crop"><rect x="40" y="135" width="1160" height="640" rx="14"/></clipPath>
<g clip-path="url(#crop)"><rect x="40" y="135" width="1160" height="640" fill="#ede9de"/>
<g transform="translate(590 1100) scale(7)">''']
def line(coords, colour, weight, fill='none', extra=''):
    pts = ' '.join(f'{x},{z}' for x,z in coords)
    out.append(f'<polyline points="{pts}" stroke="{colour}" stroke-width="{weight}" fill="{fill}" stroke-linejoin="round" {extra}/>')
for key in [409187490,409187491,532796439,532796440,532796441,23811946,402523841]:
    line(ways[key],'#b9a88e',.25,'#d2c2a6' if key==402523841 else '#e1d7c5')
route = west[-2::-1] + list(reversed(east[1:]))
for color,width in [('#c0ded3',3.8),('#087662',.85)]:
    line(route,color,width)
for point in lane+west[1:2]+east[1:2]:
    out.append(f'<circle cx="{point[0]}" cy="{point[1]}" r="1.15" fill="#087662" stroke="white" stroke-width=".38"/>')
for z,left,right in [(-78,-57,-40),(-76,52,66)]:
    line([(left,z),(right,z)],'#bd5a37',.85,extra='stroke-dasharray="1.1 .7"')
for x in [-55.6,63.6]:
    line([(x-4,barrier),(x+4,barrier)],'#bd502b',1.25)
    line([(x,-120.7),(x,barrier)],'#087662',.55)
for x,z,v in [(-65,-74,-55.8),(74,-72,-56.2)]:
    line([(x,z),(x,v)],'#5e6664',.9)
line([(-9,-116),(15,-116)],'#92642a',.8,extra='stroke-dasharray="1.2 .7"')
out.append('''</g>
<text x="611" y="213" text-anchor="middle" class="label">Pasaje de la Catedral   ·   ≈119 m</text>
<text x="611" y="320" text-anchor="middle" class="small">Rear entrance alignment to verify</text>
<text x="611" y="348" text-anchor="middle">Cathedral block   ·   model the depth behind the nave</text>
<text x="615" y="500" text-anchor="middle" style="font-family:Georgia,serif;font-size:33px">Basílica Catedral</text>
<text x="615" y="652" text-anchor="middle" class="label">Forecourt</text>
<text x="615" y="748" text-anchor="middle" class="cap">TO PLAZA DE ARMAS   ↓</text>
<text transform="translate(163 422) rotate(-90)" text-anchor="middle" class="label">Santa Catalina</text>
<text transform="translate(1075 422) rotate(90)" text-anchor="middle" class="label">San Francisco</text>
<path d="M265 728v10h140v-10" fill="none" stroke="#183534" stroke-width="3"/>
<text x="335" y="719" text-anchor="middle" class="small">20 m</text></g>
<path stroke="#087662" stroke-width="6" d="M50 816h45"/><text x="108" y="823">Mapped route</text>
<path stroke="#bd5a37" stroke-dasharray="7 5" stroke-width="6" d="M294 816h45"/><text x="352" y="823">Current closures</text>
<path stroke="#bd502b" stroke-width="8" d="M570 816h45"/><text x="628" y="823">Proposed closures</text>
<path stroke="#5e6664" stroke-width="6" d="M873 816h45"/><text x="931" y="823">Keep side rails</text>
<text x="48" y="873" class="small">Concept only   ·   Lane width, rear door zone and relocated rail spans are schematic. Other buildings omitted for clarity.</text>
<text x="48" y="905" class="small">© OpenStreetMap contributors   ·   ODbL 1.0   ·   openstreetmap.org/copyright   ·   REF_01 frame</text></svg>''')
svg = '\n'.join(out)+'\n'
ET.fromstring(svg)
(root/'plan.svg').write_text(svg)
