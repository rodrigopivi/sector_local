"""Original DCC_08 study. Metres relative to the top of the ENV_42 landing."""
import bpy
import math
from pathlib import Path

out = Path('qa-output/DCC_08').resolve()
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
pi, cos, sin = math.pi, math.cos, math.sin
spring = 2.88


def relief(slot, loop, back, front):
    # Closed prismatic pieces, CCW from the plaza. glTF maps -Y to +Z.
    if sum(x*v-y*u for (x,y),(u,v) in zip(loop, loop[1:]+loop[:1])) <= 0 or back >= front:
        raise ValueError(slot)
    points, faces = parts.setdefault(slot, ([], []))
    a, n = len(points), len(loop)
    b = a+n
    for z in (back, front):
        points.extend((x,-z,y) for x,y in loop)
    faces.extend([list(reversed(range(a,b))), list(range(b,b+n))])
    for i in range(n):
        j = (i+1)%n
        faces.append([a+i,a+j,b+j,b+i])


def box(slot,x,y,w,h,z,t):
    relief(slot,[(x+dx*w/2,y+dy*h/2) for dx,dy in
                 [(-1,-1),(1,-1),(1,1),(-1,1)]],z,t)


def arc(x,y,r,a,b,n):
    return [(x+r*cos(a+(b-a)*i/n),y+r*sin(a+(b-a)*i/n)) for i in range(n+1)]


def band(slot,x,y,r,w,z,t,a=0,b=pi,n=32):
    relief(slot,arc(x,y,r+w,a,b,n)+arc(x,y,r,b,a,n),z,t)


def boss(slot,x,y,r,z,t,n=8):
    relief(slot,arc(x,y,r,0,2*pi,n)[:-1],z,t)


def flower(slot,x,y,r,z):
    for i in range(8):
        a=i*pi/4
        relief(slot,[(x+r*(u*cos(a)-v*sin(a)),y+r*(u*sin(a)+v*cos(a)))
                     for u,v in [(.18,0),(.58,-.19),(1,0),(.58,.19)]],z-.003,z+.014)
    boss(slot,x,y,r*.23,z,z+.023)


def build(near):
    # One solid reveal continues behind the stepped archivolt.
    n=56 if near else 28
    rings=[('brick',1.62,.38,-.31,.244),('lip',1.62,.052,.24,.372),
           ('umber',1.672,.036,.24,.302),('sand',1.708,.204,.24,.333),
           ('ochre',1.912,.032,.24,.39),('lip',1.944,.056,.24,.421)]
    for slot,r,w,z,t in rings:
        band(slot,0,spring,r,w,z,t,n=n)
        for side in [-1,1]:
            box(slot,side*(r+w/2),spring/2,w,spring,z,t)
    for i in range(21):
        a,b=pi*i/21+.003,pi*(i+1)/21-.003
        band('ochre' if i%2 else 'rose',0,spring,1.715,.19,.332,.353,a,b,4)
        mid=(a+b)/2
        if near and i!=10:
            flower('lip',1.81*cos(mid),spring+1.81*sin(mid),.083,.353)
    # A tapered keystone and a projecting cap.
    relief('sand',[(-.088,4.51),(.088,4.51),(.145,4.94),(-.145,4.94)],.352,.46)
    box('lip',0,4.965,.34,.065,.19,.49)
    flower('lip',0,4.745,.111,.46)
    for side in [-1,1]:
        for y,w,h,t in [(.145,.45,.29,.465),(.324,.47,.068,.49),(.38,.421,.045,.45),
                         (2.725,.42,.06,.46),(2.8,.465,.09,.48),(2.89,.49,.085,.51)]:
            box('sand' if h>.08 else 'lip',side*1.82,y,w,h,.185,t)
        for j in range(8):
            y=.55+j*.282
            box('rose' if j%2 else 'ochre',side*1.81,y,.186,.274,.332,.354)
            if near:
                flower('lip',side*1.81,y,.085,.354)
    # The continuous backing closes the arch even in the joints.
    relief('dark',[(-1.626,0),(1.626,0)]+arc(0,spring,1.626,0,pi,n),-.39,-.244)
    for side in [-1,1]:
        box('wood',side*.816,1.438,1.595,2.876,-.245,-.223)
        for i in range(2):
            x=side*(.416+i*.791)
            for j in range(4):
                y=.372+j*.708
                box('shadow',x,y,.714,.61,-.224,-.205)
                box('honey',x,y,.662,.559,-.206,-.185)
                box('shadow',x,y,.595,.487,-.186,-.171)
                relief('wood',[(x+dx,y+dy) for dx,dy in
                    [(-.202,-.213),(.202,-.213),(.258,-.157),(.258,.157),(.202,.213),
                     (-.202,.213),(-.258,.157),(-.258,-.157)]],-.172,-.151)
                if near and j in [1,2] and i==1:
                    flower('honey',x,y,.125,-.151)
                elif near:
                    relief('honey',[(x-.128,y),(x,y-.093),(x+.128,y),(x,y+.093)],-.152,-.14)
                    relief('wood',[(x-.082,y),(x,y-.057),(x+.082,y),(x,y+.057)],-.141,-.132)
        for j in range(5):
            y=.022+j*.708
            box('iron',side*.817,y,1.555,.038,-.224,-.158)
            if near:
                for k in range(8):
                    boss('gold',side*(.108+k*.202),y,.016,-.159,-.142)
        x=side*.299
        boss('iron',x,1.536,.073,-.151,-.106,12)
        for a in [0,pi]:
            band('gold',x,1.455,.079,.024,-.111,-.075,a,a+pi,14)
    box('iron',0,1.437,.035,2.874,-.245,-.14)
    for i in range(15):
        band('wood' if i%2 else 'honey',0,spring,.19,1.424,-.245,-.216,
             pi*i/15+.005,pi*(i+1)/15-.005,5)
    for r,w in [(.17,.051),(.69,.037),(1.46,.058)]:
        band('shadow',0,spring,r,w,-.218,-.179,n=n)
    if near:
        for i in range(15):
            a=pi*(i+.5)/15
            boss('gold',1.482*cos(a),spring+1.482*sin(a),.017,-.18,-.159)
    for side in [-1,1]:
        box('honey',side*.813,2.893,1.59,.054,-.229,-.171)


for level in ['near','middle']:
    parts={}
    build(level=='near')
    for slot,(vertices,faces) in parts.items():
        mesh=bpy.data.meshes.new(slot)
        mesh.from_pydata(vertices,[],faces)
        mesh.update()
        obj=bpy.data.objects.new(level+'_'+slot,mesh)
        bpy.context.collection.objects.link(obj)
for name,coords in [('threshold',(0,0,0)),('hinge',(-1.62,.24,1.44)),('latch',(.299,.075,1.455))]:
    obj=bpy.data.objects.new(name,None)
    obj.location=coords
    bpy.context.collection.objects.link(obj)
result=bpy.ops.export_scene.gltf(filepath=str(out/'portal.glb'),export_format='GLB',
    export_yup=True,export_normals=True,export_texcoords=False,export_materials='NONE',
    export_animations=False,export_cameras=False,export_lights=False)
if 'FINISHED' not in result:
    raise RuntimeError(result)
