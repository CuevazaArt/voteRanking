"""Taller del arte del voto: de cada dibujo propio del sitio a un retrato en letras.

Reglas del retrato:
- Solo ASCII imprimible, 38 letras de ancho como mucho (lo que cabe en un renglón de Xaman).
- Cada mancha de color del dibujo lleva una textura propia. La mancha principal se escribe
  con las letras del nombre del candidato; en todo el retrato no hay otras letras.
- Las orillas se dibujan con el signo cuya forma calza mejor (con la letra que usa Xaman).
"""
from retrato import *
import math, unicodedata

COLS = 38
SIMB = " .,:;'\"`^~-_=+*<>()[]{}|/\\!?#%&@$"
RELLENOS = ['.', ':', '+', '=', '*', '#', '@']
_G = glifos(ASCII, CW, CH); _DENS = _G.mean((1, 2)); _GB = bl(_G, 2)
_IS = np.array([ASCII.index(c) for c in SIMB])
D_NOMBRE = .33

def dens(c): return float(_DENS[ASCII.index(c)])

def ascii_de(texto):
    """El nombre en ASCII: sin acentos, comillas rectas."""
    t = texto.replace('“', '"').replace('”', '"').replace('‘', "'").replace('’', "'").replace('π', 'pi').replace('φ', 'phi').replace('∞', 'infinity')
    t = unicodedata.normalize('NFKD', t)
    return ''.join(ch for ch in t if 32 <= ord(ch) < 127)

def letras_de(nombre):
    t = ascii_de(nombre).upper()
    for art in ('THE ', 'A ', 'AN '):
        if t.startswith(art) and len(t) > len(art) + 2: t = t[len(art):]
    t = t.split(',')[0].split('(')[0]
    return ''.join(ch for ch in t if ch.isalnum() or ch in '+#') or 'VOTE'

def tiene_dibujo(slug): return os.path.exists(CAND + slug + '.svg')

def raster_svg(svg, W, H, caja):
    svg = re.sub(r'viewBox="[^"]+"', 'viewBox="%s %s %s %s"' % tuple(caja), svg, count=1)
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=W, output_height=H)
    return Image.open(io.BytesIO(png)).convert('RGBA')

def caja_de(filas, cols=COLS, centro=(120, 110), lado=172, cerca=.95):
    """La parte de la escena redonda que llena una rejilla de cols x filas (cada celda mide 1 x 2)."""
    w = min(lado * cerca, lado * cols / (2 * filas)); h = w * 2 * filas / cols
    return tuple(round(v, 2) for v in (centro[0] - w / 2, centro[1] - h / 2, w, h))

def svg_de(slug): return svg_sin_marco(slug)
