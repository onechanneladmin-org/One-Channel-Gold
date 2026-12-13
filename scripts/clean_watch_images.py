"""Paint out made-up dial writing, whiten the background, square-crop to 1200 px."""
import os, cv2, numpy as np
OUT = 'D:/One-Channel-Gold/scripts/watch-images'; os.makedirs(OUT, exist_ok=True)
# boxes: (x0,y0,x1,y1, polarity 'd' dark text / 'l' light text)
# keep: line segments ((x0,y0),(x1,y1),width) never painted (hands)
# crop: (cx, cy, side); protect: (cx, cy, r) never whitened (the watch head)
S = {
 '001': dict(boxes=[(436,706,646,752,'d'),(444,1104,476,1125,'d'),(508,1109,566,1132,'d'),(598,1099,634,1123,'d')],
             crop=(538,860,1060), protect=(538,840,330)),
 '002': dict(boxes=[(450,816,608,867,'d')], crop=(535,930,1060), protect=(530,945,340)),
 '003': dict(boxes=[(486,868,590,898,'d'),(486,1034,584,1047,'d')], crop=(545,935,760), protect=(545,930,175)),
 '004': dict(boxes=[(632,909,683,927,'d'),(632,990,681,1003,'d')], crop=(545,955,860), protect=(660,960,90)),
 '005': dict(boxes=[(466,770,598,798,'l'),(424,814,642,864,'l'),(442,1191,512,1218,'l'),(549,1191,625,1218,'l')],
             keep=[((530,640),(530,1010),8)], crop=(535,935,1060), protect=(530,935,340)),
 '006': dict(boxes=[(484,792,632,852,'d')], crop=(520,940,1060), protect=(520,940,330)),
 '007': dict(boxes=[(452,794,600,828,'l'),(392,830,644,866,'l'),(400,1203,648,1230,'l')],
             keep=[((520,940),(649,767),12),((520,940),(754,787),16)], crop=(535,935,1060), protect=(535,935,345)),
 '008': dict(boxes=[(468,834,588,873,'d'),(656,909,701,946,'d'),(486,1083,516,1102,'d'),(541,1083,570,1102,'d')],
             crop=(545,935,900), protect=(545,935,250), lo=110),
 '009': dict(boxes=[(222,783,265,822,'d'),(195,974,230,1017,'d'),(622,672,674,706,'d'),(675,729,741,768,'d'),
                    (768,1089,816,1133,'d'),(297,1178,447,1248,'d'),(586,1183,723,1240,'d'),(435,654,483,680,'d')],
             crop=(520,960,1060), protect=(500,950,390)),
 '010': dict(boxes=[(512,1066,557,1080,'d')], crop=(555,890,960), protect=(555,960,150)),
}
def seg_mask(shape, keep):
    m = np.zeros(shape, np.uint8)
    for p, q, w in keep: cv2.line(m, p, q, 255, w)
    return m
for k, cfg in S.items():
    im = cv2.imread(f'raw/OG-WT-{k}.jpg'); h, w = im.shape[:2]
    lum = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
    mask = np.zeros((h, w), np.uint8)
    for x0, y0, x1, y1, pol in cfg['boxes']:
        pad = 25; X0, Y0, X1, Y1 = max(x0-pad,0), max(y0-pad,0), min(x1+pad,w), min(y1+pad,h)
        patch = lum[Y0:Y1, X0:X1].astype(np.uint8); ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))
        bg = cv2.morphologyEx(patch, cv2.MORPH_CLOSE if pol == 'd' else cv2.MORPH_OPEN, ker).astype(np.float32)
        d = lum[Y0:Y1, X0:X1] - bg
        m = ((d < -16) if pol == 'd' else (d > 16)).astype(np.uint8) * 255
        box = np.zeros_like(m); box[y0-Y0:y1-Y0, x0-X0:x1-X0] = 255
        mask[Y0:Y1, X0:X1] |= m & box
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8))
    if cfg.get('keep'): mask[seg_mask((h, w), cfg['keep']) > 0] = 0
    im = cv2.inpaint(im, mask, 6, cv2.INPAINT_TELEA)
    # whiten background: scale by border colour, then push bright neutral pixels outside the head to white
    a = im.astype(np.float32)
    border = np.concatenate([a[:20].reshape(-1,3), a[-20:].reshape(-1,3), a[:, :20].reshape(-1,3), a[:, -20:].reshape(-1,3)])
    bgc = np.percentile(border, 70, axis=0); a = np.clip(a * (250.0 / np.maximum(bgc, 1)), 0, 255)
    LO = cfg.get('lo', 175)
    mn = a.min(2); sat = a.max(2) - mn
    wgt = np.clip((mn - LO) / 50.0, 0, 1) * np.clip((26 - sat) / 12.0, 0, 1)
    pm = np.zeros((h, w), np.uint8); cx, cy, r = cfg['protect']; cv2.circle(pm, (cx, cy), r, 255, -1)
    pm = cv2.GaussianBlur(pm, (41, 41), 0).astype(np.float32) / 255.0
    wgt = cv2.GaussianBlur(wgt * (1 - pm), (9, 9), 0)[..., None]
    a = a * (1 - wgt) + 255 * wgt
    cx, cy, side = cfg['crop']; L, T = cx - side // 2, cy - side // 2
    can = np.full((side, side, 3), 255, np.float32)
    sx0, sy0, sx1, sy1 = max(L, 0), max(T, 0), min(L + side, w), min(T + side, h)
    can[sy0-T:sy1-T, sx0-L:sx1-L] = a[sy0:sy1, sx0:sx1]
    out = cv2.resize(can.astype(np.uint8), (1200, 1200), interpolation=cv2.INTER_LANCZOS4)
    cv2.imwrite(f'{OUT}/OG-WT-{k}.jpg', out, [cv2.IMWRITE_JPEG_QUALITY, 90])
    cv2.imwrite(f'mask_{k}.png', mask)
# contact sheet
tiles = [cv2.resize(cv2.imread(f'{OUT}/OG-WT-{k}.jpg'), (480, 480)) for k in S]
rows = [np.hstack(tiles[i:i+5]) for i in (0, 5)]
cv2.imwrite('watch_sheet.jpg', np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 85])
print('done')
