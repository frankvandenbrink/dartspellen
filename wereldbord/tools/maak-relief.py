"""Tekent img/relief.webp (bergschaduw op de landen) en img/kust.webp (ondiep water en schaduw): op basis van ruis, versterkt langs de echte bergketens.
Gebruik, na maak-kaart.mjs: python3 maak-relief.py <map wereldbord>   (vereist numpy en pillow)"""
import sys, re, json, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
W, H = 2000, 986
rng = np.random.default_rng(7)
k = 1600 / (2 * np.pi); m = lambda la: 1.25 * np.log(np.tan(np.pi / 4 + .4 * np.radians(la))) * k
def xy(lon, lat): return ((lon - 11 + 540) % 360 / 360 * W, (m(83.2) + 6 - m(lat)) * W / 1600)
def noise(n):
    g = rng.random((int(n * H / W) + 2, n + 2)).astype('float32')
    return np.asarray(Image.fromarray(g).resize((W, H), Image.BICUBIC))
ridges = [ # (sterkte, breedte, punten)
 (1, 26, [(-150,63),(-138,60),(-128,55),(-118,50),(-112,44),(-107,38),(-105,32),(-103,25),(-98,18),(-90,15),(-84,10)]),
 (.7, 12, [(-122,49),(-121,43),(-119,37),(-116,33)]), (.4, 14, [(-84,34),(-78,39),(-71,45)]),
 (1.1, 20, [(-73,9),(-76,3),(-78,-3),(-76,-10),(-70,-16),(-67,-22),(-69,-30),(-71,-38),(-73,-46),(-71,-52)]),
 (.45, 26, [(-46,-21),(-42,-17),(-41,-11)]), (.8, 14, [(7,60),(13,65),(20,69)]),
 (.9, 11, [(6,45),(10,46.5),(15,47)]), (.6, 8, [(-1,42.7),(3,42.5)]), (.6, 10, [(18,49),(25,47),(25,45)]), (.5, 8, [(17,44),(21,41)]),
 (.8, 12, [(-8,31),(-1,34),(8,36)]), (.8, 10, [(40,43.5),(48,41)]), (.8, 20, [(30,38),(40,39),(47,36),(54,31),(60,28)]),
 (.7, 13, [(59,52),(60,60),(64,67)]), (1.3, 34, [(68,35),(75,36),(82,31),(90,29),(98,29)]), (.9, 34, [(80,42),(90,36),(100,34)]),
 (.9, 24, [(75,42),(86,48),(95,51),(108,53),(120,56),(132,62),(145,66),(160,67)]), (.6, 14, [(158,53),(162,58)]),
 (.8, 20, [(37,12),(39,8),(36,1),(35,-5),(35,-12)]), (.6, 18, [(18,-22),(20,-32),(28,-30),(30,-25)]), (.5,14,[(8,23),(17,21)]),
 (.7, 16, [(145,-16),(149,-24),(151,-31),(147,-37)]), (.7, 12, [(98,3),(102,-3),(107,-7),(114,-8)]), (.8, 10, [(135,-4),(142,-5),(147,-8)]),
 (.8, 8, [(168,-45),(173,-42),(176,-39)]), (.8, 8, [(133,34.500),(138,36),(141,40)]), (.6, 16, [(100,26),(103,20),(107,15)]),
 (.4, 24, [(77,20),(75,14)]), (.7, 30, [(-60,-62),(-40,70),(-32,74)][1:]) ]
mask = np.zeros((H, W), 'float32')
for s, w, pts in ridges:
    im = Image.new('L', (W, H)); ImageDraw.Draw(im).line([xy(*p) for p in pts], fill=255, width=int(w * 1.5), joint='curve')
    mask = np.maximum(mask, np.asarray(im.filter(ImageFilter.GaussianBlur(w * .75)), 'float32') / 255 * s)
ridged = sum((1 - np.abs(noise(n) * 2 - 1)) ** 2 * a for n, a in [(90, 1), (180, .6), (360, .34), (720, .16)])
soft = sum(noise(n) * a for n, a in [(40, 1), (110, .5), (300, .2)])
h = ridged * mask * 8 + soft * 1.6
gy, gx = np.gradient(h)
shade = np.clip(.86 + (gx + gy) * -.34, .38, 1.12) * (1 - .05 * mask.clip(0, 1))
# Landmasker uit de kaartgegevens
root = sys.argv[1]; data = json.loads(open(root + '/js/map-data.js').read().split('window.MapData=')[1].rstrip().rstrip(';'))
land = Image.new('1', (W, H)); shallow = Image.new('L', (W, H)); sd = ImageDraw.Draw(shallow); q = W / 1600
for shp in data['shapes'].values():
    for ring in re.findall(r'M([^Mz]+)z', shp['d']):
        pts = [tuple(float(v) * q for v in p.split()) for p in ring.split('L')]
        one = Image.new('1', (W, H)); ImageDraw.Draw(one).polygon(pts, fill=1); land = ImageChops.logical_xor(land, one)
        sd.line(pts + pts[:2], fill=255, width=17, joint='curve')
        for x, y in pts: sd.ellipse((x - 8, y - 8, x + 8, y + 8), fill=255)
L = np.asarray(land.convert('L'), 'float32') / 255
# vermenigvuldigen met grijs is hetzelfde als zwart met dekking (1 - grijs), zo hoeft de browser niet te mengen
def rgba(rgb, alpha): return Image.fromarray(np.dstack([np.full((H, W), c, 'uint8') for c in rgb] + [(alpha.clip(0, 1) * 255).astype('uint8')]), 'RGBA')
rgba((0, 0, 0), (1 - (shade / 1.12).clip(0, 1)) * L).save(root + '/img/relief.webp', quality=82, alpha_quality=80)
drop = np.asarray(ImageChops.offset(land.convert('L'), 0, 14).filter(ImageFilter.GaussianBlur(6)), 'float32') / 255
coast = rgba((217, 237, 241), np.asarray(shallow.filter(ImageFilter.GaussianBlur(.8)), 'float32') / 255)
coast.alpha_composite(rgba((20, 48, 74), drop * .42)); coast.save(root + '/img/kust.webp', quality=86)
