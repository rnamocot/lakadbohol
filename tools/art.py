# tools/.venv/Scripts/python tools/art.py : turns the pictures from art.mjs and shots.mjs into the files the loading and travel screens use
from PIL import Image
import glob, os
O = 'public/data/art/'; os.makedirs(O, exist_ok=True); t = 0
def put(im, name, w, q):
    global t; h = round(im.height * w / im.width); im.resize((w, h), Image.LANCZOS).save(O + name + '.webp', quality=q, method=6); t += os.path.getsize(O + name + '.webp')
for f in glob.glob('tools/raw/art/*.png'):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGB'); put(im, n, 1920, 72); w = im.height * 3 // 4; c = {'hills': .55, 'beach': .4, 'church': .42, 'moto': .46, 'fly': .62, 'home': .55}.get(n, .5) * im.width
    x = int(min(max(c - w / 2, 0), im.width - w)); put(im.crop((x, 0, x + w, im.height)), n + '_p', 810, 70)
for f in glob.glob('tools/raw/s/shot_*.png'):
    im = Image.open(f).convert('RGB')
    if im.width == 1280: put(im, 'p_' + os.path.basename(f)[5:-4], 1280, 66)
print(len(os.listdir(O)), 'files', t // 1024, 'KB')
