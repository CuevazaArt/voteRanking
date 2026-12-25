"""Taller del arte del voto (rápido): las manchas y sus texturas se deciden una vez por dibujo."""
from taller import *
from taller import _G, _GB, _DENS, _IS

class Dibujo:
    def __init__(self, slug, nombre, K=6, fondo=None):
        self.slug, self.nombre = slug, nombre
        self.svg = svg_de(slug); self.K = K
        ref = raster_svg(self.svg, 380, 380, (34, 24, 172, 172))
        lab, self.cen = manchas(ref, self.K)
        self.tex, self.bg, self.main = asigna2(lab, self.cen, fondo)
        self.d_tex = np.array([D_NOMBRE if t == 'N' else dens(t) for t in self.tex])
        self.letras = letras_de(nombre)

    def caja(self, filas): return caja_de(filas)

    def retrato(self, filas, cols=COLS, pureza=.72, pureza_nombre=.5, con_color=False, caja=None, puntos=False):
        """puntos: el fondo de la escena redonda se llena de puntos (para dibujos con poco trazo)."""
        im = raster_svg(self.svg, cols * CW, filas * CH, caja or self.caja(filas))
        a = np.asarray(im, float); L = oklab(a[..., :3])
        lab = ((L[:, :, None] - self.cen[None, None]) ** 2).sum(-1).argmin(-1); lab[a[..., 3] < 128] = -1
        tex = list(self.tex); d_tex = self.d_tex.copy()
        if puntos: tex[self.bg] = '.'; d_tex[self.bg] = dens('.')
        obj = np.where(lab >= 0, d_tex[np.clip(lab, 0, None)], 0.0)
        R = []; k = 0
        for j in range(filas):
            s = ''
            for i in range(cols):
                cel = lab[j * CH:(j + 1) * CH, i * CW:(i + 1) * CW]
                v, c = np.unique(cel, return_counts=True); n = int(v[c.argmax()]); p = c.max() / cel.size
                if n >= 0 and tex[n] == 'N' and p >= pureza_nombre:
                    s += self.letras[k % len(self.letras)]; k += 1
                elif p >= pureza:
                    s += ' ' if n < 0 else tex[n]
                else:
                    q = obj[j * CH:(j + 1) * CH, i * CW:(i + 1) * CW]
                    e = ((_GB[_IS] - bl(q[None], 2)) ** 2).mean((1, 2)) + 1.2 * (_DENS[_IS] - q.mean()) ** 2
                    s += SIMB[int(e.argmin())]
            R.append(s.rstrip())
        if con_color: return R, np.asarray(im.convert('RGB').resize((cols, filas), Image.BOX))
        return R

def asigna2(lab, cen, fondo=None):
    """Como asigna(), con todas las combinaciones probadas de un golpe."""
    K = len(cen)
    bg = fondo_idx(lab) if fondo is None else int(((cen - oklab(np.array(fondo, float))) ** 2).sum(1).argmin())
    H, W = lab.shape; y, x = np.mgrid[:H, :W]
    peso = np.exp(-(((x - W / 2) / (W * .42)) ** 2 + ((y - H / 2) / (H * .42)) ** 2))
    area = np.array([(lab == k).sum() for k in range(K)], float) / max(1, (lab >= 0).sum())
    centro = np.array([peso[lab == k].sum() for k in range(K)]); centro /= max(1e-9, centro.sum())
    dE = np.sqrt(((cen[:, None] - cen[None]) ** 2).sum(2)); dbg = dE[bg]
    otros = [k for k in range(K) if k != bg]
    cand = [k for k in otros if area[k] >= .07 and dbg[k] > .08]
    main = max(cand, key=lambda k: centro[k] * (.5 + dbg[k])) if cand else None
    B = np.zeros((K, K))
    for A, Bb in ((lab[:, 1:], lab[:, :-1]), (lab[1:], lab[:-1])):
        m = (A != Bb) & (A >= 0) & (Bb >= 0); np.add.at(B, (A[m], Bb[m]), 1)
    B = B + B.T; Wt = B * np.clip(dE / .1, .2, 1.0); Wt = Wt / max(1e-9, Wt.sum())
    libres = [k for k in otros if k != main]
    tex = [None] * K; tex[bg] = ' '
    if main is not None: tex[main] = 'N'
    if libres:
        opciones = [' '] + RELLENOS; d_op = np.array([dens(c) for c in opciones])
        C = np.array(list(product(range(len(opciones)), repeat=len(libres))))
        # texturas sin repetir (el vacío sí se puede repetir)
        ok = np.ones(len(C), bool)
        for a_ in range(len(libres)):
            for b_ in range(a_ + 1, len(libres)): ok &= (C[:, a_] != C[:, b_]) | (C[:, a_] == 0)
        C = C[ok]
        d = np.zeros((len(C), K))
        if main is not None: d[:, main] = D_NOMBRE
        d[:, libres] = d_op[C]
        lejos = dbg / max(1e-9, dbg.max()); previo = .04 + .36 * lejos
        s = (Wt[None] * np.minimum(1, np.abs(d[:, :, None] - d[:, None, :]) / .12)).sum((1, 2)) - 2.2 * (area[None] * np.abs(d - previo[None])).sum(1) / .4
        s -= 1.5 * ((C == 0) * (area[libres] * (dbg[libres] > .1))[None]).sum(1)
        mt = C[int(s.argmax())]
        for k, c in zip(libres, mt): tex[k] = opciones[c]
    return tex, bg, main
