"""Arma las piezas de la prueba del QR (docs/QR_DEL_VOTO.md) y las deja en
indexer/voteranking_indexer/arte_del_voto_qr.json.

    pip install numpy pillow cairosvg qrcode       # solo en la máquina de quien arma las piezas
    python herramientas/arte/arma_qr.py                  # todas las piezas de las dos formas (varios minutos)
    python herramientas/arte/arma_qr.py octopus go       # enseña las de esos candidatos, sin guardar

Cada voto posible tiene dos piezas, una por forma de escribir el QR hacia la web:

- `letters`: el QR va dibujado con medios bloques dentro del texto del arte, a la derecha de un retrato
  chico. El texto deja de ser ASCII: viaja en una nota `voteRanking/art/v2`.
- `bits`: el QR va aparte, en una nota `voteRanking/qr/v1` de 56 bytes, y el arte es el de siempre
  (`voteRanking/art/v1`), rehecho al espacio que le queda.

El servidor les agrega el sello y, si caben, más banderines (qr_del_voto.py).
"""
import json, sys, textwrap
import arma as A
import qr as Q
from taller import caja_de

TIPO_QR = "voteRanking/qr/v1"
SALIDA = A.REPO + '/indexer/voteranking_indexer/arte_del_voto_qr.json'
# La máscara del QR en letras: las ocho que admite el estándar dan un QR igual de válido, y esta es la
# que menos tinta lleva. Cada letra con tinta pesa 3 bytes y cada hueco 1: son unos 50 bytes más de retrato.
MASCARA_LETRAS = 0
HUECO = 2               # letras vacías entre el retrato y el QR: el aire que el QR necesita a su lado


def nota_qr_pesa(datos):
    """Lo que pesa la nota del QR en bits como la mide la red: envoltura, tipo y datos."""
    return 2 + (2 + len(TIPO_QR)) + (2 + len(datos))


def matriz_letras():
    import qrcode
    from qrcode.constants import ERROR_CORRECT_L
    q = qrcode.QRCode(error_correction=ERROR_CORRECT_L, border=0, box_size=1, mask_pattern=MASCARA_LETRAS)
    q.add_data(Q.DIRECCIONES["letters"]); q.make(fit=True)
    m = [[bool(c) for c in r] for r in q.get_matrix()]
    assert len(m) == Q.LADO
    return m


def pesa(renglones): return len('\n'.join(renglones).encode('utf-8'))


# ---------- bits: el arte de siempre, con menos espacio ----------
def pieza_bits(t, c, nombres, titulos, lemas, costo):
    # La nota del QR quita lo que dos renglones de retrato: el retrato bueno baja de 17 renglones a 15.
    A.EXTRA, antes = costo, (A.FILAS_BUENAS, A.SALTO)
    A.FILAS_BUENAS, A.SALTO = antes[0] - 2, antes[1] + 2
    try:
        try: return A.arma(t, c, nombres[c], titulos[t], lemas.get(c, ''))
        except ValueError:
            if A.tiene_dibujo(c): raise
            return marco_espaciado(t, c, nombres[c], titulos[t])
    finally: A.EXTRA, (A.FILAS_BUENAS, A.SALTO) = 0, antes


def marco_espaciado(t, c, nombre, titulo):
    """Para los pocos nombres largos que ya no caben en letras grandes: el mismo marco, con el nombre
    en mayúsculas espaciadas, una palabra por renglón, entre confeti."""
    from marco import ROMBOS, FLORES, palabras_de
    cab = A.cabecera(nombre, titulo); tope = A.libre(t, c, True) - (A.SELLO + 1); dentro = A.COLS - 2
    palabras, pie = palabras_de(nombre)
    nombre_l = []
    for p in palabras:
        nombre_l += [' '.join(p).center(dentro).rstrip(), '']
    nombre_l = nombre_l[:-1] + (['', pie.center(dentro).rstrip()] if pie else [])
    assert all(len(x) <= dentro for x in nombre_l), nombre
    filas = (tope - sum(len(x) + 1 for x in cab) + 1) // (A.COLS + 1)
    sobra = filas - 3 - len(nombre_l)
    if sobra < 2: raise ValueError('no cabe el marco de ' + t + '/' + c)
    confeti = [FLORES, ROMBOS[0], ROMBOS[1]]
    n = min(3, (sobra - 2) // 2)          # renglones de confeti arriba y abajo, con un renglón de aire
    arriba = confeti[:n][::-1][::-1] if n else []; abajo = [ROMBOS[0], ROMBOS[1], FLORES][3 - n:] if n else []
    aire = sobra - 2 * n; sup = aire // 2; inf = aire - sup
    centro = arriba + [''] * sup + nombre_l + [''] * inf + abajo
    borde = '+' + '=' * dentro + '+'
    out = [borde, '|' + '\\/' * (dentro // 2) + '|'] + ['|' + x.ljust(dentro) + '|' for x in centro] + [borde]
    assert len(out) == filas and all(len(x) == A.COLS for x in out), (nombre, len(out), filas)
    return '\n'.join(cab + out)


# ---------- letras: retrato chico a la izquierda, QR a la derecha ----------
def nombre_chico(nombre, cols, filas):
    """Para quien no tiene dibujo propio: su nombre entre banderines, del ancho que queda."""
    L = textwrap.wrap(A.ascii_de(nombre).upper(), cols, break_long_words=True)[:filas - 4]
    g = ('\\/' * cols)[:cols - cols % 2]
    cuerpo = [''] + [(' ' * ((cols - len(x)) // 2) + x) for x in L] + ['']
    arriba = (filas - len(cuerpo) - 2) // 2
    return ([''] * arriba + [g] + cuerpo + [g] + [''] * filas)[:filas]


_dib = {}
def retrato_chico(c, nombre, cols, filas):
    if not A.tiene_dibujo(c): return nombre_chico(nombre, cols, filas)
    if c in A.A_MANO: return [x[:cols] for x in (A.A_MANO[c](filas, A.letras_de(nombre)) + [''] * filas)[:filas]]
    if c not in _dib:
        o = A.OVR.get(c, {}); _dib[c] = A.Dibujo(c, nombre, K=o.get('K', 6), fondo=o.get('fondo'))
    return _dib[c].retrato(filas, cols=cols, caja=caja_de(filas, cols))


def pieza_letras(t, c, nombres, titulos, lemas, qr):
    """La que más llena: primero el retrato más ancho, luego los banderines de arriba, luego el lema."""
    # Lo que el servidor pone después: un renglón vacío (aire para el QR) y el sello.
    tope = A.libre(t, c, True) - (1 + A.SELLO + 1)
    cab = A.cabecera(nombres[c], titulos[t]); lem = A.lema_lineas(lemas.get(c, ''))
    ancho_qr = max(len(x) for x in qr)
    for cols in range(A.COLS - ancho_qr - HUECO, 5, -1):
        ret = retrato_chico(c, nombres[c], cols, len(qr))
        cuerpo = [ret[j].ljust(cols) + ' ' * HUECO + qr[j].rstrip() for j in range(len(qr))]
        for arriba, abajo in (([A.banderines()], lem), ([A.banderines()], []), ([], lem), ([], [])):
            # El renglón vacío de arriba es aire para el QR; el lema va antes de ese renglón.
            lineas = cab + arriba + abajo + [''] + cuerpo
            if pesa(lineas) <= tope: return '\n'.join(lineas), cols
    lineas = cab + [''] + [' ' * ((A.COLS - ancho_qr) // 2) + x.rstrip() for x in qr]
    if pesa(lineas) <= tope: return '\n'.join(lineas), 0
    raise ValueError('no cabe el QR en letras de ' + t + '/' + c)


def revisa(piezas, permitidas):
    for k, v in piezas.items():
        L = v.split('\n')
        assert all(len(x) <= A.COLS for x in L) and L[0].strip() and L[-1].strip(), k
        assert all(32 <= ord(ch) < 127 or ch in permitidas for x in L for ch in x), k


if __name__ == '__main__':
    pares, nombres, titulos, lemas = A.catalogo()
    solo = sys.argv[1:]
    m_letras, m_bits = matriz_letras(), Q.matriz(Q.DIRECCIONES["bits"])
    qr_letras, datos = Q.medios(m_letras), Q.a_bits(m_bits)
    costo = nota_qr_pesa(datos)
    letras, bits, anchos = {}, {}, []
    for n, (t, c) in enumerate(pares):
        if solo and c not in solo: continue
        letras[t + '/' + c], cols = pieza_letras(t, c, nombres, titulos, lemas, qr_letras); anchos.append(cols)
        bits[t + '/' + c] = pieza_bits(t, c, nombres, titulos, lemas, costo)
        if solo: print(letras[t + '/' + c], '\n\n' + bits[t + '/' + c], '\n')
        elif n % 40 == 0: print(n, 'de', len(pares), file=sys.stderr, flush=True)
    revisa(letras, '\u2580\u2584\u2588'); revisa(bits, '')
    if not solo:
        hecho = {
            "v": 1, "width": A.COLS,
            "about": "The QR test (docs/QR_DEL_VOTO.md): each vote's art with a QR code to the site, written two ways. "
                     "Made by herramientas/arte/arma_qr.py. Key: topic/candidate.",
            "letters": {"url": Q.DIRECCIONES["letters"], "rows": [x.rstrip() for x in qr_letras], "pieces": dict(sorted(letras.items()))},
            "bits": {"url": Q.DIRECCIONES["bits"], "side": Q.LADO, "data": datos.hex().upper(), "pieces": dict(sorted(bits.items()))},
        }
        json.dump(hecho, open(SALIDA, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
        libres = [A.libre(*k.split('/')) for k in letras]
        ll = [(len(v.encode()) + 2 + A.SELLO) / l for v, l in zip(letras.values(), libres)]
        lb = [(len(v) + 1 + A.SELLO + costo) / l for v, l in zip(bits.values(), libres)]
        print(len(letras), 'votos. Letras: llenan al menos %.1f%% y en promedio %.1f%%; retrato de %d a %d letras de ancho (%d sin retrato).'
              % (min(ll) * 100, sum(ll) / len(ll) * 100, min(a for a in anchos if a), max(anchos), anchos.count(0)))
        print('Bits: con su nota de %d bytes llenan al menos %.1f%% y en promedio %.1f%%.' % (costo, min(lb) * 100, sum(lb) / len(lb) * 100))
