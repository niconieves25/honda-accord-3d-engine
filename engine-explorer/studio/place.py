# Turns the 360-degree photograph into the one picture the live page needs: backdrop, road and reflections.
#   Blender -b -P studio/place.py -- crosswalk_8k.hdr out.png [width]
# Light L is stored as sqrt(L / (1 + L)), so eight bits hold everything but the sun, which is printed as a lamp.
# Source: "Crosswalk", Poly Haven, CC0. https://polyhaven.com/a/crosswalk
import bpy, sys, math, numpy as np
hdr, out, W = (sys.argv[sys.argv.index('--') + 1:] + ['4096'])[:3]; W = int(W)
img = bpy.data.images.load(hdr); w, h = img.size; px = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(px); L = px.reshape(h, w, 4)[:, :, :3].astype(np.float64)
el = (np.arange(h) + .5) / h * math.pi - math.pi / 2; dw = (2 * math.pi / w) * (math.pi / h) * np.cos(el)[:, None, None]
CAP = 14.; sun = np.maximum(L - CAP, 0); E = (sun * dw).sum((0, 1)); m = sun.sum(2) * dw[:, :, 0]; print('LAMP', E, 'u', (m.sum(0) * (np.arange(w) + .5)).sum() / m.sum() / w, 'elevation', math.degrees((m.sum(1) * el).sum() / m.sum()))
L = np.minimum(L, CAP); up = np.sin(el)[:, None, None]; print('SKYLIGHT on the road', (L * dw * np.maximum(up, 0)).sum((0, 1))); print('ROAD', L[int(h * .28):int(h * .36), :].mean((0, 1)), np.median(L[int(h * .28):int(h * .36), :], (0, 1)))
k = w // W; L = L[:h // k * k, :W * k].reshape(h // k, k, W, k, 3).mean((1, 3)); v = np.sqrt(L / (1 + L))
o = bpy.data.images.new('o', W, h // k); o.colorspace_settings.name = 'Non-Color'; o.pixels.foreach_set(np.concatenate([v, np.ones(v.shape[:2] + (1,))], 2).astype(np.float32).ravel()); o.filepath_raw = out; o.file_format = 'PNG'; o.save()
