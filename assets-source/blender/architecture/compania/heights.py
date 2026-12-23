"""Heights of the front of La Compañía, shared by church.py and relief.py.

They were first read off portal.jpg as if everything lay on the wall. Parts that stand
out look higher from the street. Left as read, right corrected with front.jpg.
"""
heights = [(0, 0), (1.5, 1.5), (5.36, 5.02), (7.1, 6.47), (7.55, 7.0), (10.72, 10.4), (12.33, 11.9), (14.6, 14.9), (15.1, 15.65)]


def lift(y):
    for (a, b), (c, d) in zip(heights, heights[1:]):
        if y <= c:
            return b+(y-a)*(d-b)/(c-a)
    return y+.55
