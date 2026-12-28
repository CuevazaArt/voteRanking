"""Arma las piezas del arte con QR (docs/QR_DEL_VOTO.md) y las deja en
indexer/voteranking_indexer/arte_del_voto_qr.json.

    pip install numpy pillow cairosvg qrcode       # solo en la máquina de quien arma las piezas
    python herramientas/arte/arma_qr.py                  # todas las piezas (varios minutos)
    python herramientas/arte/arma_qr.py octopus go       # enseña las de esos candidatos, sin guardar

Cada voto posible tiene una pieza: el arte de siempre (`voteRanking/art/v1`), rehecho al espacio que
le deja la nota del QR, que va aparte: `voteRanking/qr/v1`, de 56 bytes.

Hasta el 28 de diciembre de 2026 hubo una segunda forma, `letters`: el QR dibujado con medios bloques
dentro del texto, junto a un retrato chico. Juan la descartó al verla deforme en su Xaman. Sus piezas
ya no se arman, pero el archivo conserva ese QR (`letters.rows`): hay un voto escrito así en la red, y
el lector lo reconoce por esos renglones para que Trove lo siga enseñando.

El servidor les agrega el sello y, si caben, más banderines (qr_del_voto.py).
"""
import json, sys
import arma as A
import qr as Q

TIPO_QR = "voteRanking/qr/v1"
SALIDA = A.REPO + '/indexer/voteranking_indexer/arte_del_voto_qr.json'
# La máscara del QR en letras, el que ya no se escribe: se conserva para rehacer igual sus renglones,
# que el lector usa para reconocer el voto que quedó escrito así.
MASCARA_LETRAS = 0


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


# ---------- el arte de siempre, con menos espacio ----------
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
    bits = {}
    for n, (t, c) in enumerate(pares):
        if solo and c not in solo: continue
        bits[t + '/' + c] = pieza_bits(t, c, nombres, titulos, lemas, costo)
        if solo: print(bits[t + '/' + c], '\n')
        elif n % 40 == 0: print(n, 'de', len(pares), file=sys.stderr, flush=True)
    revisa(bits, '')
    if not solo:
        hecho = {
            "v": 1, "width": A.COLS,
            "about": "Each vote's art with a QR code to the site (docs/QR_DEL_VOTO.md). The code travels as bits, in its own "
                     "note. 'letters' keeps the code once drawn inside the art: no longer written, still recognized when read. "
                     "Made by herramientas/arte/arma_qr.py. Key: topic/candidate.",
            "letters": {"url": Q.DIRECCIONES["letters"], "rows": [x.rstrip() for x in qr_letras]},
            "bits": {"url": Q.DIRECCIONES["bits"], "side": Q.LADO, "data": datos.hex().upper(), "pieces": dict(sorted(bits.items()))},
        }
        json.dump(hecho, open(SALIDA, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
        libres = [A.libre(*k.split('/')) for k in bits]
        lb = [(len(v) + 1 + A.SELLO + costo) / l for v, l in zip(bits.values(), libres)]
        print(len(bits), 'votos. Con su nota de %d bytes llenan al menos %.1f%% y en promedio %.1f%%.' % (costo, min(lb) * 100, sum(lb) / len(lb) * 100))
