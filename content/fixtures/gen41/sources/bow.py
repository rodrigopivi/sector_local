"""Write bow.bvh: an original small bow, right hand to the chest.

Written for GEN_41 as a second source that shares no code with the hand-keyed
clips: another language, skeleton, rest pose, unit, facing and frame rate.
    python3 content/fixtures/gen41/sources/bow.py > content/fixtures/gen41/sources/bow.bvh
"""
import math

FPS, SECONDS = 24, 2.5
# name, parent, offset in centimetres. T-pose, facing +Z, left at +X.
BONES = [('Hips', None, (0, 98, 0)), ('Spine', 'Hips', (0, 12, 0)), ('Chest', 'Spine', (0, 16, 0)), ('Neck', 'Chest', (0, 24, 0)), ('Head', 'Neck', (0, 10, 2)),
    ('LeftArm', 'Chest', (18, 18, 0)), ('LeftForeArm', 'LeftArm', (29, 0, 0)), ('LeftHand', 'LeftForeArm', (25, 0, 0)),
    ('RightArm', 'Chest', (-18, 18, 0)), ('RightForeArm', 'RightArm', (-29, 0, 0)), ('RightHand', 'RightForeArm', (-25, 0, 0)),
    ('LeftUpLeg', 'Hips', (9, -4, 0)), ('LeftLeg', 'LeftUpLeg', (0, -44, 0)), ('LeftFoot', 'LeftLeg', (0, -42, 0)),
    ('RightUpLeg', 'Hips', (-9, -4, 0)), ('RightLeg', 'RightUpLeg', (0, -44, 0)), ('RightFoot', 'RightLeg', (0, -42, 0))]
ENDS = {'Head': (0, 18, 0), 'LeftHand': (17, 0, 0), 'RightHand': (-17, 0, 0), 'LeftFoot': (0, -8, 15), 'RightFoot': (0, -8, 15)}

def ease(t, a, b):
    u = min(1, max(0, (t - a) / (b - a)))
    return u * u * (3 - 2 * u)

def frame(t):
    down = ease(t, .15, .95) - ease(t, 1.35, 2.25)
    hand = ease(t, .0, .7) - ease(t, 1.6, 2.4)
    # Z, X, Y degrees. In this rest pose +X tips the trunk forward.
    pose = {'Hips': (0, 9 * down, 0), 'Spine': (0, 10 * down, 0), 'Chest': (0, 9 * down, 0), 'Neck': (0, 5 * down, 0), 'Head': (0, 6 * down, 0),
        'LeftArm': (-79, 0, 0), 'LeftForeArm': (0, 0, -14 - 3 * down),
        'RightArm': (79 - 20 * hand, 54 * hand, 30 * hand), 'RightForeArm': (0, 0, 16 + 108 * hand)}
    # Hips drift back over planted feet. Both legs stay straight and parallel.
    lean = 3.2 * down
    angle = math.degrees(math.asin(lean / 86))
    for side in ('Left', 'Right'):
        pose[side + 'UpLeg'] = (0, -9 * down - angle, 0)
        pose[side + 'Foot'] = (0, angle, 0)
    root = (0, 98 - 86 * (1 - math.cos(math.radians(angle))), -lean)
    # Keep the hip joints, 4 cm under the root, where the legs expect them.
    tip = math.radians(9 * down)
    root = (0, root[1] - 4 * (1 - math.cos(tip)), root[2] - 4 * -math.sin(tip))
    return root, pose

def write():
    out = ['HIERARCHY']
    def bone(name, depth):
        pad, offset = '\t' * depth, next(o for n, _, o in BONES if n == name)
        out.append(pad + ('ROOT ' if depth == 0 else 'JOINT ') + name)
        out.append(pad + '{')
        out.append(pad + '\tOFFSET %g %g %g' % (offset if depth else (0, 0, 0)))
        out.append(pad + '\tCHANNELS ' + ('6 Xposition Yposition Zposition' if depth == 0 else '3') + ' Zrotation Xrotation Yrotation')
        for child in [n for n, p, _ in BONES if p == name]:
            bone(child, depth + 1)
        if name in ENDS:
            out.extend([pad + '\tEnd Site', pad + '\t{', pad + '\t\tOFFSET %g %g %g' % ENDS[name], pad + '\t}'])
        out.append(pad + '}')
        order.append(name)
    order = []
    bone('Hips', 0)
    names = [l.split()[1] for l in out if l.strip().startswith(('ROOT', 'JOINT'))]
    count = round(FPS * SECONDS) + 1
    out.extend(['MOTION', 'Frames: %d' % count, 'Frame Time: %.7f' % (1 / FPS)])
    for i in range(count):
        root, pose = frame(i / FPS)
        out.append(' '.join('%.4f' % (v + 0) for v in list(root) + [a for n in names for a in pose.get(n, (0, 0, 0))]))
    print('\n'.join(out))

write()
