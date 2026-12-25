"""Turns the supplied logo into the two maps the film needs to show it as real metal: which way each point of the surface faces,
and how bright the artwork's own silver is there. Every outline is the artwork's; nothing is redrawn."""
import sys, numpy as np, cv2
from PIL import Image
from scipy import ndimage as nd
src, out = sys.argv[1], sys.argv[2]
BEV = float(sys.argv[3]) if len(sys.argv) > 3 else 3.4                 # width of the polished edge, in pixels of the 1080-pixel artwork
im = np.asarray(Image.open(src)).astype(np.float32); a = im[..., 3] / 255
ys, xs = np.where(a > 0.5); P = 9; x0, y0, x1, y1 = xs.min() - P, ys.min() - P, xs.max() + 1 + P, ys.max() + 1 + P
a, rgb = a[y0:y1, x0:x1], im[y0:y1, x0:x1, :3]; h, w = a.shape; K, OUT = 8, 4
big = cv2.GaussianBlur(cv2.resize(a, None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC), (0, 0), K * 0.40); ins = big > 0.5
d = (nd.distance_transform_edt(ins) - nd.distance_transform_edt(~ins)).astype(np.float32) / K          # distance to the nearest edge, plus inside
s = cv2.GaussianBlur(d, (0, 0), K * 0.30); gy, gx = np.gradient(s); n = np.hypot(gx, gy) + 1e-6; gx, gy = gx / n, gy / n
half = np.minimum(nd.maximum_filter(np.where(ins, d, 0), size=int(K * BEV * 2) | 1), BEV)                # hairlines get a narrower edge than thick strokes
k = np.clip(1 - np.clip(d, 0, None) / np.maximum(half, 0.6), 0, 1); k = k ** 0.8 * 0.80                   # 0 on the flat face, 0.8 at the very edge (about 53 degrees)
nx, ny = -gx * k, -gy * k                                                                                # image axes: y down
def small(q): return cv2.resize(q.astype(np.float32), (w * OUT, h * OUT), interpolation=cv2.INTER_AREA)
c = small(ins.astype(np.float32)); nx, ny = small(nx * ins) / np.maximum(c, 1e-3), small(ny * ins) / np.maximum(c, 1e-3)
lum = rgb.max(2); solid = a > 0.9; _, (iy, ix) = nd.distance_transform_edt(~solid, return_indices=True); lum = cv2.resize(lum[iy, ix], (w * OUT, h * OUT), interpolation=cv2.INTER_CUBIC)
dist = small(np.clip(d, -8, 8))
u8 = lambda q: np.clip(q * 255 + 0.5, 0, 255).astype(np.uint8)
Image.fromarray(np.dstack([u8(nx * .5 + .5), u8(ny * .5 + .5), u8(c)])).save(out + '/logo-shape.webp', lossless=True, quality=100, method=6)
Image.fromarray(np.dstack([u8(lum / 255), u8(dist / 16 + .5), u8(lum * 0)])).save(out + '/logo-silver.webp', quality=92, method=6)
print('art box', w, h, '-> maps', w * OUT, h * OUT, '| margin', P, '| silver, darkest to brightest', lum[c > .9].min().round(), lum[c > .9].max().round(), 'average', lum[c > .9].mean().round())
