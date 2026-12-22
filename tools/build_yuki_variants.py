"""Build the milestone outfits of Yuki's 50-level journey by re-dyeing the wardrobe masters.

    python tools/build_yuki_variants.py [ids...] [--preview DIR]

Each look starts from an existing master in art/wardrobe/png (git-ignored, like build_wardrobe.py)
and is painted at full resolution: fabric is picked by OKLCH colour inside hand-placed regions,
mapped through a colour ramp so folds and line art survive, and embroidery is added on top. The
result then goes through the same build() as every other look, so frames and anchors match its base.
Hair, skin, ears and tail are never inside a region or colour range. Metadata is written to
assets/lab/yuki/variants.json; outfits.json is left alone.
"""
from __future__ import annotations

import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from scipy import ndimage
from skimage.segmentation import watershed

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
import build_wardrobe  # noqa: E402

PNG = ROOT / 'art/wardrobe/png'
W, H = 1024, 1536
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
M1I, M2I = np.linalg.inv(M1), np.linalg.inv(M2)


def to_lab(rgb):
    c = np.asarray(rgb, float) / 255
    c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    return np.cbrt(c @ M1.T) @ M2.T


def to_rgb(lab):
    c = np.clip(((lab @ M2I.T) ** 3) @ M1I.T, 0, 1)
    return np.clip(np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055) * 255, 0, 255)


def hexlab(value):
    return to_lab([int(value[i:i + 2], 16) for i in (1, 3, 5)])


def smooth(x, lo, hi):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


# The bob looks share one head, pixel for pixel: this follows the ends of the hair over the shoulders.
BOB = [(270, 0), (710, 0), (710, 235), (668, 278), (642, 297), (636, 317), (610, 315), (592, 302), (586, 317), (579, 333), (562, 317), (550, 297),
       (553, 276), (540, 262), (505, 262), (498, 286), (489, 305), (489, 326), (479, 340), (455, 327), (440, 315), (425, 307), (410, 315),
       (385, 320), (365, 308), (340, 300), (270, 310)]


class Look:
    dx = 0      # the looks traced from a shifted plate add their offset here

    def __init__(self, base):
        self.img = Image.open(next(PNG.glob(base + '.png'))).convert('RGBA')
        a = np.asarray(self.img)
        self.alpha = a[..., 3]
        self.src = to_lab(a[..., :3])
        self.lab = self.src.copy()
        self.L = self.src[..., 0]
        self.C = np.hypot(self.src[..., 1], self.src[..., 2])
        self.h = np.degrees(np.arctan2(self.src[..., 2], self.src[..., 1])) % 360
        self.yy, self.xx = np.mgrid[:H, :W].astype(float)

    def poly(self, *shapes, feather=0):
        im = Image.new('L', (W, H))
        d = ImageDraw.Draw(im)
        for pts in shapes:
            d.polygon([(x + self.dx, y) for x, y in pts], fill=255)
        if feather:
            im = im.filter(ImageFilter.GaussianBlur(feather))
        return np.asarray(im) / 255

    def zone(self, *shapes, band=9, feather=.9):
        """A traced outline that snaps to the drawn line within `band` pixels (seeded watershed)."""
        rough = self.poly(*shapes) > .5
        if not hasattr(self, 'edge'):
            g = sum(ndimage.gaussian_gradient_magnitude(self.src[..., i] * w, 1.1) for i, w in ((0, 1), (1, 2.5), (2, 2.5)))
            self.edge = g + ndimage.gaussian_gradient_magnitude(self.alpha / 255, 1.1) * .6
        box = ndimage.find_objects(ndimage.binary_dilation(rough, iterations=band + 3))[0]
        r = rough[box]
        inside = ndimage.distance_transform_edt(np.pad(r, 1))[1:-1, 1:-1]
        outside = ndimage.distance_transform_edt(~r)
        core = np.where(inside > band, 1, np.where(outside > band, 2, 0))
        # slivers thinner than the band keep their ridge as a seed
        ridge = r & (inside >= ndimage.maximum_filter(inside, 5)) & (inside > 1.5)
        core[ridge] = 1
        lab = watershed(self.edge[box], core)
        full = np.zeros((H, W), np.float32)
        full[box] = lab == 1
        return np.clip(ndimage.gaussian_filter(full, feather), 0, 1) if feather else full

    def pick(self, region, hue=None, chroma=(0, 1), light=(0, 1), soft=(8, .008, .03), blur=.8):
        """Soft membership: hue range (degrees, may wrap), chroma and lightness windows."""
        m = np.ones((H, W))
        if hue:
            lo, hi = hue
            centre, half = (lo + ((hi - lo) % 360) / 2) % 360, ((hi - lo) % 360) / 2
            d = np.abs((self.h - centre + 180) % 360 - 180)
            m = 1 - smooth(d, half, half + soft[0])
        m = m * smooth(self.C, chroma[0] - soft[1], chroma[0] + soft[1]) if chroma[0] else m
        m = m * (1 - smooth(self.C, chroma[1] - soft[1], chroma[1] + soft[1])) if chroma[1] < 1 else m
        m = m * smooth(self.L, light[0] - soft[2], light[0] + soft[2]) if light[0] else m
        m = m * (1 - smooth(self.L, light[1] - soft[2], light[1] + soft[2])) if light[1] < 1 else m
        m = m * region
        if blur:
            m = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(blur))) / 255 * np.minimum(1, region * 1.0)
        return m

    def ramp(self, stops):
        """Colour by original lightness: stops are (lightness, '#hex')."""
        xs = [s[0] for s in stops]
        cs = np.array([hexlab(s[1]) for s in stops])
        return np.dstack([np.interp(self.L, xs, cs[:, i]) for i in range(3)])

    def paint(self, mask, colour):
        self.lab += (colour - self.lab) * mask[..., None]

    def mix(self, a, b, t):
        return a + (b - a) * np.clip(t, 0, 1)[..., None]

    def layer(self, draw, mask, colour, glow=0, strength=1.0, shade=True):
        """Embroidery: draw(ImageDraw at 2x) on a blank plate, clipped to mask."""
        im = Image.new('L', (W * 2, H * 2))
        draw(ImageDraw.Draw(im))
        im = ImageChops.offset(im, self.dx * 2, 0).resize((W, H), Image.LANCZOS)
        plate = np.asarray(im) / 255 * mask * strength
        colour = np.broadcast_to(hexlab(colour) if isinstance(colour, str) else colour, self.lab.shape).copy()
        if shade:
            colour[..., 0] *= .72 + .28 * smooth(self.L, .35, .9)
        if glow:
            halo = np.asarray(im.filter(ImageFilter.GaussianBlur(glow))) / 255
            self.lab += (colour - self.lab) * (np.clip(halo * 1.5, 0, .55) * mask)[..., None]
        self.lab += (colour - self.lab) * plate[..., None]

    def glow(self, mask, colour, radius=9, strength=.6):
        """Neon: let a mask bleed light onto the cloth around it."""
        halo = np.asarray(Image.fromarray((np.clip(mask, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(radius))) / 255
        t = np.clip(halo * 1.6, 0, 1) * strength * (1 - np.clip(mask, 0, 1)) * (self.alpha > 200)
        self.lab += (colour - self.lab) * t[..., None]

    def save(self, path):
        out = np.dstack([to_rgb(self.lab), self.alpha]).round().astype('uint8')
        Image.fromarray(out, 'RGBA').save(path)


def star(d, x, y, r, fill=255, thin=.22):
    x, y, r = x * 2, y * 2, r * 2
    t = r * thin
    d.polygon([(x, y - r), (x + t, y - t), (x + r, y), (x + t, y + t), (x, y + r), (x - t, y + t), (x - r, y), (x - t, y - t)], fill=fill)


def dot(d, x, y, r, fill=255):
    d.ellipse([(x - r) * 2, (y - r) * 2, (x + r) * 2, (y + r) * 2], fill=fill)


def scatter(seed, n, box, sizes, weight=None):
    rng = np.random.default_rng(seed)
    out = []
    while len(out) < n:
        x, y = rng.uniform(box[0], box[2]), rng.uniform(box[1], box[3])
        if weight and rng.random() > weight(x, y):
            continue
        out.append((x, y, rng.uniform(*sizes), rng.random()))
    return out


# --- the looks ---------------------------------------------------------------------------------

def sakura(k):
    k.dx = 47
    dress = k.zone([(443, 376), (470, 374), (577, 372), (582, 400), (572, 470), (566, 545), (590, 562), (648, 640), (700, 760), (757, 886), (742, 902),
                    (680, 924), (640, 942), (520, 916), (510, 878), (455, 858), (392, 874), (406, 942), (330, 932), (212, 886), (210, 858),
                    (255, 770), (322, 660), (362, 592), (380, 556), (396, 548), (450, 542), (453, 470)], band=8)
    ribbon = k.zone([(536, 122), (556, 140), (596, 150), (594, 176), (582, 182), (612, 240), (600, 246), (570, 184), (552, 150)], band=4)
    pink = k.ramp([(.2, '#5a2438'), (.45, '#a34a6c'), (.62, '#d97f9f'), (.76, '#f0a6bd'), (.86, '#fbc5d3'), (.94, '#ffe3ea'), (1, '#fffafb')])
    m = dress * (1 - k.pick(dress, hue=(20, 90), chroma=(.02, 1)))
    k.paint(m, pink)
    k.paint(ribbon, pink)
    sprigs = k.poly([(324, 420), (372, 420), (372, 512), (318, 512)], [(604, 448), (618, 450), (627, 500), (627, 535), (604, 535)], feather=1)
    k.paint(k.pick(sprigs, hue=(280, 330), chroma=(.026, 1)), pink)
    # the hem deepens like petals gathering on the ground, and a few are still falling
    hem = m * smooth(k.yy, 700, 930)
    k.paint(hem * .5 * (1 - smooth(k.L, .9, .97)), k.ramp([(.2, '#54203a'), (.6, '#cf5f8c'), (.86, '#f191b3'), (1, '#ffe9f0')]))

    def petals(d):
        for x, y, r, t in scatter(5, 40, (230, 560, 740, 800), (5, 9)):
            im = [(0, -1), (.55, -.35), (.42, .45), (0, .8), (-.42, .45), (-.55, -.35)]
            c, s = np.cos(t * 6.28), np.sin(t * 6.28)
            d.polygon([((x + (px * c - py * s) * r) * 2, (y + (px * s + py * c) * r) * 2) for px, py in im], fill=int(150 + 90 * t))
    k.layer(petals, m, '#fff4f6', strength=.85)


def caramel(k):
    hair = k.zone(BOB, band=5)
    tail = k.zone([(196, 940), (205, 870), (232, 848), (258, 850), (290, 872), (304, 880), (298, 930), (330, 972), (385, 940), (405, 925), (436, 930),
                   (430, 985), (380, 1030), (310, 1046), (240, 1025)], band=6)
    skin = k.pick(np.ones((H, W)), hue=(25, 85), chroma=(.02, 1), light=(.55, 1))
    frock = k.poly([(330, 285), (690, 285), (730, 480), (810, 850), (700, 945), (400, 945), (235, 850), (345, 640), (380, 480), (320, 450)], feather=1) * (1 - hair) * (1 - tail) * (1 - skin)
    cloth = k.pick(frock, light=(0, .6), chroma=(0, .045))
    k.paint(cloth, k.ramp([(.1, '#22120c'), (.2, '#3c2116'), (.3, '#5d3623'), (.42, '#7f4d31'), (.62, '#b98560')]))
    bows = k.poly([(470, 335), (600, 335), (600, 415), (470, 415)], [(425, 535), (530, 535), (530, 620), (425, 620)], feather=1)
    bow = k.pick(bows, hue=(280, 325), chroma=(.036, 1))
    k.paint(bow, k.ramp([(.2, '#5c1f19'), (.4, '#94382b'), (.6, '#c75a43'), (.75, '#e28563'), (.95, '#ffd9bf')]))
    white = k.pick(frock, light=(.6, 1)) * (1 - bow)
    k.paint(white, k.ramp([(.4, '#7d5a48'), (.62, '#b8977d'), (.8, '#e7d0b4'), (.9, '#f8e9d3'), (.97, '#fff8ea'), (1, '#fffdf6')]))
    legs = k.zone([(434, 930), (530, 938), (628, 930), (612, 1010), (644, 1130), (634, 1340), (640, 1420), (590, 1440), (565, 1430), (572, 1330), (536, 1020), (520, 1140), (512, 1330), (520, 1445), (470, 1440), (462, 1330), (432, 1130), (456, 1010)], band=6)
    k.paint(legs * (1 - tail), k.ramp([(.1, '#2a1710'), (.3, '#5a382a'), (.42, '#84594a'), (.55, '#ad8069'), (.75, '#d9b29a')]))
    shoes = k.poly([(420, 1330), (690, 1330), (690, 1536), (420, 1536)])
    k.paint(k.pick(shoes, chroma=(0, .05)) * smooth(k.yy, 1345, 1372) * (1 - legs), k.ramp([(.05, '#1d0f0a'), (.2, '#43241a'), (.35, '#6d3f2c'), (.6, '#a8745a'), (.95, '#fff2e4')]))

    def pipe(d):    # a paw, piped on the apron in caramel
        x, y = 560, 700
        d.ellipse([(x - 17) * 2, (y - 11) * 2, (x + 17) * 2, (y + 17) * 2], fill=255)
        for ox, oy, r in ((-22, -14, 7), (-8, -25, 7.5), (9, -25, 7.5), (23, -14, 7)):
            d.ellipse([(x + ox - r) * 2, (y + oy - r * 1.2) * 2, (x + ox + r) * 2, (y + oy + r * 1.2) * 2], fill=255)
    k.layer(pipe, white, '#c98352', strength=.85)


def labcoat(k):
    """Coat, top, cuffs, lining, trousers and shoes of the researcher look; the hair in front of them."""
    hair = k.zone(BOB, band=5) * smooth(k.C, .004, .011)
    k.dx = 55
    coat = k.zone([(345, 312), (400, 306), (430, 300), (442, 330), (443, 560), (437, 602), (405, 760), (385, 830), (393, 936), (358, 940), (355, 973), (252, 916),
                   (300, 740), (303, 720), (243, 686), (300, 530), (325, 380)],
                  [(520, 316), (560, 300), (600, 335), (612, 400), (632, 520), (702, 690), (645, 724), (660, 800), (710, 955), (643, 989), (632, 952), (570, 958),
                   (607, 770), (565, 600), (563, 500), (558, 440), (530, 345)], band=7)
    top = k.zone([(438, 306), (470, 332), (500, 336), (526, 312), (560, 400), (564, 566), (443, 562)], band=6)
    cuffs = k.zone([(246, 690), (262, 684), (298, 700), (292, 733), (268, 726), (247, 708)], [(646, 728), (690, 700), (706, 722), (700, 736), (664, 752)], band=4)
    under = k.zone([(385, 832), (393, 936), (358, 940)], [(607, 770), (632, 950), (570, 958)], band=5)
    pants = k.zone([(440, 563), (565, 565), (605, 770), (570, 950), (568, 1010), (600, 1120), (598, 1365), (525, 1370), (492, 1040), (465, 1370), (385, 1365), (375, 1130), (400, 1000), (381, 830), (435, 600)], band=7)
    shoes = k.poly([(380, 1366), (470, 1372), (500, 1366), (610, 1360), (620, 1536), (370, 1536)]) * (1 - pants) * smooth(k.yy, 1368, 1376) * (1 - k.pick(np.ones((H, W)), hue=(20, 85), chroma=(.022, 1)))
    skin = k.pick(np.ones((H, W)), hue=(20, 85), chroma=(.02, 1))
    ease = (1 - hair) * (1 - top)
    knit = np.maximum(top, cuffs) * (1 - hair) * (1 - skin)
    return coat * ease * (1 - cuffs), knit, under * ease, pants * (1 - coat * ease), shoes, skin


def rainnight(k):
    m, knit, under, pants, _, _ = labcoat(k)
    navy = k.ramp([(.2, '#080b1a'), (.45, '#0f1429'), (.62, '#151c39'), (.8, '#1d264b'), (.92, '#28325c'), (.985, '#333e6c'), (1, '#3c4878')])
    k.paint(m, navy)
    k.paint(under * .8, np.broadcast_to(hexlab('#1b2550'), k.lab.shape))
    k.paint(knit, k.ramp([(.3, '#1d5560'), (.55, '#3a8790'), (.75, '#6cb5ba'), (.85, '#93d0cf'), (.95, '#cdeee9')]))
    k.paint(pants, k.ramp([(.15, '#10131f'), (.35, '#232838'), (.5, '#343b50'), (.62, '#4b546d')]))

    def rain(d):    # rain running down the coat, and a constellation at the hem
        for x, y, r, t in scatter(11, 80, (240, 400, 720, 960), (7, 17)):
            d.line([x * 2, y * 2, (x - r * .16) * 2, (y + r) * 2], fill=int(70 + 100 * t), width=2)
    k.layer(rain, m, '#9fd6ff', strength=.7)

    def stars(d):
        for a in ([(284, 862), (306, 836), (330, 876), (356, 850), (344, 916)], [(616, 806), (634, 846), (664, 826), (680, 880), (656, 930)]):
            d.line([(x * 2, y * 2) for x, y in a], fill=110, width=2)
            for i, (x, y) in enumerate(a):
                star(d, x, y, 9 if i % 2 else 6)
    k.layer(stars, m, '#ffe9a8', glow=7)
    badge = k.poly([(576, 398), (602, 398), (602, 428), (576, 428)], feather=1)
    k.paint(badge * k.pick(badge, chroma=(.05, 1)), k.ramp([(.2, '#7d5514'), (.5, '#f0bd4e'), (.7, '#ffe08c'), (1, '#fff6d8')]))


def festival(k):
    hair = k.zone(BOB, band=5)
    robe = k.zone([(414, 312), (505, 288), (549, 352), (594, 316), (649, 338), (704, 510), (772, 700), (716, 740), (719, 800), (674, 896), (650, 870), (632, 1000),
                   (634, 1060), (670, 1340), (584, 1391), (454, 1374), (454, 1352), (416, 1336), (429, 1100), (444, 1000), (420, 920), (406, 830), (394, 896), (342, 790),
                   (332, 702), (272, 690), (324, 560), (374, 410)], band=7)
    obi = k.zone([(449, 465), (500, 472), (560, 474), (626, 478), (628, 597), (540, 592), (446, 583)], band=5)
    skin = k.pick(robe, hue=(25, 95), chroma=(.022, 1), light=(.6, 1))
    skin = np.clip(ndimage.gaussian_filter(ndimage.binary_opening(skin > .5, iterations=2).astype(float), 1.5) * 1.6, 0, 1) * (1 - k.poly([(405, 340), (640, 340), (700, 660), (660, 1400), (410, 1400), (420, 700)]))
    collar = k.zone([(528, 300), (552, 348), (592, 306), (582, 292), (553, 334), (540, 300)], band=3)
    keep = robe * (1 - obi) * (1 - skin) * (1 - hair) * (1 - collar)
    # flowers are solid patches of violet: opening drops the violet outlines, filling closes their throats
    violet = (k.C > .054) & (keep > .5) & (((k.h > 276) & (k.h < 330)) | (k.C > .08)) & (k.L > .4)
    blob = ndimage.binary_opening(violet, structure=ndimage.generate_binary_structure(2, 1), iterations=4)
    blob = ndimage.binary_dilation(blob, iterations=5, mask=ndimage.binary_dilation(violet, iterations=1))
    blob = ndimage.binary_fill_holes(ndimage.binary_closing(blob, iterations=5))
    blob &= k.poly([(428, 436), (640, 436), (640, 474), (428, 470)], [(400, 900), (432, 900), (436, 1090), (420, 1090)], [(436, 460), (452, 460), (450, 610), (434, 610)], [(624, 470), (640, 470), (640, 600), (626, 600)]) < .5
    lining = k.zone([(329, 700), (350, 706), (372, 716), (404, 742), (402, 800), (404, 830), (394, 896), (342, 790)],
                    [(654, 742), (690, 728), (716, 712), (714, 740), (719, 800), (674, 896), (652, 870)], band=5) * keep
    sizes, tags = ndimage.label(blob)[0], None
    n = sizes.max()
    if n:
        area = ndimage.sum(blob, sizes, range(1, n + 1))
        blob = np.isin(sizes, 1 + np.nonzero(area > 420)[0])
    bloom = np.clip(ndimage.gaussian_filter(blob.astype(float), .9), 0, 1) * keep * (1 - lining)
    leaf = k.pick(keep, hue=(258, 287), chroma=(.026, .075), light=(.4, .8), soft=(6, .008, .04), blur=0)
    leafy = ndimage.binary_opening(leaf > .4, iterations=2)
    leaf = np.clip(ndimage.gaussian_filter((ndimage.binary_dilation(leafy, iterations=3, mask=leaf > .25)).astype(float), .9), 0, 1) * keep * (1 - bloom) * (1 - lining)
    ground = keep * (1 - bloom) * (1 - leaf) * (1 - lining)
    k.paint(keep, k.ramp([(.2, '#080b1d'), (.45, '#10183a'), (.65, '#182450'), (.8, '#223164'), (.9, '#2c3e78'), (.98, '#3d5193')]))
    k.paint(leaf, k.ramp([(.35, '#1a4a48'), (.55, '#2b6d66'), (.68, '#4a9486'), (.85, '#8cc7ac')]))
    k.paint(lining, k.ramp([(.3, '#4b0d1c'), (.5, '#86192c'), (.65, '#ad2f3d'), (.8, '#cc4a50'), (.95, '#e8857d')]))
    red = k.ramp([(.4, '#8e1626'), (.55, '#c92b38'), (.67, '#e84a45'), (.78, '#f7805f'), (.88, '#ffc79a'), (.95, '#fff3d6')])
    gold = k.ramp([(.4, '#a4431a'), (.6, '#d9682a'), (.75, '#f29a3a'), (.84, '#ffc261'), (.9, '#ffe2a0'), (.97, '#fffae6')])
    spots = ndimage.label(blob)[0]
    tone = np.zeros((H, W))
    for i, sl in enumerate(ndimage.find_objects(spots), 1):
        here = spots[sl] == i
        tone[sl][here] = smooth(np.median(k.L[sl][here]), .7, .78)
    k.paint(bloom, k.mix(red, gold, ndimage.gaussian_filter(tone, 1)))
    k.paint(obi * k.pick(obi, light=(.5, 1)), k.ramp([(.4, '#6d4a12'), (.7, '#c4912f'), (.88, '#e8bd55'), (.96, '#f8dc8b'), (1, '#fff2c0')]))
    cord = k.poly([(440, 455), (632, 455), (634, 600), (440, 600)], [(450, 1380), (650, 1380), (650, 1480), (450, 1480)], feather=1)
    k.paint(k.pick(cord, hue=(300, 360), chroma=(.045, 1), light=(0, .75)), k.ramp([(.2, '#4d0c18'), (.4, '#96192b'), (.6, '#d0343f'), (.8, '#f0776c')]))

    def sparks(d):
        for cx, cy, r in ((560, 1010, 26), (520, 850, 34), (520, 1300, 26), (606, 620, 20), (350, 480, 18)):
            for a in range(14):
                t = a / 14 * 6.283
                for q in (.45, .72, 1):
                    dot(d, cx + np.cos(t) * r * q, cy + np.sin(t) * r * q, 1.5 * (1.25 - q * .5), 230)
        for x, y, r, t in scatter(3, 60, (300, 380, 760, 1340), (.7, 1.5)):
            dot(d, x, y, r, int(120 + 120 * t))
    k.layer(sparks, ground, '#ffe1a0', glow=4)


def scarlet(k):
    dress = k.zone([(445, 292), (500, 300), (545, 318), (585, 296), (610, 312), (645, 330), (692, 430), (702, 458), (672, 480), (686, 548), (748, 652), (746, 698), (702, 712), (812, 896), (710, 932), (682, 936),
                    (666, 896), (598, 896), (594, 862), (506, 828), (512, 800), (500, 782), (455, 774), (420, 776), (416, 822), (390, 839), (350, 839), (299, 852), (300, 872), (244, 890), (318, 760), (352, 702),
                    (340, 717), (300, 692), (303, 670), (290, 640), (360, 550), (360, 532), (374, 500), (378, 468), (333, 445), (370, 350), (400, 312)], band=5)
    gap = k.zone([(449, 484), (462, 490), (469, 506), (470, 530), (465, 546), (426, 593), (440, 550)], band=3)
    fringe = k.zone([(440, 285), (492, 290), (490, 325), (478, 360), (464, 364), (470, 345), (456, 322)], [(578, 285), (640, 290), (625, 318), (608, 340), (594, 330)], band=4)
    layers = k.zone([(244, 890), (300, 872), (299, 852), (350, 839), (390, 839), (416, 822), (420, 776), (500, 782), (512, 800), (506, 828), (594, 862), (598, 896), (666, 896), (682, 936), (712, 931), (812, 896),
                     (808, 935), (770, 962), (700, 980), (612, 996), (608, 962), (623, 946), (602, 926), (580, 907), (542, 903), (530, 890), (502, 874), (482, 862), (456, 856), (432, 880), (426, 884), (440, 940), (436, 984), (400, 976), (270, 925)], band=4)
    legs = k.zone([(425, 884), (455, 856), (500, 874), (532, 892), (533, 1010), (522, 1130), (524, 1312), (478, 1318), (443, 1130), (464, 1010)],
                  [(535, 902), (580, 906), (622, 946), (605, 1010), (645, 1130), (643, 1275), (600, 1300), (550, 1130), (535, 1010)], band=5)
    sash = k.zone([(470, 516), (500, 516), (590, 536), (600, 532), (612, 534), (616, 546), (646, 556), (643, 572), (632, 587), (620, 580), (642, 620), (684, 700), (718, 826), (675, 799), (660, 740), (640, 662), (617, 592),
                   (622, 650), (642, 733), (613, 765), (608, 722), (608, 698), (580, 680), (582, 650), (594, 600), (590, 597), (565, 576), (576, 550), (468, 543)],
                  [(502, 350), (520, 331), (540, 346), (560, 341), (596, 348), (592, 363), (575, 379), (594, 403), (570, 432), (556, 366), (547, 363), (546, 423), (517, 400), (528, 366), (518, 370)],
                  [(352, 283), (378, 292), (392, 282), (426, 294), (420, 306), (398, 306), (372, 330), (352, 330), (366, 306)], [(598, 284), (624, 294), (640, 282), (672, 290), (672, 304), (660, 316), (666, 332), (646, 326), (622, 304), (604, 308)], band=4)
    hair = np.maximum(gap, fringe * smooth(k.L, .5, .62))
    red = k.ramp([(.12, '#17040a'), (.25, '#340913'), (.34, '#560f1e'), (.42, '#781829'), (.5, '#9a2839'), (.7, '#c96a70'), (.95, '#f3d9d4')])
    black = k.ramp([(.25, '#0f0b12'), (.4, '#241a26'), (.52, '#3a2b3b'), (.65, '#5b4557'), (.8, '#8d7285'), (.95, '#d7c2ce')])
    gold = k.ramp([(.4, '#6d4310'), (.6, '#b8842c'), (.78, '#e6bf5c'), (.92, '#ffe9a6'), (1, '#fffbe6')])
    trim = k.pick(np.ones((H, W)), chroma=(0, .04), light=(.52, 1))
    trim = trim * (1 - k.poly([(300, 270), (398, 304), (368, 352), (334, 428), (300, 430)], [(588, 270), (720, 280), (760, 425), (696, 425), (668, 366), (646, 336), (614, 312), (606, 344), (588, 330)],
                              [(688, 540), (752, 646), (758, 700), (820, 700), (820, 540)], [(280, 540), (356, 552), (288, 640), (240, 640)], feather=1))
    k.paint(dress * (1 - hair) * (1 - layers), red)
    k.paint(dress * (1 - hair) * (1 - sash) * (1 - layers) * trim, gold)
    k.paint(sash * (1 - hair), black)
    moon = k.zone([(534, 316), (548, 314), (545, 330), (556, 340), (570, 336), (562, 350), (545, 350), (533, 336)], band=3)
    tassels = k.poly([(350, 440), (380, 440), (380, 500), (350, 500)], [(465, 470), (488, 470), (488, 532), (465, 532)], [(626, 470), (650, 470), (650, 532), (626, 532)], [(676, 420), (704, 420), (704, 520), (676, 520)], feather=1)
    k.paint(np.maximum(moon, tassels * k.pick(tassels, chroma=(0, .024), light=(.45, 1), hue=(0, 130), soft=(20, .006, .03))), gold)
    lilac = np.clip(ndimage.gaussian_filter(ndimage.binary_closing((k.C > .036) & (layers > .4) & (k.L < .82), iterations=2).astype(float), .8), 0, 1)
    k.paint(layers, k.ramp([(.4, '#7f4a55'), (.7, '#d9aeae'), (.9, '#fbe6df'), (1, '#fff9f4')]))
    k.paint(layers * lilac, black)
    cuffs = k.zone([(278, 702), (302, 692), (342, 717), (334, 742), (308, 720)], [(709, 732), (744, 703), (766, 714), (757, 731), (724, 745)], [(496, 286), (510, 296), (560, 296), (577, 282), (580, 296), (560, 308), (520, 312), (500, 304)], band=3)
    k.paint(cuffs * k.pick(cuffs, light=(.6, 1)), k.ramp([(.4, '#8d5a62'), (.7, '#dcb4b2'), (.9, '#fbe6df'), (1, '#fff9f4')]))
    k.paint(legs * (1 - layers), k.ramp([(.2, '#0d0609'), (.5, '#180d13'), (.7, '#251820'), (.88, '#382932'), (.95, '#48363f'), (1, '#6d5560')]))

    def embers(d):
        for x, y, r, t in scatter(8, 26, (300, 540, 750, 780), (3, 6)):
            star(d, x, y, r, int(120 + 120 * t), .3)
    k.layer(embers, dress * (1 - sash) * (1 - layers) * (1 - hair), '#ffcf6b', strength=.8)


def neon(k):
    hair = k.zone(BOB, band=5)
    tail = k.zone([(228, 930), (240, 875), (275, 848), (330, 858), (334, 885), (308, 920), (330, 965), (392, 960), (405, 900), (424, 900), (432, 1000), (380, 1034), (300, 1034), (246, 1000)], band=6)
    skin = k.pick(k.poly([(240, 690), (330, 690), (330, 810), (240, 810)], [(720, 690), (830, 690), (830, 810), (720, 810)]), hue=(20, 85), chroma=(.015, 1))
    body = k.poly([(380, 270), (660, 270), (780, 640), (770, 760), (760, 1100), (720, 1300), (720, 1536), (430, 1536), (380, 990), (370, 740), (270, 740), (270, 620)], feather=1) * (1 - hair) * (1 - tail) * (1 - skin)
    top = k.zone([(502, 284), (556, 288), (580, 330), (620, 390), (632, 450), (612, 520), (528, 515), (534, 400), (520, 350)], band=5) * (1 - hair)
    metal = k.pick(body, chroma=(0, .022), light=(.62, 1))
    k.paint(k.pick(body, light=(0, .62)) * (1 - top) * (1 - metal), k.ramp([(.1, '#04060f'), (.25, '#0a0f22'), (.36, '#121932'), (.48, '#1f2b50'), (.62, '#3d4f80')]))
    ring = k.pick(top, chroma=(0, .03), light=(0, 1))
    k.paint(top * (1 - ring), k.ramp([(.3, '#06142a'), (.65, '#0b2a48'), (.82, '#10436a'), (.9, '#175a82'), (.97, '#3f9fbe')]))
    lines = k.pick(body, hue=(280, 325), chroma=(.03, 1), light=(.5, 1)) * (1 - top)
    lines = lines * k.poly([(0, 0), (1024, 0), (1024, 1295), (0, 1295)]) * (1 - k.poly([(340, 905), (429, 905), (434, 1040), (340, 1040)], feather=1))
    cyan, magenta = np.broadcast_to(hexlab('#28e6ff'), k.lab.shape), np.broadcast_to(hexlab('#ff3fce'), k.lab.shape)
    t = smooth(k.yy + (k.xx - 520) * .5, 420, 1050)
    beam = k.mix(cyan, magenta, t)
    k.glow(lines, beam, 12, .6)
    k.paint(np.clip(lines * 1.6, 0, 1), beam)
    k.paint(np.clip(lines * 1.6, 0, 1) * smooth(k.L, .84, .92) * .55, np.broadcast_to(hexlab('#ffffff'), k.lab.shape))

    def circuit(d):
        for pts in ([(560, 386), (560, 430), (590, 456), (590, 500)], [(580, 370), (580, 410), (608, 434)], [(545, 340), (545, 372)], [(548, 440), (548, 500)]):
            d.line([(x * 2, y * 2) for x, y in pts], fill=255, width=4)
            for x, y in (pts[0], pts[-1]):
                dot(d, x, y, 3.4)
    k.layer(circuit, top, '#7ff4ff', glow=6, shade=False)
    shoes = k.poly([(430, 1295), (720, 1280), (720, 1536), (430, 1536)])
    k.paint(k.pick(shoes, hue=(270, 340), chroma=(.016, 1), light=(.6, 1)), k.ramp([(.5, '#14689a'), (.75, '#4fd0ee'), (.88, '#b8f6ff'), (.97, '#f0feff')]))


def aurora(k):
    hair = k.zone(BOB, band=5)
    skin = k.pick(np.ones((H, W)), hue=(25, 85), chroma=(.022, 1), light=(.6, 1))
    tail = k.zone([(196, 940), (205, 870), (240, 838), (290, 838), (306, 858), (290, 880), (276, 920), (296, 958), (350, 940), (342, 975), (322, 1020), (270, 1024), (220, 1000)], band=6)
    skin = skin * (1 - k.poly([(300, 1180), (800, 1180), (800, 1290), (620, 1330), (480, 1325), (300, 1330)]))
    cloth = k.poly([(395, 290), (690, 290), (700, 560), (815, 700), (815, 960), (850, 1260), (760, 1400), (240, 1400), (210, 1180), (225, 660), (370, 460)], feather=1) * (1 - hair) * (1 - tail) * (1 - skin)
    vest = k.zone([(500, 285), (548, 345), (585, 315), (625, 330), (640, 420), (620, 475), (484, 476), (488, 440), (490, 330)], band=6)
    skirt = k.zone([(484, 476), (617, 482), (620, 520), (640, 640), (661, 780), (671, 960), (682, 1060), (738, 1200), (796, 1310), (760, 1330), (700, 1290), (650, 1338), (520, 1360), (480, 1325), (440, 1240), (380, 1200),
                    (330, 1250), (300, 1330), (285, 1290), (340, 1130), (400, 1000), (452, 800), (478, 620)], band=9)
    lil = cloth * (1 - vest) * k.pick(cloth, hue=(258, 345), chroma=(.007, 1), light=(.3, 1), blur=0) * (1 - k.pick(cloth, hue=(40, 110), chroma=(.012, 1)))
    ice = k.ramp([(.35, '#33607c'), (.6, '#79adc2'), (.76, '#acd6e1'), (.86, '#d0ecf0'), (.94, '#ecf9fa'), (1, '#ffffff')])
    k.paint(lil, ice)
    blue = skirt * k.pick(cloth, hue=(258, 312), chroma=(.02, 1), light=(0, .9)) * (1 - k.pick(cloth, chroma=(0, .02), light=(.8, 1)))
    night = k.ramp([(.2, '#050a1c'), (.42, '#0c1a3a'), (.55, '#142b56'), (.65, '#1f3f72'), (.78, '#3c6b9c'), (.92, '#a9d5e8')])
    green = k.ramp([(.2, '#06282c'), (.42, '#0d4f50'), (.55, '#178076'), (.65, '#2fb797'), (.78, '#7ce6bb'), (.92, '#e3fff0')])
    violet = k.ramp([(.2, '#1c1040'), (.42, '#3a2475'), (.55, '#5f40a8'), (.65, '#8a66d4'), (.78, '#b99af0'), (.92, '#f1e6ff')])
    # curtains of light: two sine-edged bands rising from the hem
    e1 = 900 + 70 * np.sin(k.xx / 46) + 26 * np.sin(k.xx / 17 + 1)
    e2 = 1130 + 54 * np.sin(k.xx / 53 + 2) + 20 * np.sin(k.xx / 19)
    c = k.mix(night, green, smooth(k.yy, e1 - 130, e1 + 60))
    c = k.mix(c, violet, smooth(k.yy, e2 - 60, e2 + 130))
    k.paint(blue, c)

    def snow(d):
        for x, y, r, t in scatter(21, 90, (300, 560, 790, 1330), (.9, 2.4)):
            dot(d, x, y, r, int(130 + 120 * t))
        for x, y, r, t in scatter(4, 14, (440, 580, 660, 1000), (5, 9)):
            star(d, x, y, r, 235, .16)
    k.layer(snow, blue, '#f3ffff', glow=4, shade=False)

    def flakes(d):
        for x, y, r in ((352, 640, 15), (700, 640, 14), (300, 1140, 15), (760, 1080, 15), (420, 430, 9), (660, 440, 9)):
            for a in range(3):
                t = a * 1.0472
                d.line([(x - np.cos(t) * r) * 2, (y - np.sin(t) * r) * 2, (x + np.cos(t) * r) * 2, (y + np.sin(t) * r) * 2], fill=230, width=3)
                for s in (-1, 1):
                    bx, by = x + np.cos(t) * r * .6 * s, y + np.sin(t) * r * .6 * s
                    for q in (-.7, .7):
                        d.line([bx * 2, by * 2, (bx + np.cos(t + q) * r * .32 * s) * 2, (by + np.sin(t + q) * r * .32 * s) * 2], fill=230, width=3)
    k.layer(flakes, lil * (1 - blue), '#5fa9c9', strength=.75)


def starsea(k):
    hair = k.zone(BOB, band=5)
    tail = k.zone([(172, 930), (180, 870), (215, 824), (265, 822), (278, 845), (262, 870), (250, 900), (262, 935), (290, 950), (282, 990), (268, 1016), (215, 1000)], band=6)
    arms = k.zone([(393, 460), (452, 450), (440, 520), (424, 562), (335, 700), (300, 790), (250, 795), (250, 750), (330, 650), (390, 530)],
                  [(632, 455), (664, 462), (670, 530), (740, 690), (818, 785), (790, 802), (720, 730), (640, 580), (624, 530)], band=6)
    feet = k.zone([(459, 1258), (506, 1280), (508, 1320), (513, 1345), (528, 1400), (526, 1425), (512, 1440), (490, 1432), (474, 1400), (470, 1340)],
                  [(596, 1319), (620, 1315), (632, 1329), (636, 1345), (628, 1385), (618, 1414), (595, 1424), (576, 1418), (575, 1402), (592, 1345)], band=4)
    hand = k.poly([(728, 712), (745, 700), (795, 740), (822, 786), (802, 794), (792, 810), (760, 806), (752, 790), (735, 755)], feather=1)
    gown = k.zone([(452, 398), (480, 382), (520, 384), (558, 418), (590, 388), (620, 386), (640, 410), (628, 470), (614, 524), (640, 570), (660, 620), (700, 700), (780, 800), (810, 900), (806, 1010), (860, 1140), (930, 1272), (896, 1310),
                   (884, 1362), (700, 1410), (650, 1385), (560, 1372), (515, 1366), (470, 1352), (440, 1370), (400, 1392), (340, 1388), (270, 1352), (152, 1312), (162, 1278), (140, 1224),
                   (230, 1080), (290, 940), (318, 840), (350, 730), (430, 590), (474, 540), (466, 480)], band=7)
    gown = gown * (1 - arms) * (1 - feet) * (1 - tail) * (1 - hand)
    sash = k.zone([(474, 524), (560, 526), (563, 546), (474, 543)], [(556, 546), (562, 530), (592, 529), (602, 526), (612, 532), (645, 546), (644, 556), (631, 576), (606, 566), (600, 562), (580, 571), (564, 571)],
                  [(588, 562), (606, 566), (622, 610), (638, 665), (660, 690), (700, 735), (740, 780), (765, 815), (786, 880), (812, 930), (817, 960), (806, 1020), (784, 962), (786, 930), (782, 894), (745, 860), (725, 820), (708, 778),
                   (690, 769), (660, 742), (640, 707), (615, 655), (587, 600)],
                  [(610, 648), (622, 680), (642, 712), (655, 770), (670, 830), (700, 900), (740, 955), (770, 1000), (790, 1041), (765, 1023), (720, 997), (702, 940), (675, 917), (668, 880), (664, 850), (640, 790), (630, 740), (618, 690)], band=4)
    # lightness on this dress sits between .85 and 1, so the ramps spend their range there
    top = k.ramp([(.3, '#03040f'), (.6, '#080c28'), (.8, '#121848'), (.93, '#1f2a68'), (1, '#36449a')])
    mid = k.ramp([(.3, '#0a0620'), (.6, '#180f42'), (.8, '#2d1e70'), (.93, '#4b339e'), (1, '#7558cc')])
    low = k.ramp([(.3, '#2a0c34'), (.6, '#5c2068'), (.8, '#9a4aa2'), (.93, '#cf72be'), (1, '#f7a6d6')])
    dawn = k.ramp([(.3, '#5d2540'), (.6, '#a84f68'), (.8, '#e98a8c'), (.93, '#ffbb9e'), (1, '#ffe4bd')])
    drift = k.yy + 46 * np.sin(k.xx / 88 + .6) + 18 * np.sin(k.xx / 31)
    c = k.mix(top, mid, smooth(drift, 560, 900))
    c = k.mix(c, low, smooth(drift, 880, 1190))
    c = k.mix(c, dawn, smooth(drift, 1170, 1370))
    cloth = gown * (1 - sash)
    k.paint(cloth, c)
    rng = np.random.default_rng(9)      # nebula: soft clouds of light across the skirt
    n = sum(np.asarray(Image.fromarray((rng.random((s, s * 2 // 3)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC)) / 255 * w for s, w in ((9, .5), (18, .3), (40, .2)))
    k.paint(cloth * smooth(n, .54, .74) * .34, np.broadcast_to(hexlab('#9fb4ff'), k.lab.shape))
    beads = cloth * k.pick(np.ones((H, W)), hue=(275, 325), chroma=(.034, 1), blur=0)
    gold = k.ramp([(.4, '#7a4c12'), (.65, '#c8933a'), (.8, '#eec46a'), (.9, '#ffe39c'), (1, '#fff8dc')])
    k.paint(np.clip(ndimage.gaussian_filter(ndimage.binary_opening(beads > .4, iterations=1).astype(float), .8) * 1.3, 0, 1), gold)
    k.paint(sash, gold)
    yoke = k.poly([(380, 295), (690, 295), (700, 470), (630, 470), (640, 400), (605, 384), (556, 420), (510, 380), (455, 395), (458, 450), (345, 462)], feather=1) * (1 - hair) * (1 - gown)
    lace = k.pick(yoke, chroma=(0, .026), light=(.9, 1), soft=(8, .01, .03)) * (1 - arms * smooth(k.yy, 455, 468))
    k.paint(lace * .8, np.broadcast_to(hexlab('#c3ccff'), k.lab.shape))
    shoes = k.zone([(463, 1372), (472, 1354), (474, 1400), (490, 1433), (512, 1441), (526, 1426), (529, 1402), (546, 1460), (538, 1490), (525, 1496), (500, 1490), (472, 1467), (469, 1435), (461, 1400)],
                   [(464, 1341), (472, 1341), (505, 1345), (514, 1336), (515, 1350), (490, 1358), (470, 1355)], [(591, 1327), (610, 1332), (635, 1325), (637, 1338), (610, 1344), (591, 1339)],
                   [(574, 1400), (578, 1421), (595, 1425), (620, 1413), (632, 1380), (637, 1342), (640, 1380), (647, 1388), (641, 1426), (631, 1427), (626, 1452), (590, 1474), (560, 1470), (555, 1450), (565, 1415)], band=3)
    k.paint(shoes, k.ramp([(.3, '#141038'), (.7, '#3b2d85'), (.9, '#6a58c4'), (1, '#b9aff2')]))

    def sky(d):
        for x, y, r, t in scatter(30, 460, (150, 400, 920, 1390), (.6, 1.7)):
            dot(d, x, y, r, int(90 + 160 * t))
        for x, y, r, t in scatter(31, 50, (240, 560, 850, 1340), (5, 12)):
            star(d, x, y, r, 245, .14)
        for a in ([(470, 640), (520, 700), (500, 770), (560, 830), (620, 800)], [(400, 960), (450, 1010), (530, 990), (560, 1060)], [(700, 1050), (740, 1110), (800, 1120), (830, 1200)]):
            d.line([(x * 2, y * 2) for x, y in a], fill=120, width=3)
            for x, y in a:
                star(d, x, y, 10, 255, .2)
    k.layer(sky, cloth, '#ffffff', glow=3, shade=False)


def plaid(k, mask, a, b, size=46, strength=.3, slant=0):
    """Two crossing stripes, bent a little by the folds."""
    x = k.xx + slant * k.yy + (k.L - .8) * 26
    y = k.yy + (k.L - .8) * 20
    band = lambda v, w: 1 - smooth(np.abs((v % size) - size / 2), w - 1, w + .8)
    k.paint(mask * np.maximum(band(x, 7), band(y, 7)) * strength, np.broadcast_to(hexlab(a), k.lab.shape))
    k.paint(mask * np.maximum(band(x + size / 2, 1.4), band(y + size / 2, 1.4)) * strength * 1.4, np.broadcast_to(hexlab(b), k.lab.shape))


def shade(k, amount=1.0):
    """Multiply flat paint by the drawn folds again."""
    k.lab[..., 0] *= 1 - amount * (1 - smooth(k.L, .3, .95)) * .3


def detective(k):
    coat, knit, under, pants, shoes, _ = labcoat(k)
    k.paint(coat, k.ramp([(.2, '#2f1c10'), (.45, '#6b4527'), (.62, '#916440'), (.8, '#b88a5c'), (.92, '#cda474'), (.985, '#dab586'), (1, '#e2c298')]))
    plaid(k, coat, '#8a5a34', '#5b341f', 58, .34)
    k.paint(under, k.ramp([(.3, '#331a10'), (.7, '#6d3d25'), (.95, '#94603f')]))
    k.paint(knit, k.ramp([(.3, '#3f2f1d'), (.55, '#a58a62'), (.75, '#dcc8a2'), (.85, '#f1e4c8'), (.95, '#fff9ea')]))
    k.paint(pants, k.ramp([(.15, '#170e0a'), (.35, '#33221a'), (.5, '#4d362a'), (.62, '#6c5040')]))
    plaid(k, pants, '#7a5a46', '#c69c6d', 40, .3)
    k.paint(shoes, k.ramp([(.2, '#1f0f08'), (.5, '#5a3320'), (.75, '#8a5434'), (.92, '#b47a50'), (1, '#dba67a')]))

    def cravat(d):      # a silk bow at the neck
        for pts in ([(485, 352), (452, 336), (450, 368)], [(485, 352), (518, 336), (520, 368)], [(484, 356), (470, 410), (486, 398)], [(486, 356), (500, 412), (488, 398)]):
            d.polygon([(x * 2, y * 2) for x, y in pts], fill=255)
        dot(d, 485, 352, 6)
    k.layer(cravat, np.maximum(knit, coat), '#9c2b2b', strength=.95)
    k.layer(lambda d: [dot(d, x, y, 5) for x, y in ((556, 596), (560, 660))], coat, '#5b341f')
    badge = k.poly([(576, 398), (602, 398), (602, 428), (576, 428)], feather=1)
    k.paint(badge * k.pick(badge, chroma=(.05, 1)), k.ramp([(.2, '#7d5514'), (.5, '#f0bd4e'), (.7, '#ffe08c'), (1, '#fff6d8')]))


def thief(k):
    coat, knit, under, pants, shoes, skin = labcoat(k)
    k.paint(coat, k.ramp([(.2, '#20243f'), (.45, '#7f8cb4'), (.62, '#aeb9d8'), (.8, '#d5dcee'), (.92, '#eef1fa'), (1, '#ffffff')]))
    k.paint(under, k.ramp([(.3, '#4a0616'), (.7, '#9b1530'), (.9, '#c22a45'), (1, '#d9485f')]))
    k.paint(knit, k.ramp([(.3, '#0c1440'), (.55, '#1b2b78'), (.75, '#2c43a4'), (.85, '#3c57bf'), (.95, '#7088dd')]))
    k.paint(pants, k.ramp([(.12, '#30365a'), (.32, '#98a2c4'), (.42, '#c6cee4'), (.5, '#e2e7f4'), (.6, '#f8faff')]))
    gloves = k.poly([(195, 690), (292, 690), (292, 810), (195, 810)], [(655, 690), (770, 690), (770, 815), (655, 815)], feather=1) * (1 - knit) * (1 - coat)
    k.paint(gloves * (k.alpha > 0), k.ramp([(.25, '#3a3f5e'), (.6, '#aab4d2'), (.8, '#dfe5f3'), (.92, '#f7f9fe'), (1, '#ffffff')]))
    k.paint(shoes, k.ramp([(.3, '#22263f'), (.7, '#c8d0e4'), (.95, '#ffffff')]))

    def tie(d):
        d.polygon([(x * 2, y * 2) for x, y in ((478, 350), (500, 350), (495, 366), (505, 470), (490, 500), (474, 470), (483, 366))], fill=255)
    k.layer(tie, np.maximum(knit, 0), '#c21f3a', strength=.96)

    def braid(d):       # gold frogging, a watch chain and card suits along the hem
        for y in (560, 610, 660):
            d.line([(446 * 2, y * 2), (400 * 2, (y + 10) * 2)], fill=255, width=6)
            dot(d, 398, y + 10, 5)
        d.line([(x * 2, y * 2) for x, y in ((565, 600), (585, 640), (612, 650), (634, 625))], fill=235, width=4)
        for x, y in ((290, 880), (330, 905), (372, 930)):
            star(d, x, y, 9, 255, .34)
        for x, y in ((648, 945), (676, 940), (700, 930)):
            star(d, x, y, 9, 255, .34)
    k.layer(braid, coat, '#d8a63c')
    edge = coat * np.clip(ndimage.gaussian_filter((coat < .5).astype(float), 5) * 2.2 - .35, 0, 1) * smooth(k.yy, 860, 900)
    k.paint(edge * .8, np.broadcast_to(hexlab('#e0b452'), k.lab.shape))


def tiger(k):
    suit = k.poly([(330, 285), (690, 285), (760, 700), (720, 800), (680, 1000), (700, 1420), (400, 1450), (400, 780), (230, 760), (240, 640), (320, 420)], [(570, 80), (650, 100), (650, 260), (570, 230)], feather=1)
    green = k.pick(suit, hue=(120, 205), chroma=(.018, 1), light=(.3, 1), soft=(10, .006, .03))
    solid = ndimage.binary_closing(green > .35, iterations=3)
    face = k.zone([(425, 610), (440, 580), (490, 562), (502, 555), (520, 580), (580, 582), (610, 556), (622, 585), (650, 600), (664, 700), (560, 702), (420, 672)], band=6)
    trims = k.zone([(326, 312), (352, 292), (410, 330), (420, 350), (380, 345), (340, 340)], [(600, 300), (650, 300), (680, 330), (640, 370), (575, 410), (565, 400), (610, 350)], [(238, 690), (260, 672), (302, 690), (290, 738), (240, 720)],
                   [(664, 692), (720, 685), (728, 715), (690, 740), (670, 735)], band=5)
    filled = ndimage.binary_fill_holes(solid) & (k.poly([(300, 300), (760, 300), (760, 1430), (380, 1450), (380, 780), (230, 740)]) > .5)
    zipper = k.poly([(548, 440), (572, 440), (568, 742), (550, 742)], feather=1)
    ground = np.clip(ndimage.gaussian_filter((filled | solid).astype(float), .9), 0, 1) * (1 - face) * (1 - trims) * (k.alpha > 0)
    ground = ground * (1 - k.pick(np.ones((H, W)), hue=(20, 75), chroma=(.03, 1), light=(.7, 1))) * (1 - k.pick(suit, hue=(285, 330), chroma=(.016, 1)))
    ground = np.maximum(ground, green * (1 - k.pick(np.ones((H, W)), hue=(285, 330), chroma=(.012, 1))))
    k.paint(ground * (1 - zipper * k.pick(zipper, chroma=(0, .02))), k.ramp([(.2, '#4a1c06'), (.45, '#a34c14'), (.65, '#d9761f'), (.8, '#f09a36'), (.88, '#f8b04c'), (.95, '#fbbd62'), (1, '#ffcb7a')]))

    def stripes(d):
        def claw(x, y, w, h, lean):     # one tapered stripe curling in from a seam
            top, low = [], []
            for i in range(13):
                t = i / 12
                cx, cy = x + w * t, y + lean * t * t * 1.6 + np.sin(t * 5 + y) * 1.2
                half = h * (1 - t) ** .7 * (.82 + .18 * np.sin(t * 7 + x))
                top.append((cx * 2, (cy - half) * 2))
                low.append((cx * 2, (cy + half) * 2))
            d.polygon(top + low[::-1], fill=255)
        rng = np.random.default_rng(2)
        for y in range(420, 720, 44):
            t = (y - 430) / 290
            q = rng.uniform(.8, 1.2, 6)
            claw(368 - 104 * t, y, 50 * q[0], 8, 14)
            claw(458 - 70 * t, y + 20, -40 * q[1], 7, 12)
            claw(680 + 74 * t, y, -50 * q[2], 8, 14)
            claw(626 + 46 * t, y + 20, 38 * q[3], 7, 12)
            if y < 560:
                claw(434, y, 56 * q[4], 8, 16)
                claw(628, y + 10, -46 * q[5], 8, 16)
        for y in range(790, 1400, 56):
            q = rng.uniform(.75, 1.2, 4)
            claw(392 + (24 if y > 1000 else 0), y, 66 * q[0], 10, 18)
            claw(550, y + 26, -54 * q[1], 9, 16)
            claw(664, y, -62 * q[2], 10, 18)
            claw(554, y + 32, 46 * q[3], 9, 16)
    k.layer(stripes, ground, '#3a1c10', strength=.94)


def miko(k):
    hair = k.zone(BOB, band=5)
    skin = k.pick(np.ones((H, W)), hue=(25, 85), chroma=(.022, 1), light=(.6, 1)) * (1 - k.poly([(300, 1180), (800, 1180), (800, 1290), (620, 1330), (480, 1325), (300, 1330)]))
    tail = k.zone([(196, 940), (205, 870), (240, 838), (290, 838), (306, 858), (290, 880), (276, 920), (296, 958), (350, 940), (342, 975), (322, 1020), (270, 1024), (220, 1000)], band=6)
    cloth = k.poly([(395, 290), (690, 290), (700, 560), (815, 700), (815, 960), (850, 1260), (760, 1400), (240, 1400), (210, 1180), (225, 660), (370, 460)], feather=1) * (1 - hair) * (1 - tail) * (1 - skin)
    skirt = k.zone([(484, 476), (617, 482), (620, 520), (640, 640), (661, 780), (671, 960), (682, 1060), (738, 1200), (796, 1310), (760, 1330), (700, 1290), (650, 1338), (520, 1360), (480, 1325), (440, 1240), (380, 1200),
                    (330, 1250), (300, 1330), (285, 1290), (340, 1130), (400, 1000), (452, 800), (478, 620)], band=9)
    lil = cloth * k.pick(cloth, hue=(258, 345), chroma=(.007, 1), light=(.3, 1), blur=0) * (1 - k.pick(cloth, hue=(40, 110), chroma=(.012, 1)))
    k.paint(lil, k.ramp([(.35, '#8c6f78'), (.6, '#c9b6bd'), (.76, '#e8dde0'), (.86, '#f7f1f2'), (.94, '#fffdfd'), (1, '#ffffff')]))
    sprigs = lil * k.pick(cloth, hue=(268, 300), chroma=(.034, 1), light=(.45, .82), blur=0) * k.poly([(230, 560), (470, 560), (470, 800), (230, 800)], [(660, 560), (820, 560), (820, 780), (660, 780)], [(440, 330), (500, 330), (500, 470), (440, 470)], [(610, 330), (660, 330), (660, 480), (610, 480)], feather=16)
    k.paint(np.clip(sprigs * 1.2, 0, 1) * .62, k.ramp([(.4, '#b42a3c'), (.65, '#dc5a62'), (.85, '#f3a5a2')]))
    blue = skirt * k.pick(cloth, hue=(258, 312), chroma=(.02, 1), light=(0, .9)) * (1 - k.pick(cloth, chroma=(0, .02), light=(.8, 1)))
    k.paint(blue, k.ramp([(.2, '#3d0610'), (.42, '#7d0f1e'), (.55, '#ad1a2a'), (.65, '#cf2b35'), (.76, '#ea6a5e'), (.86, '#ffd9a0'), (.95, '#fff3d2')]))
    trim = k.pick(cloth, hue=(40, 110), chroma=(.01, 1), light=(.5, .97))
    k.paint(trim * .8, k.ramp([(.4, '#7a4d12'), (.7, '#c9952f'), (.9, '#f0cf74'), (1, '#fff0c4')]))


def redhood(k):
    hair = k.zone(BOB, band=5) * (1 - smooth(k.C, .028, .042) * smooth(k.yy, 285, 300))
    body = k.poly([(320, 290), (680, 290), (740, 500), (800, 720), (720, 770), (672, 906), (600, 924), (540, 932), (470, 930), (380, 916), (264, 898), (330, 740), (250, 710), (300, 560), (370, 400)], feather=1) * (1 - hair)
    blue = k.pick(body, hue=(245, 295), chroma=(.03, 1), light=(0, .95)) * (1 - k.pick(body, hue=(294, 330), chroma=(.02, 1)))
    dark = k.pick(body, light=(0, .55))
    coat = np.clip(ndimage.gaussian_filter(ndimage.binary_closing(np.maximum(blue, dark) > .4, iterations=2).astype(float), .8), 0, 1) * body
    k.paint(coat, k.ramp([(.2, '#25040a'), (.45, '#6d0f1c'), (.62, '#94182a'), (.74, '#b02432'), (.82, '#c2313c'), (.9, '#d95558'), (1, '#f2958f')]))
    knit = k.pick(body, hue=(292, 332), chroma=(.022, 1), light=(.4, 1)) * (1 - coat) * (k.yy < 790)
    k.paint(knit, k.ramp([(.4, '#8a6a52'), (.7, '#d9c0a4'), (.85, '#f5e6d2'), (1, '#fffaf0')]))
    legs = k.poly([(430, 905), (690, 905), (700, 1290), (440, 1310)], feather=1)
    k.paint(k.pick(legs, light=(0, .62)) * (1 - coat), k.ramp([(.15, '#140d0b'), (.35, '#33231d'), (.5, '#4e382f'), (.62, '#6e5347')]))

    def folk(d):        # a stitched border: hearts and little firs
        for i, x in enumerate(range(292, 740, 26)):
            t = (x - 505) / 215
            y = 890 - 16 * t * t + 16
            if i % 2:
                for q in (-1, 1):
                    dot(d, x + q * 3.6, y - 3, 4.4)
                d.polygon([((x - 7.4) * 2, (y - 1) * 2), ((x + 7.4) * 2, (y - 1) * 2), (x * 2, (y + 9) * 2)], fill=255)
            else:
                for q in range(3):
                    d.polygon([((x - 3 - q * 2) * 2, (y - 2 + q * 5) * 2), ((x + 3 + q * 2) * 2, (y - 2 + q * 5) * 2), (x * 2, (y - 9 + q * 5) * 2)], fill=255)
        for off in (-20, 20):
            d.line([(x * 2, (906 - 16 * ((x - 505) / 215) ** 2 + off * .8) * 2) for x in range(270, 745, 8)], fill=230, width=5)
    k.layer(folk, coat, '#fff1dc', strength=.95)


def techwear(k):
    """Cloth, top, stripes, hardware and shoes of the techwear look."""
    hair = k.zone(BOB, band=5)
    tail = k.zone([(228, 930), (240, 875), (275, 848), (330, 858), (334, 885), (308, 920), (330, 965), (392, 960), (405, 900), (424, 900), (432, 1000), (380, 1034), (300, 1034), (246, 1000)], band=6)
    skin = k.pick(k.poly([(240, 690), (330, 690), (330, 810), (240, 810)], [(720, 690), (830, 690), (830, 810), (720, 810)]), hue=(20, 85), chroma=(.015, 1))
    body = k.poly([(380, 270), (660, 270), (780, 640), (770, 760), (760, 1100), (720, 1300), (720, 1536), (430, 1536), (380, 990), (370, 740), (270, 740), (270, 620)], feather=1) * (1 - hair) * (1 - tail) * (1 - skin)
    top = k.zone([(502, 284), (556, 288), (580, 330), (620, 390), (632, 450), (612, 520), (528, 515), (534, 400), (520, 350)], band=5) * (1 - hair)
    metal = k.pick(body, chroma=(0, .022), light=(.62, 1))
    cloth = k.pick(body, light=(0, .62)) * (1 - top) * (1 - metal)
    upper = k.poly([(0, 0), (1024, 0), (1024, 1295), (0, 1295)])
    lines = np.clip(k.pick(body, hue=(280, 325), chroma=(.03, 1), light=(.5, 1)) * (1 - top) * upper * (1 - k.poly([(340, 905), (429, 905), (434, 1040), (340, 1040)], feather=1)) * 1.6, 0, 1)
    return cloth, top, lines, metal, body


def gloss(k, mask, streaks, colour='#ffffff', strength=.75):
    """Wet highlights of polished leather: soft long strokes plus a sharp core."""
    im = Image.new('L', (W, H))
    d = ImageDraw.Draw(im)
    for pts, w in streaks:
        d.line(pts, fill=255, width=w, joint='curve')
    wide = np.asarray(im.filter(ImageFilter.GaussianBlur(10))) / 255
    core = np.asarray(im.filter(ImageFilter.GaussianBlur(3.4))) / 255
    c = np.broadcast_to(hexlab(colour), k.lab.shape)
    keep = mask * smooth(k.L, .24, .34)
    k.paint(keep * np.clip(wide * 1.3, 0, 1) * strength * .5, c)
    k.paint(keep * core * strength * .8, c)


SHINE = [([(432, 345), (410, 420), (398, 500)], 6), ([(352, 560), (322, 620), (316, 640)], 7), ([(640, 350), (668, 440), (684, 520)], 5), ([(716, 570), (742, 625)], 6), ([(470, 440), (462, 500)], 7),
         ([(478, 600), (458, 700)], 7), ([(520, 640), (512, 760), (500, 840)], 9), ([(620, 620), (628, 740)], 6), ([(470, 930), (462, 1040), (440, 1150)], 9), ([(520, 900), (516, 1000)], 5),
         ([(580, 940), (588, 1060), (618, 1180)], 9), ([(470, 1190), (482, 1250)], 7), ([(640, 1200), (650, 1250)], 7), ([(660, 800), (690, 900)], 6), ([(400, 760), (398, 850)], 6)]


def racer(k):
    cloth, top, lines, metal, body = techwear(k)
    patent = k.ramp([(.1, '#020204'), (.24, '#08090d'), (.33, '#14161c'), (.4, '#292d37'), (.47, '#596173'), (.54, '#aab4c6'), (.62, '#f4f8ff')])
    red = k.ramp([(.1, '#1c0206'), (.24, '#5a0812'), (.33, '#a01020'), (.4, '#cf1d2e'), (.47, '#ec4a52'), (.54, '#ff9b98'), (.62, '#fff0ee')])
    k.paint(cloth, patent)
    panels = k.poly([(404, 322), (446, 316), (420, 420), (356, 412), (376, 372)], [(652, 330), (640, 345), (668, 470), (700, 500), (690, 430), (672, 360)],
                    [(362, 516), (352, 575), (322, 626), (303, 652), (298, 700), (262, 640), (300, 560), (334, 508)], [(684, 470), (702, 540), (732, 592), (752, 645), (790, 640), (745, 555), (702, 468)],
                    [(466, 862), (480, 900), (487, 1000), (470, 1100), (424, 1196), (428, 1010), (424, 902), (456, 898)], [(642, 894), (612, 940), (597, 1000), (602, 1050), (622, 1104), (650, 1150), (672, 1030), (656, 900)], feather=.8)
    k.paint(cloth * panels, red)
    k.paint(lines, k.ramp([(.5, '#b8bfcc'), (.8, '#f2f5fb'), (1, '#ffffff')]))
    k.paint(top, k.ramp([(.3, '#4b5163'), (.65, '#aeb6c6'), (.82, '#dfe4ee'), (.92, '#f8faff'), (1, '#ffffff')]))
    band = k.poly([(500, 420), (650, 400), (650, 440), (500, 460)], feather=.6)
    k.paint(top * band, k.ramp([(.5, '#7a0c18'), (.8, '#d3202f'), (.95, '#f0525a')]))

    # A paw, not a number: she is drawn mirrored when she faces left, and digits would read backwards.
    def paw(d):
        x, y = 1136, 960
        d.ellipse((x - 30, y - 10, x + 30, y + 40), fill=255)
        for dx, dy, r in ((-40, -18, 13), (-15, -40, 14), (15, -40, 14), (40, -18, 13)):
            d.ellipse((x + dx - r, y + dy - r * 1.25, x + dx + r, y + dy + r * 1.25), fill=255)
    k.layer(paw, top, '#15171d')
    gloss(k, cloth, SHINE, strength=.85)
    shoes = k.poly([(440, 1290), (710, 1280), (710, 1536), (440, 1536)])
    k.paint(k.pick(shoes, hue=(270, 340), chroma=(.016, 1), light=(.6, 1)), k.ramp([(.5, '#8c101c'), (.75, '#e23a42'), (.88, '#ff8f8c'), (.97, '#fff5f4')]))


def pilot(k):
    cloth, top, lines, metal, body = techwear(k)
    shell = k.ramp([(.1, '#1b2340'), (.22, '#5c6a92'), (.3, '#a9b5d2'), (.36, '#d3dbec'), (.42, '#ebf0f9'), (.5, '#ffffff')])
    k.paint(cloth, shell)
    navy = k.ramp([(.1, '#050a1e'), (.24, '#0f1c44'), (.34, '#1d3270'), (.42, '#33509c'), (.52, '#7f9be0'), (.62, '#e6eeff')])
    orange = k.ramp([(.1, '#4a1a02'), (.24, '#b34a08'), (.34, '#ee7a1c'), (.42, '#ff9f45'), (.52, '#ffc88c'), (.62, '#fff4e4')])
    dark = k.poly([(484, 516), (642, 516), (642, 562), (484, 556)], [(454, 800), (546, 826), (544, 858), (450, 836)], [(300, 640), (366, 652), (362, 690), (296, 676)], [(700, 676), (766, 640), (770, 672), (706, 706)],
                  [(386, 890), (412, 890), (412, 975), (386, 975)], [(600, 540), (650, 740), (632, 750), (588, 560)], [(664, 900), (694, 940), (702, 1060), (666, 1060)],
                  [(500, 316), (430, 318), (450, 350), (530, 380)], [(280, 700), (346, 690), (352, 750), (276, 730)], [(716, 710), (770, 690), (776, 740), (726, 752)], feather=1)
    k.paint(cloth * dark, navy)
    warm = k.poly([(382, 726), (460, 726), (456, 896), (380, 896)], [(336, 410), (412, 418), (402, 510), (336, 504)], [(608, 950), (652, 950), (652, 1000), (608, 1000)], feather=1)
    k.paint(cloth * warm, orange)
    cyan = np.broadcast_to(hexlab('#1fb6ff'), k.lab.shape)
    k.glow(lines, cyan, 9, .4)
    k.paint(lines, cyan)
    k.paint(lines * smooth(k.L, .82, .92) * .6, np.broadcast_to(hexlab('#e8fbff'), k.lab.shape))
    k.paint(top, k.ramp([(.3, '#050a1e'), (.65, '#101d47'), (.82, '#1c3170'), (.92, '#2a4796'), (1, '#6f8fd8')]))

    def panel(d):       # chest readout: a small orbit and level bars
        x, y = 574, 420
        for r in (22, 14):
            d.ellipse([(x - r) * 2, (y - r * .52) * 2, (x + r) * 2, (y + r * .52) * 2], outline=255, width=4)
        dot(d, x, y, 5)
        dot(d, x + 20, y - 5, 3)
        for i, w in enumerate((40, 28, 34)):
            d.line([((x - 20) * 2, (y + 26 + i * 9) * 2), ((x - 20 + w) * 2, (y + 26 + i * 9) * 2)], fill=230, width=6)
    k.layer(panel, top, '#86f0ff', glow=6, shade=False)
    gloss(k, cloth * (1 - dark), SHINE, '#ffffff', .6)
    shoes = k.poly([(440, 1290), (710, 1280), (710, 1536), (440, 1536)])
    k.paint(k.pick(shoes, hue=(270, 340), chroma=(.016, 1), light=(.6, 1)), k.ramp([(.5, '#b95310'), (.75, '#ff9336'), (.88, '#ffcf9a'), (.97, '#fffaf4')]))


LOOKS = [
    ('24-sakura-picnic', '17-summer-dress', sakura, 15, {'en': 'Cherry-petal dress', 'zh-TW': '櫻語洋裝', 'zh-CN': '樱语连衣裙'}, '#f6b4c8'),
    ('25-caramel-maid', '10-cafe-maid', caramel, 20, {'en': 'Caramel café', 'zh-TW': '焦糖女僕裝', 'zh-CN': '焦糖女仆装'}, '#5d3623'),
    ('26-rainy-researcher', '08-researcher', rainnight, 25, {'en': 'Rainy-night lab coat', 'zh-TW': '雨夜研究袍', 'zh-CN': '雨夜研究袍'}, '#36477f'),
    ('27-goldfish-yukata', '05-yukata', festival, 30, {'en': 'Fireworks yukata', 'zh-TW': '夏祭緋花浴衣', 'zh-CN': '夏祭绯花浴衣'}, '#223164'),
    ('28-scarlet-witch', '14-halloween-witch', scarlet, 35, {'en': 'Scarlet-moon witch', 'zh-TW': '緋月魔女', 'zh-CN': '绯月魔女'}, '#6d1526'),
    ('29-neon-engineer', '09-cyber-techwear', neon, 40, {'en': 'Neon engineer', 'zh-TW': '霓虹工程師', 'zh-CN': '霓虹工程师'}, '#141d3b'),
    ('30-aurora-hanfu', '06-midautumn-hanfu', aurora, 45, {'en': 'Aurora hanfu', 'zh-TW': '極光漢服', 'zh-CN': '极光汉服'}, '#d6eff2'),
    ('31-starsea-gown', '04-wedding-dress', starsea, 50, {'en': 'Sea-of-stars gown', 'zh-TW': '星海禮服', 'zh-CN': '星海礼服'}, '#4a329c'),
    ('32-detective', '08-researcher', detective, 17, {'en': 'Great detective', 'zh-TW': '名偵探', 'zh-CN': '名侦探'}, '#cda474'),
    ('33-tiger-onesie', '22-cat-pajamas', tiger, 22, {'en': 'Little tiger onesie', 'zh-TW': '小老虎連身裝', 'zh-CN': '小老虎连体装'}, '#f0a03e'),
    ('34-shrine-maiden', '06-midautumn-hanfu', miko, 28, {'en': 'Shrine maiden', 'zh-TW': '緋袴巫女', 'zh-CN': '绯袴巫女'}, '#fbf6f7'),
    ('35-phantom-thief', '08-researcher', thief, 33, {'en': 'Phantom thief', 'zh-TW': '白夜怪盜', 'zh-CN': '白夜怪盗'}, '#eef1fa'),
    ('36-night-racer', '09-cyber-techwear', racer, 37, {'en': 'Glossy night racer', 'zh-TW': '亮面夜行賽車服', 'zh-CN': '亮面夜行赛车服'}, '#14161c'),
    ('37-red-hood', '12-winter-coat', redhood, 43, {'en': 'Little red hood', 'zh-TW': '雪地小紅帽', 'zh-CN': '雪地小红帽'}, '#c52f38'),
    ('38-star-pilot', '09-cyber-techwear', pilot, 47, {'en': 'Starship pilot', 'zh-TW': '星艦駕駛員', 'zh-CN': '星舰驾驶员'}, '#e4eaf6'),
]


def make(job):
    vid, preview = job
    _, base, fn, _, name, _ = next(row for row in LOOKS if row[0] == vid)
    k = Look(base)
    fn(k)
    dest = Path(preview) if preview else PNG.parent / 'variants'
    dest.mkdir(parents=True, exist_ok=True)
    k.save(dest / (vid + '.png'))
    if not preview:
        build_wardrobe.build({'id': vid, 'file': f'variants/{vid}.png', 'name': name, 'hair': None})
    return vid


def main(argv):
    preview = argv[argv.index('--preview') + 1] if '--preview' in argv else None
    ids = [a for a in argv if a[:2].isdigit()] or [row[0] for row in LOOKS]
    with ProcessPoolExecutor(min(4, len(ids))) as pool:
        for vid in pool.map(make, [(i, preview) for i in ids]):
            print('built', vid)
    if preview:
        return
    bases = {o['id']: o for o in json.loads((ROOT / 'assets/lab/yuki/outfits.json').read_text(encoding='utf-8'))}
    entries = [{'id': vid, 'base': base, 'level': level, 'name': name, 'festival': [], 'hair': bases[base]['hair'], 'long': bases[base]['long'],
                'fabric': fabric, 'sheet': f'/assets/lab/yuki/outfits/{vid}/', 'thumb': 'thumb.webp', 'ratio': bases[base]['ratio']}
               for vid, base, _, level, name, fabric in LOOKS]
    (ROOT / 'assets/lab/yuki/variants.json').write_text(json.dumps(entries, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main(sys.argv[1:])
