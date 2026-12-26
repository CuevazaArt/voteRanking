"""Arma el arte de cada voto posible y lo deja en indexer/voteranking_indexer/arte_del_voto.json.

    python herramientas/arte/arma.py            # todas las piezas (tarda varios minutos)
    python herramientas/arte/arma.py go octopus # solo esos candidatos, y las enseña sin guardar
    python herramientas/arte/arma.py --guardar go octopus   # rehace solo esas y las cambia en el archivo

Cada pieza es texto ASCII de 38 letras de ancho: la frase "I voted for ...", el título del tema, banderines,
el retrato del candidato a la medida del espacio que deja ese voto y su lema del catálogo. El servidor le
agrega al final más banderines, si caben, y el sello con la temporada y la fecha (arte.py).
Qué reglas sigue y por qué: docs/ARTE_DEL_VOTO.md.
"""
import glob, json, re, sys, textwrap
from taller2 import *
from marco import marco
from a_mano import A_MANO

TOPE = 1024                 # la red rechaza un pago cuyas notas pasen de aquí
TIPO_VOTO = "voteRanking/v2"; TIPO_ARTE = "voteRanking/art/v1"
SELLO = 38                  # el renglón del sello, que pone el servidor
R_MAX, R_MIN = 22, 12
# Bytes que ocupan otras notas del mismo pago, además de la del voto y la del arte. Hoy solo la del QR
# en bits (arma_qr.py, docs/QR_DEL_VOTO.md); sin ella, cero.
EXTRA = 0
# Un retrato con menos renglones que estos solo se usa si no hay otra manera de que quepa.
FILAS_BUENAS = 17
# Cuántos renglones por debajo del primer retrato que cabe se siguen probando.
SALTO = 5
# Ajustes a mano por candidato: cuántas manchas de color se separan (K) o cuál es el fondo.
OVR = {'hanging-gardens-of-babylon': dict(K=4)}   # con menos manchas, las terrazas salen enteras
FUNDACION = REPO + '/indexer/voteranking_indexer/fundacion/'
SALIDA = REPO + '/indexer/voteranking_indexer/arte_del_voto.json'

def catalogo():
    """Los votos posibles de los catálogos fundadores, con el nombre, el título y el lema de cada cosa."""
    pares, nombres, titulos, lemas, categorias = [], {}, {}, {}, []
    for ruta in sorted(glob.glob(FUNDACION + '*.json')):
        data = json.load(open(ruta, encoding='utf-8'))
        for n in data['nodes']:
            nombres[n['slug']] = n['name']
            if n.get('description') and n['kind'] != 'category': lemas[n['slug']] = n['description']
            if n['kind'] == 'category': categorias.append(n['slug'])
        for t in data['topics']:
            titulos[t['slug']] = t['title']
            pares += [(t['slug'], c) for c in t.get('candidates', [])]
            if t.get('members_from') == 'categories': grande = t['slug']
    return pares + [(grande, c) for c in categorias], nombres, titulos, lemas

def nota_voto(t, c, mover): return len('{"t":"%s","c":"%s"%s}' % (t, c, ',"a":"m"' if mover else ''))
def libre(t, c, mover=True):
    """Bytes que le quedan al texto del arte junto al voto (cada nota: 2 de envoltura + tipo + datos)."""
    return TOPE - (2 + 2 + len(TIPO_VOTO) + 2 + nota_voto(t, c, mover)) - (2 + 2 + len(TIPO_ARTE) + 3) - EXTRA

def centra(r, ancho=COLS): return (' ' * ((ancho - len(r)) // 2) + r).rstrip()
def cabecera(nombre, titulo):
    L = textwrap.wrap('I voted for ' + ascii_de(nombre), COLS, break_long_words=False) + textwrap.wrap(ascii_de(titulo), COLS, break_long_words=False)
    return [centra(x) for x in L]
def banderines(n=COLS): return ('\\/' * COLS)[:n]
def lema_lineas(lema):
    return [centra(x) for x in textwrap.wrap(ascii_de(lema), COLS, break_long_words=False)] if lema else []

_dib, _cache = {}, {}
def retrato_de(slug, nombre, filas, puntos=False):
    k = (slug, filas, puntos)
    if k not in _cache and slug in A_MANO:
        _cache[k] = A_MANO[slug](filas, letras_de(nombre))
    if k not in _cache:
        if slug not in _dib:
            o = OVR.get(slug, {}); _dib[slug] = Dibujo(slug, nombre, K=o.get('K', 6), fondo=o.get('fondo'))
        r = _dib[slug].retrato(filas, puntos=puntos)
        while r and not r[0].strip(): r = r[1:]
        while r and not r[-1].strip(): r = r[:-1]
        _cache[k] = r
    return _cache[k]

def aclara(renglones, desde):
    """El fondo de puntos, ralo: de cada tramo de puntos quedan sus orillas y uno de cada cuatro, en tresbolillo.
    Pesa lo mismo (los espacios también cuentan) y deja ver mejor la figura. `desde`: en qué renglón de la pieza empieza."""
    out = []
    for j, r in enumerate(renglones, desde):
        r = list(r)
        for m in re.finditer(r'\.{3,}', ''.join(r)):
            for i in range(m.start() + 1, m.end() - 1):
                if (i + 2 * j) % 4: r[i] = ' '
        out.append(''.join(r))
    return out

def arma(t, c, nombre, titulo, lema=''):
    """La pieza de un voto. Con dibujo propio: la combinación que más llena con calidad (primero el lema del
    candidato, luego más renglones de retrato, luego los banderines; el fondo de puntos solo entra cuando el
    dibujo tiene poco trazo). Sin dibujo propio: su nombre en letras grandes dentro de un marco."""
    cab = cabecera(nombre, titulo); tope = libre(t, c, True) - (SELLO + 1); lem = lema_lineas(lema)
    if not tiene_dibujo(c):
        for con_l in ((True, False) if lem else (False,)):
            resto = cab + (lem if con_l else [])
            for filas in range(26, 8, -1):
                if sum(len(x) + 1 for x in resto) + filas * (COLS + 1) - 1 > tope: continue
                r = marco(nombre, filas)
                if r is None: break
                return '\n'.join(cab + r[0] + (lem if con_l else []))
        raise ValueError('no cabe el marco de ' + t + '/' + c)
    mejor = None; primero = None
    for filas in range(R_MAX, R_MIN - 1, -1):
        if primero is not None and filas < primero - SALTO: break
        for puntos in ((False,) if c in A_MANO else (False, True)):
            r = retrato_de(c, nombre, filas, puntos)
            for con_l in ((True, False) if lem else (False,)):
                for g in (2, 1, 0):
                    # g = 2 reserva lugar para los banderines de abajo, que pone el servidor.
                    arriba = cab + ([banderines()] if g else [])
                    lineas = arriba + (aclara(r, len(arriba)) if puntos else r) + (lem if con_l else [])
                    largo = len('\n'.join(lineas)) + (COLS + 1 if g == 2 else 0)
                    if largo > tope: continue
                    if primero is None: primero = filas
                    nota = largo + (250 if con_l else 0) - (70 if puntos else 0) - (25 if g == 2 else 0) - (2000 if filas < FILAS_BUENAS else 0)
                    if mejor is None or nota > mejor[0]: mejor = (nota, '\n'.join(lineas))
    if mejor is None: raise ValueError('no cabe ' + t + '/' + c)
    return mejor[1]

if __name__ == '__main__':
    pares, nombres, titulos, lemas = catalogo()
    guardar = '--guardar' in sys.argv; solo = [a for a in sys.argv[1:] if a != '--guardar']; piezas = {}
    for n, (t, c) in enumerate(pares):
        if solo and c not in solo: continue
        piezas[t + '/' + c] = arma(t, c, nombres[c], titulos[t], lemas.get(c, ''))
        if solo: print(piezas[t + '/' + c], '\n')
        elif n % 40 == 0: print(n, 'de', len(pares), file=sys.stderr, flush=True)
    for k, v in piezas.items():
        L = v.split('\n')
        assert all(x == x.rstrip() and len(x) <= COLS for x in L) and L[0].strip() and L[-1].strip(), k
        assert all(32 <= ord(ch) < 127 for x in L for ch in x), k
    if solo and guardar:
        hecho = json.load(open(SALIDA)); hecho['pieces'].update(piezas); hecho['pieces'] = dict(sorted(hecho['pieces'].items()))
        json.dump(hecho, open(SALIDA, 'w'), ensure_ascii=True, indent=0)
        print('cambiadas en el archivo:', ', '.join(piezas))
    if not solo:
        hecho = {"v": 1, "width": COLS,
                 "about": "The art written with each vote (docs/ARTE_DEL_VOTO.md). Made by herramientas/arte from the site's own drawings and catalog texts. Key: topic/candidate.",
                 "pieces": dict(sorted(piezas.items()))}
        json.dump(hecho, open(SALIDA, 'w'), ensure_ascii=True, indent=0)
        b = [len(v) + SELLO + 1 for v in piezas.values()]; l = [libre(*k.split('/')) for k in piezas]
        print(len(piezas), 'piezas; llenan al menos %.1f%% y en promedio %.1f%%' % (min(x / y for x, y in zip(b, l)) * 100, sum(x / y for x, y in zip(b, l)) / len(b) * 100))
