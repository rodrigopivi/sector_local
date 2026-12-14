"""Generate the two original tileable game materials. Python 3 + NumPy 2."""
from pathlib import Path
import struct, zlib
import numpy as np

root = Path(__file__).resolve().parents[1] / 'assets/textures'
size = 1024
rng = np.random.default_rng(419)
y, x = np.mgrid[:size, :size] / size

def field(n):
    grid = rng.normal(size=(n,n))
    i, j = (x*n).astype(int), (y*n).astype(int)
    u, v = x*n-i, y*n-j
    u, v = u*u*(3-2*u), v*v*(3-2*v)
    a = grid[j,i]*(1-u)+grid[j,(i+1)%n]*u
    b = grid[(j+1)%n,i]*(1-u)+grid[(j+1)%n,(i+1)%n]*u
    return a*(1-v)+b*v

def png(path, pixels):
    def chunk(key,data):
        return struct.pack('>I',len(data))+key+data+struct.pack('>I',zlib.crc32(key+data))
    rows = np.clip(np.rint(pixels),0,255).astype('uint8')
    assert rows.shape == (size,size,3)
    raw = b''.join(b'\0'+r.tobytes() for r in rows)
    header = struct.pack('>2I5B',size,size,8,2,0,0,0)
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',header)+
                     chunk(b'IDAT',zlib.compress(raw))+chunk(b'IEND',b''))

def material(name, color, height_mm, span_mm, ao, rough, metal):
    folder = root/name
    folder.mkdir(exist_ok=True)
    # Central differences wrap on both axes. Image rows run opposite texture V.
    dx,dy = [(np.roll(height_mm,-1,a)-np.roll(height_mm,1,a))*size/(2*span_mm)
             for a in (1,0)]
    normal = np.stack((-dx,dy,np.ones_like(dx)),axis=-1)
    normal /= np.linalg.norm(normal,axis=-1,keepdims=True)
    png(folder/'diff.png',color)
    png(folder/'nor_gl.png',127.5*(normal+1))
    png(folder/'arm.png',255*np.stack((ao,rough,metal),axis=-1))

def saturate(a):
    return np.clip(a,0,1)

# Pale porous tuff. Leave masonry joints to the individual mesh courses.
grain = field(512)
fleck = field(190)
cloud = field(6)+.6*field(20)+.35*field(52)
pores = saturate((fleck+.48*grain+.4*field(72)-1.36)*1.3)
stone = (cloud*6+grain*6+fleck*3-pores*32)[...,None]+[225,216,200]
material('sillar',stone,.24*cloud+.12*grain+.15*fleck-1.18*pores,
         1000,1-.38*pores,.8+.05*fleck+.09*pores,np.zeros_like(x))

# Oxidized bronze with a less metallic, rougher layer over exposed metal.
weather = field(5)+.64*field(17)+.37*field(48)+.21*field(155)+.12*grain
oxide = saturate((weather+.17)*1.7)
color = [139,93,55]+oxide[...,None]*[-82,-1,24]+(grain*4+weather*7)[...,None]
material('bronze',color,.05*weather+.019*grain+.075*oxide,500,
         .97-.09*oxide,.36+.4*oxide+.05*grain,.96-.89*oxide)
