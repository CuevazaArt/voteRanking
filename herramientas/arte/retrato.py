"""Retrato por manchas: cada mancha de color del dibujo recibe un tono propio, elegido para que
dos manchas vecinas nunca se confundan; las orillas se dibujan con la letra cuya forma calza mejor."""
from letras import *
from itertools import product

CW, CH = 10, 20

def manchas(im, K=7, minimo=.004):
    a = np.asarray(im, float); rgb = a[..., :3]; alfa = a[..., 3]
    H, W = alfa.shape
    dentro = alfa > 128
    px = rgb[dentro]
    q = (px // 6).astype(int)
    u, inv, c = np.unique(q, axis=0, return_inverse=True, return_counts=True)
    L = oklab(u * 6 + 3.0); w = c.astype(float) ** .75
    o = np.argsort(-c); cen = [L[o[0]]]
    for _ in range(K - 1):
        d = np.min([((L - z) ** 2).sum(1) for z in cen], axis=0); cen.append(L[np.argmax(d * w)])
    cen = np.array(cen)
    for _ in range(25):
        z = ((L[:, None] - cen[None]) ** 2).sum(2).argmin(1)
        for k in range(len(cen)):
            m = z == k
            if m.any(): cen[k] = (L[m] * c[m, None]).sum(0) / c[m].sum()
    z = ((L[:, None] - cen[None]) ** 2).sum(2).argmin(1)
    lab = np.full((H, W), -1); lab[dentro] = z[inv.reshape(-1)]
    # funde las manchas mínimas con la más parecida
    area = np.array([(lab == k).sum() for k in range(len(cen))]) / max(1, dentro.sum())
    vivos = [k for k in range(len(cen)) if area[k] >= minimo]
    for k in range(len(cen)):
        if k not in vivos:
            j = min(vivos, key=lambda v: ((cen[k] - cen[v]) ** 2).sum()); lab[lab == k] = j
    mapa = {k: n for n, k in enumerate(vivos)}
    lab2 = np.full_like(lab, -1)
    for k, n in mapa.items(): lab2[lab == k] = n
    return lab2, cen[vivos]

def fondo_idx(lab):
    H, W = lab.shape
    y, x = np.mgrid[:H, :W]
    r = np.maximum(np.abs(x - W / 2) / (W / 2), np.abs(y - H / 2) / (H / 2))
    rr = np.hypot((x - W / 2) / (W / 2), (y - H / 2) / (H / 2))
    m = (lab >= 0) & ((rr > .84) | (r > .9))
    if m.sum() < 30: m = lab >= 0
    v, c = np.unique(lab[m], return_counts=True)
    return int(v[c.argmax()])

def tonos(lab, cen, T=5, alfa=.6):
    K = len(cen); bg = fondo_idx(lab)
    B = np.zeros((K, K))
    for A, Bb in ((lab[:, 1:], lab[:, :-1]), (lab[1:], lab[:-1])):
        m = (A != Bb) & (A >= 0) & (Bb >= 0)
        np.add.at(B, (A[m], Bb[m]), 1)
    B = B + B.T
    dE = np.sqrt(((cen[:, None] - cen[None]) ** 2).sum(2))
    Wt = B * np.clip(dE / .12, .25, 1.0)
    area = np.array([(lab == k).sum() for k in range(K)], float); area /= area.sum()
    dbg = dE[bg]; orden = np.argsort(dbg); rango = np.empty(K); rango[orden] = np.arange(K) / max(1, K - 1)
    previo = .5 * rango + .5 * np.clip(dbg / max(.2, dbg.max()), 0, 1)
    otros = [k for k in range(K) if k != bg]
    mejor, mt = -1e9, None
    f = np.array([0, .75, 1, 1, 1, 1, 1, 1])
    for combo in product(range(1, T), repeat=len(otros)):
        t = np.zeros(K, int); t[otros] = combo
        dif = np.abs(t[:, None] - t[None])
        s = (Wt * f[dif]).sum() / max(1e-9, Wt.sum()) - alfa * (area * np.abs(t / (T - 1) - previo)).sum()
        if s > mejor: mejor, mt = s, t.copy()
    return mt, bg

def retrato(slug, cols=38, filas=19, caja=CAJA, K=7, T=5, rampa=" .:o@", nombre=None, pureza=.8, forma=1.0, tono=1.0):
    im = raster(slug, cols * CW, caja).resize((cols * CW, filas * CH), Image.LANCZOS)
    lab, cen = manchas(im, K)
    t, bg = tonos(lab, cen, T)
    G = glifos(ASCII, CW, CH); dens = G.mean((1, 2)); Gb = bl(G, 2)
    dr = np.array([dens[ASCII.index(c)] for c in rampa]); dr[-1] = max(dr[-1], .36)
    nivel = np.where(lab >= 0, t[np.clip(lab, 0, None)], 0)
    obj = dr[nivel]
    R = []; k = 0
    for j in range(filas):
        s = ''
        for i in range(cols):
            cel = nivel[j * CH:(j + 1) * CH, i * CW:(i + 1) * CW]
            v, c = np.unique(cel, return_counts=True)
            if c.max() / cel.size >= pureza:
                n = int(v[c.argmax()])
                if nombre and n == T - 1:
                    s += nombre[k % len(nombre)]; k += 1
                else: s += rampa[n]
            else:
                q = obj[j * CH:(j + 1) * CH, i * CW:(i + 1) * CW]
                e = forma * ((Gb - bl(q[None], 2)) ** 2).mean((1, 2)) + tono * (dens - q.mean()) ** 2
                s += ASCII[int(e.argmin())]
        R.append(s.rstrip())
    return R
