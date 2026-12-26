"""Del dibujo a letras: tinta = cuánto se aparta cada punto del fondo de la escena, más contornos entre manchas.
Cada carácter se elige por su forma (dónde tiene tinta) con la letra que usa Xaman."""
from base import *

ASCII = ''.join(chr(c) for c in range(32, 127))

def oklab(rgb):
    c = np.asarray(rgb, float) / 255
    c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    M = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
    l = np.cbrt(c @ M.T)
    N = np.array([[.2104542553, .793617785, -.0040720468], [1.9779984951, -2.428592205, .4505937099], [.0259040371, .7827717662, -.8086757660]])
    return l @ N.T

def fondo_de(rgb, alfa):
    """El color de fondo: el más común en el anillo exterior de la escena redonda."""
    H, W = alfa.shape
    y, x = np.mgrid[:H, :W]
    r = np.hypot(x - W / 2, y - H / 2) / (W / 2)
    m = (r > .86) & (r < .97) & (alfa > 200)
    if m.sum() < 50: m = alfa > 200
    q = (rgb[m] // 8).astype(int)
    u, c = np.unique(q, axis=0, return_counts=True)
    return u[c.argmax()] * 8 + 4

def tinta(slug, S=480, caja=CAJA, gamma=.8, borde=.0, fondo=None):
    im = raster(slug, S, caja)
    a = np.asarray(im, float); rgb = a[..., :3]; alfa = a[..., 3]
    bg = fondo_de(rgb, alfa) if fondo is None else np.array(fondo)
    L = oklab(rgb); d = np.sqrt(((L - oklab(bg)) ** 2).sum(-1))
    d = np.clip(d / max(.25, np.quantile(d[alfa > 200], .98)), 0, 1) ** gamma
    d[alfa < 128] = 0
    return d, rgb, alfa

def contornos(rgb, alfa, ancho=2):
    """1 donde dos manchas de color distinto se tocan."""
    L = oklab(rgb)
    gx = np.sqrt(((L[:, 2:] - L[:, :-2]) ** 2).sum(-1)); gy = np.sqrt(((L[2:] - L[:-2]) ** 2).sum(-1))
    e = np.zeros(alfa.shape); e[:, 1:-1] = gx; e[1:-1] = np.maximum(e[1:-1], gy)
    e = (e > .06).astype(float)
    im = Image.fromarray((e * 255).astype('uint8'))
    from PIL import ImageFilter
    if ancho > 1: im = im.filter(ImageFilter.MaxFilter(ancho * 2 - 1))
    return np.asarray(im, float) / 255

def bl(A, n=1):
    for _ in range(n):
        A = (A + np.roll(A, 1, -1) + np.roll(A, -1, -1) + np.roll(A, 1, -2) + np.roll(A, -1, -2)) / 5
    return A

def a_letras(t, cols, filas, chars=ASCII, tono=1.0, forma=1.0, maximo=None, cw=10, ch=20, suav=2):
    """t: tinta 0..1 (1 = lleno). Devuelve renglones de letras."""
    G = glifos(chars, cw, ch)
    dens = G.mean((1, 2))
    maximo = maximo or float(np.quantile(dens, .97))
    a = np.asarray(Image.fromarray((np.clip(t, 0, 1) * 255).astype('uint8')).resize((cols * cw, filas * ch), Image.LANCZOS), float) / 255 * maximo
    Gb = bl(G, suav); R = []
    for j in range(filas):
        s = ''
        for i in range(cols):
            q = a[j * ch:(j + 1) * ch, i * cw:(i + 1) * cw]
            e = forma * ((Gb - bl(q[None], suav)) ** 2).mean((1, 2)) + tono * (dens - q.mean()) ** 2
            s += chars[int(e.argmin())]
        R.append(s.rstrip())
    return R
