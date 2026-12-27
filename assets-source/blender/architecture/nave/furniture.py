"""Purpose-made furnishings in the aisle frame. All dimensions are visual estimates."""
from math import pi, sin, cos
from geometry import (Shape, grid, cylinder, put, rod, ring, box, sphere, bead, cuboid,
                      cream, ivory, trim, walnut, sides, gold, shadow, ochre, section, arch)


def panel(profile, depth, name='Routed pew end'):
    n = len(profile)
    points = [(x,y,t*depth/2) for t in sides for x,y in profile]
    faces = [tuple(reversed(range(n))),tuple(range(n,2*n))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    return Shape(name,points,faces)


def turned(profile,n=16,folds=0):
    def point(u,v):
        h,r=profile[round(v*(len(profile)-1))]
        a=2*pi*u
        r*=1+folds*sin(8*a+4*v)
        return r*sin(a),h,r*cos(a)
    return grid('Profile',n,len(profile)-1,point,True)


def statue(x,y,z,facing,h,pose=0):
    # Contrapposto, folded mantle, bent sleeves and clasped hands.
    def place(g,c=ivory):
        put(g.scale(h,h,h).rotateY((pi if facing<0 else 0)+pose*.31),x,y,z,c)
    def mantle(u,v):
        a=2*pi*u
        k,r=[(0,.126),(.04,.135),(.29,.1),(.52,.091),(.58,.072),
             (.73,.112),(.795,.117),(.83,.05)][round(7*v)]
        r*=1+.16*sin(8*a+4*v+sin(3*a))+.065*sin(11*a-4*v)
        return r*sin(a)+.029*sin(6*v),k,r*.73*cos(a)
    place(grid('Mantle',24,7,mantle,True))
    place(turned([(.79,.042),(.856,.041),(.88,.05)],8))
    def head(u,v):
        a=2*pi*u
        y,r,depth=[(.842,.021,.05),(.867,.041,.04),(.89,.052,.033),
                   (.912,.053,.031),(.928,.054,.028),(.962,.047,.021),
                   (.975,.023,.019)][round(v*6)]
        return -.02+r*sin(a), y-.017*cos(a), depth+r*cos(a)
    place(grid('Bowed head',12,6,head,True))
    place(sphere(1,10,6).scale(.065,.06,.064).translate(-.021,.94,.004),cream)
    place(cylinder(.005,.011,.034,5).rotateX(-.41).translate(-.02,.889,.086))
    for side in sides:
        for j in range(3):
            place(sphere(1,6,4).scale(.015,.072+.014*j,.018).rotateX(.18)
                  .translate(-.02+side*(.052+.009*sin(j)),.89,.035-.025*j),cream)
        for height,angle in [(.896,-.08),(.911,.19)]:
            place(sphere(1,5,3).scale(.017,.005,.007).rotateZ(side*angle)
                  .translate(-.02+side*.022,height,.078),cream)
    place(sphere(1,6,3).scale(.017,.004,.005).translate(-.02,.856,.086),cream)
    for t in sides:
        sleeve=turned([(-.116,.049),(-.102,.054),(.036,.044),(.083,.041),(.122,.012)],12,.11)
        place(sleeve.rotateZ(t*.19).translate(.118*t-.023,.693,.018),cream)
        place(sleeve.scale(.86,.823,.86).rotateX(.75).rotateZ(t*.83)
              .translate(.082*t-.02,.676,.098))
        place(sphere(1,6,4).scale(.019,.049,.023).rotateZ(t*.32).translate(.018*t-.02,.742,.159))
    def stole(u,v):
        a=(u-.5)*2.89
        r=.114+.021*sin(15*u+v*6)+.012*cos(27*u-v*7)
        return r*sin(a)-.013, .201+.422*v+.153*u-.032*sin(pi*u),r*cos(a)
    place(grid('Drapery',20,7,stole),cream)


def swag(x,y,z,w,drop,c=gold):
    for k in range(2):
        put(grid('Festoon',20,5,lambda u,v:
                 (.032*cos(2*pi*v),-(drop+.13*k)*sin(pi*u)+.032*sin(2*pi*v),
                  (u-.5)*w),False,True),x,y,z,c,.75)
    for i in range(1,12):
        a=i/12
        put(sphere(1,5,3).scale(.045,.128,.054).rotateX(.83*cos(pi*a)),
            x,y-drop*sin(pi*a)-.062,z+w*(a-.5),c,.5)


def chandelier():
    section('Great lamp')
    bronze=0x80552a
    for y,r,h,top in [(11.7,.025,3.4,.026),(10.83,.17,.84,.084),(10.24,.36,.39,.16),
                      (8.57,.78,.64,.75),(8.01,.57,.51,1.17),(7.55,.41,.47,.58),
                      (7.16,.116,.39,.35),(6.81,.034,.35,.15)]:
        rod(0,y,0,r,h,bronze,top)
    for y,r in [(10.6,.24),(10,.34),(8.93,1.17),(8.76,1.19),(8.22,1.24),(7.82,.71),(7.4,.51),(7.26,.41)]:
        put(ring(r,.044,6,32).rotateX(pi/2),0,y,0,gold,.7)
    for j in range(16):
        a=j*pi/8
        def polar(shape,y,r,c):
            put(shape.translate(r,0,0).rotateY(a),0,y,0,c,.42)
        polar(cylinder(.019,.032,1.46,6).rotateZ(.631),9.435,.72,ochre)
        polar(cylinder(.044,.066,.73,6),8.56,1.19,gold)
        polar(ring(.171,.027,5,12).rotateY(pi/2),8.53,1.197,gold)
        polar(cylinder(.021,.051,.39,5),8.01,1.207,ochre)
        polar(cylinder(.043,.006,.21,5),7.74,1.207,gold)
        polar(cylinder(.026,.033,.22,6),8.99,1.169,0xfffbd1)
        polar(cylinder(.012,.041,.46,5).rotateZ(-.33),10.69,.209,gold)


def pulpit():
    section('Pulpit')
    x,z=20,3.31
    for y,r,h,t in [(2.18,.164,1.13,.62),(2.83,.81,.19,.81),(3.49,.748,1.17,.748),
                    (4.1,.84,.14,.84),(6.41,1.04,.19,1.04),(6.61,1.07,.23,.91),
                    (6.84,.83,.24,.57),(7.36,.48,.85,.24),(8.04,.26,.63,.018)]:
        put(cylinder(t,r,h,8).rotateY(pi/8),x,y,z,walnut)
        rod(x,y-h/2,z,r+.017,.047,trim)
    box(x,5.24,z+.59,.74,2.39,.14,walnut)
    for t in sides:
        rod(x+t*.326,5.28,z+.523,.056,2.37,trim)
    rod(x,1.025,z,.108,1.216,trim)
    for j in range(8):
        a=j*pi/4
        for y,r,h in [(3.49,.687,.91),(6.54,.96,.19)]:
            put(cuboid(.504,h,.048).translate(0,0,r).rotateY(a),x,y,z,trim)
        for y,r,sz in [(3.53,.735,.21),(6.43,1,.25)]:
            put(ring(sz,.03,5,12,pi).translate(0,0,r).rotateY(a),x,y,z,walnut)
        for r,y,h in [(.735,3.47,1.17),(.81,6.99,.88),(.419,7.536,.65)]:
            put(cylinder(.012,.078,h,6).translate(0,0,r).rotateY(a+pi/8),x,y,z,trim)
        put(ring(.57,.066,6,18,pi).scale(1,.71,1).translate(0,0,.17).rotateY(a),
            x,6.86,z,trim)
    rod(x,8.43,z,.031,.5,ochre)
    box(x,8.51,z,.053,.045,.29,ochre)


def retable():
    section('Ciborium')
    marble=0xc6ab87
    for y,w,h,c in [(2,4.24,1.91,marble),(3.02,4.63,.17,ivory),(3.19,4.79,.136,cream),
                    (3.34,4.51,.14,marble),(3.48,3.02,.16,gold)]:
        box(41,y,0,3.66,h,w,c)
    # Open arch under the pitched roof and recessed gilded shrine.
    box(41.74,5.63,0,.16,4.6,3.49,0xd19743)
    for t in sides:
        # One stepped profile keeps the wider cap and shaft on a single face.
        shoulder = [(-.395,3.34),(.395,3.34),(.395,6.565),(.445,6.565),
                    (.445,8.195),(-.445,8.195),(-.445,6.565),(-.395,6.565)]
        put(panel(shoulder,2.45,'Arch shoulder').rotateY(pi/2),40.88,0,t*1.85,marble)
        for d in (1.54,2.038):
            put(turned([(3.38,.28),(3.68,.28),(3.79,.214),(3.84,.24),(3.9,.16),
                        (6.2,.149),(6.31,.198),(6.46,.268),(6.54,.279)],24,.06),
                39.42,0,t*d,cream,.22)
            for y in (3.4,3.72,6.49,6.6):
                box(39.42,y,t*d,.62,.092,.576,ivory)
        rod(40.61,5.15,t*.95,.099,3.28,gold)
        for y in (3.63,3.79,6.56,6.72):
            rod(40.61,y,t*.95,.166,.115,gold)
        # Tall branched bronze candle stands.
        z=t*3.02
        put(turned([(1.07,.32),(1.23,.13),(1.36,.057),(3.61,.049),(3.72,.17),
                    (3.83,.07),(4.49,.046),(4.63,.093)],10),37.14,0,z,ochre)
        for i in range(8):
            a=i*pi/4
            put(ring(.23,.031,5,16,pi).rotateZ(pi).translate(.23,0,0).rotateY(a),
                37.14,4.21, z,ochre)
            u,w=37.14+.46*cos(a),z-.46*sin(a)
            rod(u,4.36,w,.026,.36,ochre)
            rod(u,4.55,w,.042,.083,gold,.088)
            rod(u,4.76,w,.032,.34,ivory)
            bead(u,4.98,w,.029,0xfffbd1,2.6)
        rod(39,2.04,t*2.79,.44,1.97,cream)
        angel(39,3.02,t*2.79,1.34,-pi/2)
    put(grid('Arch head',32,2,lambda u,v:
             (0,(1-v)*1.42*sin(pi*u)+1.63*v,1.42*cos(pi*u))),
        39.58,6.55,0,marble)
    for r in (1.42,1.54,1.63):
        arch(39.465,6.55,0,r,.062,cream)
    for r in (.86,.99,1.09):
        arch(40.61,6.59,0,r,.054,gold)
    for y,w,h in [(8.17,4.43,.16),(8.29,4.61,.084),(8.39,4.77,.109),
                  (9.02,3.81,.069),(9.45,3.07,.066),(9.87,2.38,.086)]:
        box(41,y,0,w*.72,h,w,cream)
    put(cylinder(1.14,3.24,1.77,4).rotateY(pi/4).scale(.72,1,1),41,9.29,0,marble)
    for j in range(3):
        for i in range(j-3,4-j):
            rose_front=ring(.123,.029,5,12).rotateY(pi/2).rotateZ(-.54)
            put(rose_front,39.487+.252*j,8.717+.43*j,.517*i,cream)
    for x,y,d,c in [(41,10.92,1.88,ochre),(40.33,5.248,2.81,0x5c3920)]:
        box(x,y,0,.103,d,.105,c)
        box(x,y+.23*d,0,.113,.099,.641*d,c)
    # Carved corpus on the inner cross.
    put(turned([(4.35,.04),(4.98,.127),(5.31,.112),(5.63,.197),(5.73,.147),
                (5.78,.069)],12),40.219,0,0,ivory)
    put(sphere(.126,10,7).scale(1,1.23,1),40.146,5.86,.029,cream)
    for t in sides:
        put(cylinder(.035,.072,.755,8).rotateX(1.24*t),40.195,5.76,t*.468,ivory)
        put(cylinder(.087,.042,.782,8).rotateX(.078*t),40.159,4.651,t*.057,cream)
    put(turned([(4.88,.161),(5.078,.143),(5.17,.117)],24,.15),40.183,0,0,cream)
    for i in range(21):
        a=pi*i/20
        put(cylinder(.005,.026,.39+.15*(i%2),4).translate(0,.61,0).rotateX(a-pi/2),
            40.68,5.85,0,gold)


def angel(x,y,z,h,angle):
    bronze=0xa67b45
    put(turned([(0,.28),(.16,.25),(.37,.108),(.62,.148),(.71,.055)],24,.16).scale(h,h,h),
        x,y,z,bronze)
    put(sphere(.102*h,10,6).scale(1,1.29,1),x,y+.803*h,z,bronze)
    for t in sides:
        put(cylinder(.038,.064,.279,8).rotateZ(.47*t).translate(-.077,.523,t*.118)
            .scale(h,h,h).rotateY(angle),x,y,z,bronze)
        for i in range(6):
            g=sphere(1,6,4).scale(.042,.319-.023*i,.063).rotateX(t*(.51+.096*i))
            put(g.translate(.072,.73-.047*i,t*(.249+.012*i)).scale(h,h,h).rotateY(angle),
                x,y,z,bronze,.74)
