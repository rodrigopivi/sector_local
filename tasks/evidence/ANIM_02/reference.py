"""Read local CMU AMC samples. Print rounded cues over one right-leg cycle."""
from pathlib import Path
import hashlib

for name,start,end,checksum in [
    ('walk',64,200,'1503c481f4726e640c77888f0c841dd3be0694684bcd32296cf53685c6fc1492'),
    ('jog',8,96,'07df256876f0941ea464083162503790a05ffa021fd6d6d5b2c22ac98127762a')
]:
    path=Path('qa-output/ANIM_02')/(name+'.amc')
    assert hashlib.sha256(path.read_bytes()).hexdigest()==checksum
    channels={}
    for line in path.read_text().splitlines():
        words=line.split()
        if words and words[0] in ('rhumerus','rradius','rtibia'):
            channels.setdefault(words[0],[]).append(float(words[1]))
    for key,values in channels.items():
        samples=values[start:end:(end-start)//8]
        print(name,key,[round(v) for v in samples])
