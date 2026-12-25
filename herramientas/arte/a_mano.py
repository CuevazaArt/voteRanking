"""Retratos hechos a mano: dibujos de puro trazo fino, que no se dejan convertir por manchas."""
COLS = 38
# La Osa Mayor (el Carro): sus siete estrellas, de la punta del mango al cuenco, en una escena de 1 x 1.
ESTRELLAS = [(.07, .42), (.215, .335), (.37, .38), (.545, .405), (.765, .325), (.785, .53), (.58, .60)]
TRAZOS = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 3)]

def osa_mayor(filas, letras='THEBIGDIPPER'):
    """El Carro en un cielo redondo: las líneas se escriben con las letras del nombre y cada estrella es un asterisco con sus rayos."""
    W, H = COLS, filas
    g = [[' '] * W for _ in range(H)]
    cx, cy, rx, ry = (W - 1) / 2, (H - 1) / 2, W / 2 - .5, H / 2
    dentro = lambda i, j: ((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1.0
    # el cielo: puntos ralos, en tresbolillo, y su orilla
    for j in range(H):
        fila = [i for i in range(W) if dentro(i, j)]
        for i in fila:
            if (i + 2 * j) % 4 == 0 or i in (fila[0], fila[-1]): g[j][i] = '.'
    # el dibujo ocupa el ancho del cielo; la escena original es más ancha que alta
    px = lambda p: (round(2 + p[0] * (W - 5)), round(H * .5 + (p[1] - .46) * H * 1.55))
    pts = [px(p) for p in ESTRELLAS]
    k = 0
    for a, b in TRAZOS:
        (x0, y0), (x1, y1) = pts[a], pts[b]
        n = max(abs(x1 - x0), abs(y1 - y0))
        for s in range(1, n):
            x = round(x0 + (x1 - x0) * s / n); y = round(y0 + (y1 - y0) * s / n)
            if 0 <= y < H and 0 <= x < W: g[y][x] = letras[k % len(letras)]; k += 1
    for n, (x, y) in enumerate(pts):
        for dx, dy, ch in ((0, 0, '@' if n == 4 else '*'), (-1, 0, '-'), (1, 0, '-'), (0, -1, '|'), (0, 1, '|')):
            xx, yy = x + dx, y + dy
            if 0 <= yy < H and 0 <= xx < W and (ch in '*@' or g[yy][xx] in ' .'): g[yy][xx] = ch
    return [''.join(r).rstrip() for r in g]

A_MANO = {'big-dipper': osa_mayor}
