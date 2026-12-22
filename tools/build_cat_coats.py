"""Dye the white cat: one sheet per coat, same frames and anchors as cat.webp.

    python tools/build_cat_coats.py [ids...]

Reads assets/lab/yuki/cat/{cat,heads}.webp and writes cat/coats/<id>/{cat,heads,thumb}.webp. Eyes, noses, paw pads,
mouths and the flower clip keep their own colours; everything else is fur and follows a lightness ramp.
"""
from __future__ import annotations

import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from build_yuki_variants import hexlab, smooth, to_lab, to_rgb  # noqa: E402

CAT = ROOT / 'assets/lab/yuki/cat'
NAMES = json.loads((CAT / 'layout.json').read_text())['frames']
FW, FH = 350, 306
# Where the parts are in each frame, in cell pixels: head centre and radius; ellipses along the back (x, y, rx, ry);
# the tail as a few discs from tip to root. Traced from the sheet.
HEAD = {'stand': (268, 110, 48), 'walkA': (278, 124, 48), 'walkB': (268, 120, 48), 'leap': (276, 188, 44), 'sit': (222, 100, 48), 'belly': (274, 224, 46), 'curl': (232, 212, 56),
        'happy': (238, 124, 52), 'stretch': (230, 226, 48), 'crouch': (208, 222, 52), 'lie': (236, 172, 48), 'swipe': (206, 62, 44), 'groom': (232, 128, 48)}
TAIL = {'stand': [(90, 270), (72, 220), (96, 160)], 'walkA': [(56, 262), (80, 222), (128, 180)], 'walkB': [(66, 262), (84, 222), (126, 190)], 'leap': [(30, 190), (60, 172), (118, 190)],
        'sit': [(214, 262), (150, 262), (100, 240)], 'belly': [(40, 214), (66, 250), (112, 270)], 'curl': [(170, 280), (90, 270), (60, 220)], 'happy': [(80, 60), (108, 120), (106, 220)],
        'stretch': [(80, 80), (100, 40), (130, 110)], 'crouch': [(66, 190), (90, 120), (150, 130)], 'lie': [(150, 280), (76, 270), (60, 230)], 'swipe': [(80, 180), (56, 160), (118, 190)], 'groom': [(180, 272), (120, 270), (78, 262)]}
BACK = {'stand': [(150, 150, 34, 26), (206, 176, 22, 26)], 'walkA': [(170, 160, 34, 24), (226, 180, 20, 24)], 'walkB': [(160, 160, 34, 24), (216, 178, 20, 24)], 'leap': [(172, 214, 34, 20), (222, 216, 20, 18)],
        'sit': [(142, 190, 30, 34), (178, 150, 18, 24)], 'belly': [(150, 214, 26, 20), (196, 234, 18, 18)], 'curl': [(100, 170, 40, 26), (150, 158, 24, 16)], 'happy': [(150, 230, 26, 30), (190, 190, 16, 24)],
        'stretch': [(86, 160, 32, 26), (150, 220, 26, 22)], 'crouch': [(80, 210, 30, 24), (130, 200, 24, 20)], 'lie': [(120, 214, 36, 22), (176, 212, 20, 20)], 'swipe': [(130, 176, 24, 30), (160, 130, 16, 22)], 'groom': [(96, 180, 30, 30), (146, 150, 18, 22)]}


class Fur:
    def __init__(self, img, heads=False):
        a = np.asarray(img.convert('RGBA'))
        self.alpha = a[..., 3]
        self.lab = to_lab(a[..., :3])
        self.src = self.lab.copy()
        self.L = self.src[..., 0]
        C = np.hypot(self.src[..., 1], self.src[..., 2])
        h = np.degrees(np.arctan2(self.src[..., 2], self.src[..., 1])) % 360
        solid = self.alpha > 90
        pink = ((h < 52) | (h > 338)) & (C > .045) & solid
        violet = (C > .075) & (h > 268) & (h < 325) & (self.L < .66) & solid
        dark = (self.L < .42) & solid
        H, W = self.L.shape
        yy, xx = np.mgrid[:H, :W]
        self.xx, self.yy = xx.astype(float), yy.astype(float)
        face = np.zeros((H, W), bool)
        self.part = np.zeros((H, W))
        self.frames = []
        if heads:
            face[:] = True
        else:
            for i, n in enumerate(NAMES):
                cx, cy, r = HEAD[n]
                face |= np.hypot(xx - cx - i * FW, yy - cy) < r * 1.25
        # eyes and clip are compact blobs in the face; violet shading in the fur is thin and spread out
        eye = ndimage.binary_opening((violet | dark) & face, iterations=1)
        labels, n = ndimage.label(ndimage.binary_dilation(eye, iterations=2))
        keep = np.zeros_like(eye)
        for i, sl in enumerate(ndimage.find_objects(labels), 1):
            here = labels[sl] == i
            hh, ww = here.shape
            if here.sum() > 26 and max(hh, ww) < 34 and here.mean() > .38:
                keep[sl] |= here
        self.eyes = np.clip(ndimage.gaussian_filter((keep & (self.L < .8)).astype(float), .6) * 1.15, 0, 1)
        self.pink = np.clip(ndimage.gaussian_filter(ndimage.binary_opening(pink, iterations=1).astype(float), .9) * 1.2, 0, 1)
        self.h, self.C = h, C
        self.fur = (1 - np.clip(self.eyes, 0, 1)) * (1 - self.pink * .9)

    def ramp(self, stops):
        xs = [s[0] for s in stops]
        cs = np.array([hexlab(s[1]) for s in stops])
        return np.dstack([np.interp(self.L, xs, cs[:, i]) for i in range(3)])

    def paint(self, mask, colour):
        self.lab += (np.broadcast_to(colour, self.lab.shape) - self.lab) * mask[..., None]

    def rough(self, seed=3, scale=5):
        n = np.random.default_rng(seed).random(self.L.shape)
        n = ndimage.gaussian_filter(n, scale)
        return (n - n.mean()) / n.std()

    def spots(self, where, heads):
        """Union of furry-edged discs: where(name) yields (x, y, rx, ry) in cell pixels."""
        m = np.full(self.L.shape, 9.)
        if heads:
            for i in range(3):
                for x, y, rx, ry in where('bust%d' % i):
                    m = np.minimum(m, np.where((self.xx >= i * 160) & (self.xx < i * 160 + 160), np.hypot((self.xx - x - i * 160) / rx, (self.yy - y) / ry), 9))
        else:
            for i, n in enumerate(NAMES):
                for x, y, rx, ry in where(n):
                    m = np.minimum(m, np.where((self.xx >= i * FW) & (self.xx < i * FW + FW), np.hypot((self.xx - x - i * FW) / rx, (self.yy - y) / ry), 9))
        return 1 - smooth(m + self.rough() * .09, .88, 1.06)

    def irises(self, colour):
        m = np.clip(self.eyes, 0, 1) * smooth(self.C, .035, .07) * ((self.h > 262) & (self.h < 330))
        clip = self.clip_mask()
        self.paint(m * (1 - clip), self.ramp(colour))

    def clip_mask(self):
        return np.zeros(self.L.shape)

    def image(self):
        return Image.fromarray(np.dstack([to_rgb(self.lab), self.alpha]).round().astype('uint8'), 'RGBA')


def disc(n, x, y, r):
    return HEAD[n][0] + x * HEAD[n][2], HEAD[n][1] + y * HEAD[n][2], r * HEAD[n][2], r * HEAD[n][2]


# points of a siamese/ragdoll: ears, mask, tail and socks are darker
def points(n, ears=.42, tail=True):
    if n.startswith('bust'):
        return [(70 if n != 'bust2' else 60, 20, 26, 24), (138, 22, 26, 26)]
    out = [disc(n, -.62, -.72, ears), disc(n, .66, -.72, ears)]
    if n in ('belly',):
        out = [disc(n, .9, .1, .5), disc(n, .5, .95, .5)]
    if n == 'curl':
        out = [disc(n, -.35, -.75, .45), disc(n, .75, -.2, .45)]
    if n == 'leap':
        out = [disc(n, -.55, -.75, .42), disc(n, .75, -.85, .42)]
    if tail:
        out += [(x, y, 30, 30) for x, y in TAIL[n]]
    return out


def milktea(f, heads):
    f.paint(f.fur, f.ramp([(.3, '#5b3b28'), (.5, '#8c6345'), (.65, '#b98d66'), (.78, '#d8b48c'), (.88, '#eed3ae'), (.95, '#f8e6cb'), (1, '#fff6e6')]))
    m = f.spots(points, heads) * f.fur
    f.paint(m * .85, f.ramp([(.3, '#3c2317'), (.5, '#643f2a'), (.65, '#8a5c3e'), (.78, '#a87650'), (.88, '#bd8a60'), (.95, '#cb9a6f'), (1, '#dab089')]))
    f.irises([(.2, '#3a2414'), (.4, '#7a4a20'), (.6, '#b87a35'), (.8, '#e8b765'), (1, '#fff1cf')])


def black(f, heads):
    f.paint(f.fur, f.ramp([(.25, '#050509'), (.5, '#0d0d14'), (.65, '#16161f'), (.78, '#22222e'), (.88, '#2f2f3e'), (.95, '#40404f'), (1, '#5a5a6c')]))
    f.paint(f.pink * .45, f.ramp([(.3, '#2a1418'), (.6, '#7a4048'), (.8, '#a8626a'), (1, '#d79aa0')]))
    f.irises([(.15, '#4a2f05'), (.35, '#b87b0c'), (.55, '#f2b92a'), (.75, '#ffdf6e'), (1, '#fffbe0')])


def calico(f, heads):
    f.paint(f.fur * .75, f.ramp([(.3, '#5f4a44'), (.55, '#a08a82'), (.72, '#cfbfb6'), (.86, '#f0e7e0'), (1, '#ffffff')]))

    def orange(n):
        if n.startswith('bust'):
            return [(62, 34, 34, 36), (30, 120, 34, 26)] if n != 'bust2' else [(56, 40, 36, 34), (20, 90, 30, 30)]
        x, y, rx, ry = BACK[n][0]
        return [disc(n, -.55, -.62, .62), (x, y, rx, ry)] + [(tx, ty, 24, 24) for tx, ty in TAIL[n][:2]]

    def ink(n):
        if n.startswith('bust'):
            return [(134, 32, 34, 36)] if n != 'bust2' else [(128, 48, 32, 34)]
        x, y, rx, ry = BACK[n][1]
        return [disc(n, .62, -.6, .6), (x, y, rx, ry), (*TAIL[n][2], 22, 22)]
    f.paint(f.spots(orange, heads) * f.fur, f.ramp([(.3, '#6d3210'), (.5, '#a5561c'), (.65, '#cf7a2c'), (.78, '#e8994a'), (.88, '#f4b066'), (.95, '#fac07c'), (1, '#ffd6a2')]))
    f.paint(f.spots(ink, heads) * f.fur, f.ramp([(.3, '#0e0a0c'), (.5, '#1c1619'), (.65, '#2c2428'), (.78, '#3b3237'), (.88, '#4b4147'), (.95, '#5a4f55'), (1, '#746870')]))
    f.irises([(.2, '#1c3a1a'), (.4, '#3f7a34'), (.6, '#79b651'), (.8, '#c0e483'), (1, '#f7ffe0')])


def neon(f, heads):
    f.paint(f.fur, f.ramp([(.25, '#04060f'), (.5, '#0a1024'), (.65, '#111a38'), (.78, '#1a274e'), (.88, '#243566'), (.95, '#33487f'), (1, '#5069a5')]))
    t = smooth(np.mod(f.xx, 160 if heads else FW), 40, 150 if heads else 300)
    beam = hexlab('#2ce8ff') + (hexlab('#ff4fd2') - hexlab('#2ce8ff')) * t[..., None]
    # light runs along the edge of the fur and in rings round the tail
    solid = f.alpha > 120
    rim = solid & ~ndimage.binary_erosion(solid, iterations=2)
    rim = ndimage.gaussian_filter(rim.astype(float), .8)
    rings = np.zeros(f.L.shape)
    if not heads:
        for i, n in enumerate(NAMES):
            here = (f.xx >= i * FW) & (f.xx < i * FW + FW)
            x, y = f.xx - i * FW, f.yy
            pts, run, best, along = TAIL[n], 0, np.full(f.L.shape, 1e9), np.zeros(f.L.shape)
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):        # bars across the tail
                span = np.hypot(bx - ax, by - ay)
                t = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / span
                d = np.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / span + np.maximum(0, -t - 30) + np.maximum(0, t - span) * 2
                along = np.where(d < best, run + t, along)
                best = np.minimum(best, d)
                run += span
            bars = (1 - smooth(np.abs(np.mod(along + 6 * np.cos(best / 13), 30) - 15), 2, 3.8)) * (1 - smooth(best, 34, 44))
            bx, by, rx, ry = BACK[n][0]
            q = x - bx + (y - by) * .25 + ((y - by) / 9) ** 2 * .6
            flank = (1 - smooth(np.abs(np.mod(q, 22) - 11), 1.6, 3.4)) * (1 - smooth(np.hypot((x - bx - 14) / 44, (y - by) / 24), .7, 1.05))
            rings = np.maximum(rings, np.maximum(bars, flank) * here)
    line = np.clip(np.maximum(rim * .7, rings), 0, 1) * solid * (1 - np.clip(f.eyes, 0, 1))
    f.paint(np.clip(ndimage.gaussian_filter(line, 5) * 1.5, 0, .5) * solid * f.fur, beam)
    f.paint(line, beam + (hexlab('#ffffff') - beam) * .15)
    f.paint(f.pink * .7, hexlab('#ff63cf'))
    f.irises([(.15, '#05323f'), (.35, '#0ba6c4'), (.55, '#3ff0ff'), (.75, '#a8fbff'), (1, '#ffffff')])


def galaxy(f, heads):
    span, high = (160, 160) if heads else (FW, FH)
    u = np.mod(f.xx, span) / span
    v = f.yy / high
    t = np.clip(v * .75 + u * .35 + f.rough(11, 24 if not heads else 14) * .06, 0, 1)
    night = f.ramp([(.25, '#03040f'), (.6, '#0c1138'), (.8, '#1b2463'), (.93, '#2e3b8c'), (1, '#5566bd')])
    violet = f.ramp([(.25, '#0f0626'), (.6, '#2a1660'), (.8, '#4b2c98'), (.93, '#6f4bc6'), (1, '#a88cf0')])
    rose = f.ramp([(.25, '#2b0c33'), (.6, '#6d2a78'), (.8, '#ad52a8'), (.93, '#dd84c5'), (1, '#ffc6e4')])
    c = night + (violet - night) * smooth(t, .3, .6)[..., None]
    c = c + (rose - c) * smooth(t, .62, .92)[..., None]
    f.paint(f.fur, c)
    f.paint(f.fur * smooth(f.rough(5, 18), .7, 1.9) * .35, hexlab('#8fb8ff'))
    rng = np.random.default_rng(12)
    plate = np.zeros(f.L.shape)
    for _ in range(90 if heads else 620):
        x, y = int(rng.integers(2, plate.shape[1] - 3)), int(rng.integers(2, plate.shape[0] - 3))
        b = rng.random()
        plate[y, x] = 1
        if b > .55:
            plate[y - 1:y + 2, x] = np.maximum(plate[y - 1:y + 2, x], .7)
            plate[y, x - 1:x + 2] = np.maximum(plate[y, x - 1:x + 2], .7)
        if b > .86:
            plate[y - 2:y + 3, x] = np.maximum(plate[y - 2:y + 3, x], .55)
            plate[y, x - 2:x + 3] = np.maximum(plate[y, x - 2:x + 3], .55)
    f.paint(np.clip(ndimage.gaussian_filter(plate, .5) * 1.7, 0, 1) * f.fur * (f.alpha > 150), hexlab('#ffffff'))
    f.irises([(.15, '#4a2f05'), (.35, '#d39a2a'), (.55, '#ffd766'), (.75, '#fff0b0'), (1, '#ffffff')])


COATS = {'milktea': milktea, 'black': black, 'calico': calico, 'neon': neon, 'galaxy': galaxy}


def make(coat):
    out = CAT / 'coats' / coat
    out.mkdir(parents=True, exist_ok=True)
    for name, heads in (('cat', False), ('heads', True)):
        f = Fur(Image.open(CAT / (name + '.webp')), heads)
        COATS[coat](f, heads)
        img = f.image()
        img.save(out / (name + '.webp'), quality=86, method=6)
        if heads:
            img.crop((0, 0, 160, 160)).resize((96, 96), Image.LANCZOS).save(out / 'thumb.webp', quality=86)
    return coat


if __name__ == '__main__':
    # The white coat's own thumbnail for the wardrobe.
    Image.open(CAT / 'heads.webp').crop((0, 0, 160, 160)).resize((96, 96), Image.LANCZOS).save(CAT / 'thumb.webp', quality=86)
    ids = sys.argv[1:] or list(COATS)
    with ProcessPoolExecutor(min(4, len(ids))) as pool:
        for c in pool.map(make, ids):
            print('dyed', c)
