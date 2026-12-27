"""El QR hacia la web que viaja en cada voto de la prueba (docs/QR_DEL_VOTO.md).

Dos formas de escribir el mismo QR de 21 x 21:

- en letras: once renglones de medios bloques, dentro del texto del arte;
- en bits: sus 441 cuadritos, un bit cada uno, renglón por renglón (56 bytes), en una nota aparte.

Cada forma lleva a su propia dirección, para saber cuál QR trajo cada visita. Lo único que pide
instalar algo es `matriz()`: `pip install qrcode`, solo en la máquina de quien arma las piezas.
"""

# En mayúsculas a propósito: así el QR usa su alfabeto corto y cabe en el tamaño más chico.
DIRECCIONES = {"letters": "HTTPS://VOTERANKING.APP/A", "bits": "HTTPS://VOTERANKING.APP/B"}
LADO = 21


def matriz(texto):
    """Los cuadritos del QR de `texto`: una lista de renglones de True (oscuro) y False (claro)."""
    import qrcode
    from qrcode.constants import ERROR_CORRECT_L

    q = qrcode.QRCode(error_correction=ERROR_CORRECT_L, border=0, box_size=1)
    q.add_data(texto)
    q.make(fit=True)
    m = [[bool(c) for c in r] for r in q.get_matrix()]
    if len(m) != LADO:
        raise ValueError("%r no cabe en un QR de %d x %d: mide %d" % (texto, LADO, LADO, len(m)))
    return m


def a_bits(m):
    """Los cuadritos como bytes: renglón por renglón, el primero en el bit más alto, con ceros al final."""
    bits = [c for r in m for c in r]
    bits += [False] * (-len(bits) % 8)
    return bytes(sum(b << (7 - i) for i, b in enumerate(bits[k:k + 8])) for k in range(0, len(bits), 8))


def de_bits(datos, lado=LADO):
    bits = [(byte >> (7 - i)) & 1 == 1 for byte in datos for i in range(8)]
    return [bits[r * lado:(r + 1) * lado] for r in range(lado)]


def medios(m):
    """Los cuadritos como texto: cada letra son dos cuadritos, el de arriba y el de abajo."""
    R = []
    for y in range(0, len(m), 2):
        s = ""
        for x in range(len(m)):
            a = m[y][x]
            b = m[y + 1][x] if y + 1 < len(m) else False
            s += "\u2588" if a and b else "\u2580" if a else "\u2584" if b else " "
        R.append(s)
    return R


def de_medios(renglones, lado=LADO):
    """Al revés: de los once renglones de medios bloques a los cuadritos."""
    m = [[False] * lado for _ in range(lado)]
    for j, r in enumerate(renglones):
        for x, ch in enumerate(r.ljust(lado)[:lado]):
            if ch in "\u2588\u2580":
                m[2 * j][x] = True
            if ch in "\u2588\u2584" and 2 * j + 1 < lado:
                m[2 * j + 1][x] = True
    return m
