"""Rebuild from the Copernicus S17 W072 GLO-30 tile with Python and NumPy."""
import json, math, struct, sys, zlib
from pathlib import Path
import numpy as np

root = Path(__file__).resolve().parents[1]
plan = json.loads((root/'tasks/evidence/REF_01/plan.json').read_text())
lat, lon = plan['originLatLon']
rotation = math.radians(plan['negativeZBearingDegrees'])
C, S = math.cos(rotation), math.sin(rotation)

# Read only the first IFD of this particular 32-bit float COG. Predictor 3
# stores horizontal byte differences in four most-significant-first planes.
def load(file):
    data=Path(file).read_bytes()
    def unpack(fmt,offset):
        return struct.unpack_from('<'+fmt,data,offset)
    start=unpack('I',4)[0]
    tags={}
    for i in range(unpack('H',start)[0]):
        key,_,count,value=unpack('HHII',start+2+12*i)
        tags[key]=value
    assert [tags[k] for k in (256,257,258,259,317,322,323)]==[3600,3600,32,8,3,1024,1024]
    x,y=unpack('6d',tags[33922])[3:5]
    print('Grid origin',x,y)
    grid=np.empty((4096,4096),dtype=np.float32)
    for i,(pos,size) in enumerate(zip(unpack('16I',tags[324]),unpack('16I',tags[325]))):
        row,col=divmod(i,4)
        block=np.frombuffer(zlib.decompress(data[pos:pos+size]),np.uint8).reshape(1024,4096)
        block=block.cumsum(axis=1,dtype=np.uint8).reshape(1024,4,1024)
        values=block.transpose(0,2,1).copy().view('>f4')[:,:,0]
        grid[row*1024:(row+1)*1024,col*1024:(col+1)*1024]=values
    return grid[:3600,:3600],x,y

dem,west,north=load(sys.argv[1])
cx,cy=round((lon-west)*3600),round((north-lat)*3600)
base=round(float(np.median(dem[cy-1:cy+2,cx-1:cx+2])))
print('Plaza',base)
peaks={}
for name,la,lo in [('Chachani',-16.19389,-71.53194),('Misti',-16.2991,-71.4056),('Pichu Pichu',-16.44114,-71.24039)]:
    x,y=round((lo-west)*3600),round((north-la)*3600)
    patch=dem[y-60:y+61,x-60:x+61]
    dy,dx=np.unravel_index(patch.argmax(),patch.shape)
    peakLat=north-(y+int(dy)-60)/3600
    peakLon=west+(x+int(dx)-60)/3600
    east=(peakLon-lon)*106840
    up=(peakLat-lat)*110660
    dist=math.hypot(east,up)
    height=round(float(patch.max()))
    peaks[name]=dict(lat=round(peakLat,6),lon=round(peakLon,6),height=height,
        x=round(east*C-up*S),z=round(-east*S-up*C),y=height-base,
        distance=round(dist),bearing=round(math.degrees(math.atan2(east,up))%360,2),
        angle=round(math.degrees(math.atan2(height-base-1.65,dist)),2))
    print(name,peaks[name])
(root/'assets/terrain/peaks.json').write_text(json.dumps(dict(base=base,peaks=peaks),indent=2)+'\n')

# Rasterize the actual ridges from the survey origin. Each column is a ray
# clockwise from local -Z. Store visible terrain only, leaving sky transparent.
W,H=8192,384
low,high=-.04,.254
slopes=low+(np.arange(H)+.5)*(high-low)/H
out=np.zeros((H,W,4),np.uint8)
dy,dx=np.gradient(dem)
light=(.38-dx*(.83*3600/106840)+dy*(.32*3600/110660))/np.sqrt(1+(dx/29.68)**2+(dy/30.74)**2)
radius=np.arange(1700,42001,26)
for first in range(0,W,128):
    az=rotation+(first+np.arange(128)+.5)*2*math.pi/W
    col=(lon-west)*3600+np.sin(az)[:,None]*radius*3600/106840
    row=(north-lat)*3600-np.cos(az)[:,None]*radius*3600/110660
    ix=col.astype(int)
    iy=row.astype(int)
    fx=col-ix
    fy=row-iy
    def sample(field):
        return ((1-fx)*field[iy,ix]+fx*field[iy,ix+1])*(1-fy)+((1-fx)*field[iy+1,ix]+fx*field[iy+1,ix+1])*fy
    heights=sample(dem)
    shade=sample(light)
    angles=(heights-base-1.65)/radius
    skyline=np.maximum.accumulate(angles,axis=1)
    idx=np.array([np.searchsorted(a,slopes) for a in skyline])
    mask=idx<len(radius)
    idx=np.minimum(idx,len(radius)-1)
    prev=np.maximum(idx-1,0)
    line=np.arange(len(az))[:,None]
    weight=np.clip((slopes-angles[line,prev])/np.maximum(.000001,angles[line,idx]-angles[line,prev]),0,1)
    sun=shade[line,prev]*(1-weight)+shade[line,idx]*weight
    distance=radius[idx]
    altitude=slopes*distance+base
    # Art-directed dry-season snow, sparse in steep gullies. No live weather.
    snow=np.clip((altitude-5310+240*(sun-.35))/220,0,1)
    rock=np.array([95,93,108])+sun[...,None]*np.array([98,81,67])
    ice=np.array([180,201,227])+sun[...,None]*np.array([90,65,37])
    surface=rock+(ice-rock)*snow[...,None]
    haze=np.clip(.12+distance/77000+.29*np.clip(1-slopes/.16,0,1),.14,.78)
    rgb=surface+(np.array([190,205,219])-surface)*haze[...,None]
    out[:,first:first+128,:3]=np.clip(rgb.transpose(1,0,2),0,255)
    out[:,first:first+128,3]=mask.T*255
    for key,p in peaks.items():
        column=int(((p['bearing']-math.degrees(rotation))%360)*W/360)
        if first<=column<first+128:
            print(key,'visible ridge',math.degrees(math.atan(skyline[column-first,-1])))
def chunk(key,body):
    return struct.pack('>I',len(body))+key+body+struct.pack('>I',zlib.crc32(key+body))
def write_png(name,data):
    h,w,_=data.shape
    raw=b''.join(b'\1'+np.diff(row,axis=0,prepend=np.zeros((1,4),np.uint8)).tobytes() for row in data[::-1])
    (root/'assets/terrain'/name).write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',w,h,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b''))
# Extend the crest color into transparent pixels to keep mip edges clean.
out[out[:,:,3]==0,:3]=0
for i in range(W):
    rows=np.flatnonzero(out[:,i,3])
    if len(rows):
        top=rows[-1]
        out[top+1:top+6,i,:3]=out[top,i,:3]
write_png('ridges.png',out)
