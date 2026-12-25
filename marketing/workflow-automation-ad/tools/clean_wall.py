"""Takes the panel grooves and small marks out of the wall behind the man in the "before" picture, so that he sits in the same plain plaster room
as the rest of the film. Only wall is repainted, from the bare wall around it. The man is found first, by colour, and left exactly as he is.

    python tools/clean_wall.py in.jpg film/assets/before.jpg
"""
import sys, numpy as np
from PIL import Image, ImageFilter
im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).astype(np.float32); H, W, _ = a.shape; k = W / 700      # the places below were measured on a copy 700 px wide
LINES = [((151, -9), (152, 588)), ((152, 905), (153, 984)), ((153, 1330), (154, 1418)), ((622.5, -9), (621, 878)), ((-9, 319), (152, 303)), ((152, 303), (622, 270)), ((622, 270), (709, 262)), ((-9, 776), (82, 775)), ((466, 771), (709, 769))]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); above = yy < 490 * k                                                      # above his head there is nothing but wall
def blur(q, s):                                                                                                         # Gaussian blur of a float picture, edges repeated
    s *= k; n = int(np.ceil(3 * s)); g = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * s * s)); g /= g.sum(); q = q if q.ndim == 3 else q[..., None]; q = np.pad(q, ((n, n), (n, n), (0, 0)), 'edge')
    q = sum(w * q[i:q.shape[0] - 2 * n + i] for i, w in enumerate(g)); return sum(w * q[:, i:q.shape[1] - 2 * n + i] for i, w in enumerate(g)).astype(np.float32)
def grow(m, px):                                                                                                        # widen (px > 0) or narrow (px < 0) a mask
    f = ImageFilter.MaxFilter if px > 0 else ImageFilter.MinFilter; return np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(f(2 * round(abs(px) * k) + 1))) > 127
def around(m, s): c = m.astype(np.float32)[..., None]; q = blur(c, s); return blur(a * c, s) / np.maximum(q, 1e-3), q[..., 0]    # the mean colour near each point, counting only where m is true
soft = blur(a, 1.3); hue = blur(a[..., 2] - a[..., 0], 2.2)[..., 0]; lum = soft.mean(-1)                                                      # blue less red: the wall is about -5, hair and skin far below that, his shirt above it
him = ((hue > 3) | (hue < -13) | (lum < 118) | (lum > 205)) & ~above; him = grow(grow(grow(grow(him, -1), 1), 3), -3); him = grow(him, 1)
band = np.zeros((H, W), np.float32)
for (x0, y0), (x1, y1) in LINES:
    x0, y0, x1, y1 = x0 * k, y0 * k, x1 * k, y1 * k; L = np.hypot(x1 - x0, y1 - y0); tx, ty = (x1 - x0) / L, (y1 - y0) / L; s = np.clip((xx - x0) * tx + (yy - y0) * ty, 0, L)
    band = np.maximum(band, np.clip((11.5 * k - np.hypot(xx - x0 - s * tx, yy - y0 - s * ty)) / (4 * k), 0, 1))
free = ~grow(him, 6) & (yy < 860 * k); near, _ = around((band == 0) & free, 10)
mark = grow((np.abs(soft - near).mean(-1) > 2.6) & (band == 0) & free, 5) & free                                         # specks and stains: small places lighter or darker than the wall around them
band = np.maximum(band, np.clip(blur(mark, 1.5)[..., 0] * 1.15, 0, 1)); fill, n = around((band < .02) & ~grow(him, 3), 13)
patch = (a - blur(a, 2.6))[int(120 * k):int(240 * k), int(190 * k):int(560 * k)]; grain = np.tile(np.concatenate([np.concatenate([patch, patch[:, ::-1]], 1), np.concatenate([patch[::-1], patch[::-1, ::-1]], 1)], 0), (H // (2 * patch.shape[0]) + 1, W // (2 * patch.shape[1]) + 1, 1))[:H, :W]
w = (band * (1 - np.clip(blur(him, .6)[..., 0] * 1.6, 0, 1)) * (n > .004) * ~grow(him, -1))[..., None]; out = a * (1 - w) + (fill + grain) * w
Image.fromarray(np.clip(out + .5, 0, 255).astype('uint8')).save(sys.argv[2], quality=95, subsampling=0); print('wall cleaned', im.size, f'{(w > .02).mean():.1%} of the picture repainted')
if len(sys.argv) > 3: np.savez_compressed(sys.argv[3], him=him, w=w[..., 0])
