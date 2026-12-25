"""Base del taller: dibuja el SVG propio de un candidato (sin la hoja que lo enmarca) y prepara las letras."""
import io, re, json, os
import numpy as np
from PIL import Image, ImageFont, ImageDraw
import cairosvg

REPO = os.environ.get('VR_REPO') or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CAND = REPO + '/frontend/public/candidates/'
# La letra con la que se miden las formas. Xaman enseña las notas con Ubuntu Mono Bold: con ella se armaron
# las piezas publicadas. ARTE_LETRA dice dónde está; si no, se busca en los lugares de siempre.
_LETRAS = [os.environ.get('ARTE_LETRA'), '/usr/share/fonts/truetype/ubuntu/UbuntuMono-B.ttf', '/usr/share/fonts/truetype/ubuntu/UbuntuMono-Bold.ttf',
           '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf']
FONT = next((p for p in _LETRAS if p and os.path.exists(p)), None)
if FONT is None: raise SystemExit('Falta una letra de ancho fijo: pon su ruta en ARTE_LETRA (de preferencia Ubuntu Mono Bold).')
MARCO = re.compile(r'<path fill="#[0-9a-f]+" fill-rule="evenodd" d="M10 18Q10 8.*?/>', re.S)
CAJA = (34, 24, 172, 172)  # la escena redonda: centro (120,110), radio 86

def svg_sin_marco(slug):
    return MARCO.sub('', open(CAND + slug + '.svg').read())

def raster(slug, S=480, caja=CAJA, marco=False):
    svg = open(CAND + slug + '.svg').read() if marco else svg_sin_marco(slug)
    svg = re.sub(r'viewBox="[^"]+"', 'viewBox="%s %s %s %s"' % tuple(caja), svg, count=1)
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=S, output_height=int(S * caja[3] / caja[2]))
    return Image.open(io.BytesIO(png)).convert('RGBA')

def glifos(chars, cw=10, ch=20, size=20):
    """Mapa de tinta (0..1) de cada carácter en su celda cw x ch, con la letra de Xaman."""
    ft = ImageFont.truetype(FONT, size * 4)
    asc, desc = ft.getmetrics()
    G = []
    for c in chars:
        im = Image.new('L', (cw * 4, ch * 4), 0)
        ImageDraw.Draw(im).text((0, 0), c, font=ft, fill=255)
        G.append(np.asarray(im.resize((cw, ch), Image.BOX), float) / 255)
    return np.array(G)

def pinta(renglones, escala=2, fg=(255, 245, 230), bg=(8, 8, 12), size=14, margen=10, color=None):
    """Dibuja el texto como lo enseña Xaman: Ubuntu Mono Bold, celda de 0.5 x 1.0 em."""
    ft = ImageFont.truetype(FONT, size * escala)
    cw, ch = size * escala // 2, size * escala
    W = max(len(r) for r in renglones); H = len(renglones)
    im = Image.new('RGB', (W * cw + 2 * margen, H * ch + 2 * margen), bg)
    d = ImageDraw.Draw(im)
    for j, r in enumerate(renglones):
        for i, c in enumerate(r):
            if c != ' ':
                d.text((margen + i * cw, margen + j * ch), c, font=ft, fill=(color[j][i] if color else fg))
    return im
