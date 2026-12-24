"""Draws two small textures for the room's light: leaves.webp (the shadows of a branch outside the window: red = sharper leaves, green = softer
ones further away, blue = a broad slow shade) and plaster.webp (the fine relief of the wall, lit from the window side).

    python tools/light_maps.py film/assets/office
"""
import sys, math, random, numpy as np
from PIL import Image, ImageDraw, ImageFilter
out = sys.argv[1]; N = 2048; rnd = random.Random(12)                         # the leaf picture covers 2 m x 2 m of wall


def leaf(d, x, y, a, L, W):
    p = [];
    for s in (1, -1):
        for i in range(17):
            t = i / 16 if s > 0 else 1 - i / 16; w = W * math.sin(math.pi * t ** 0.82) ** 1.15 * s; b = 0.10 * L * math.sin(math.pi * t)       # a slight curl
            u, v = t * L, w + b; p.append((x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a)))
    d.polygon(p, fill=255)


def branch(d, x, y, a, n, L, W, step, curl):
    for i in range(n):
        x2, y2 = x + math.cos(a) * step, y + math.sin(a) * step; d.line((x, y, x2, y2), fill=255, width=max(4, int(11 * (1 - i / n)))); x, y = x2, y2; a += curl + rnd.uniform(-.05, .05)
        for s in (1, -1):
            if rnd.random() < 0.90: leaf(d, x, y, a + s * rnd.uniform(.55, 1.05), L * rnd.uniform(.75, 1.15) * (1 - .35 * i / n), W * rnd.uniform(.8, 1.15) * (1 - .3 * i / n))
    leaf(d, x, y, a, L * .8, W * .8)


def layer(items, blur):
    im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im)
    for it in items: branch(d, *it)
    q = Image.new('L', (3 * N, 3 * N));                                      # blurred with its mirror images around it, so the texture can repeat mirrored
    for i in range(3):
        for j in range(3): t = im if i == 1 else im.transpose(Image.FLIP_LEFT_RIGHT); t = t if j == 1 else t.transpose(Image.FLIP_TOP_BOTTOM); q.paste(t, (i * N, j * N))
    return np.asarray(q.filter(ImageFilter.GaussianBlur(blur)).crop((N, N, 2 * N, 2 * N)).resize((1024, 1024), Image.LANCZOS)).astype(np.float32) / 255


near = layer([(-60, 260, .42, 11, 250, 50, 92, .035), (-80, 900, .10, 8, 230, 46, 88, -.02), (330, -80, 1.15, 8, 235, 48, 90, -.05), (2110, 1250, 3.55, 8, 240, 48, 92, .03)], 13)
far = layer([(-80, 600, .25, 12, 330, 72, 120, .02), (900, -120, 1.35, 9, 330, 74, 118, .04), (2130, 620, 2.75, 9, 330, 70, 122, .02), (2000, 2130, 4.2, 8, 330, 74, 118, -.03)], 34)
y, x = np.mgrid[0:1024, 0:1024] / 1024; broad = 0.5 + 0.5 * np.cos((x * 1.0 + y * 1.0) * math.pi) * np.cos((x - y) * math.pi * .5)
Image.fromarray((np.dstack([near, far, broad]).clip(0, 1) * 255 + .5).astype('uint8')).save(out + '/leaves.webp', quality=95, method=5)

M = 1024; f = np.fft.fftfreq(M) * M; fx, fy = np.meshgrid(f, f); r = np.hypot(fx, fy); r[0, 0] = 1; rng = np.random.default_rng(5)      # noise that tiles
def noise(lo, hi, p): return np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((M, M))) * np.where((r >= lo) & (r <= hi), r ** -p, 0)))
h = noise(4, 240, 2.0); g = np.roll(h, -1, 1) - np.roll(h, 1, 1) - 0.55 * (np.roll(h, -1, 0) - np.roll(h, 1, 0)); g /= g.std(); c = noise(2, 30, 1.5); c /= c.std()
Image.fromarray((np.dstack([g * .16 + .5, c * .16 + .5, c * 0 + .5]).clip(0, 1) * 255 + .5).astype('uint8')).save(out + '/plaster.webp', quality=95, method=5); print('leaves and plaster drawn')
