"""El nombre en letras grandes dentro de un marco con banderines y confeti (la base del sitio, sin símbolos
de temporada): para los candidatos sin dibujo propio."""
import unicodedata

def ascii_de(texto):
    """El nombre en ASCII: sin acentos."""
    return ''.join(ch for ch in unicodedata.normalize('NFKD', texto) if 32 <= ord(ch) < 127)

COLS = 38
F = {  # letras de 5 renglones (barra, asta, barra, asta, barra); ancho variable
 'A': ".#. #.# ### #.# #.#", 'B': "##. #.# ##. #.# ##.", 'C': "### #.. #.. #.. ###", 'D': "##. #.# #.# #.# ##.",
 'E': "### #.. ### #.. ###", 'F': "### #.. ### #.. #..", 'G': "### #.. #.# #.# ###", 'H': "#.# #.# ### #.# #.#",
 'I': "# # # # #", 'J': "..# ..# ..# #.# ###", 'K': "#.# #.# ##. #.# #.#", 'L': "#.. #.. #.. #.. ###",
 'M': "#...# ##.## #.#.# #...# #...#", 'N': "#..# ##.# #.## #..# #..#", 'O': "### #.# #.# #.# ###", 'P': "### #.# ### #.. #..",
 'Q': "### #.# #.# ### ..#", 'R': "##. #.# ##. #.# #.#", 'S': "### #.. ### ..# ###", 'T': "### .#. .#. .#. .#.",
 'U': "#.# #.# #.# #.# ###", 'V': "#.# #.# #.# #.# .#.", 'W': "#...# #...# #.#.# ##.## #...#", 'X': "#.# #.# .#. #.# #.#",
 'Y': "#.# #.# .#. .#. .#.", 'Z': "### ..# .#. #.. ###", '#': ".#.#. ##### .#.#. ##### .#.#.", '-': ".. .. ## .. ..",
 '0': "### #.# #.# #.# ###", '1': ".#. ##. .#. .#. ###", '2': "### ..# ### #.. ###", '3': "### ..# ### ..# ###", '4': "#.# #.# ### ..# ..#",
 '5': "### #.. ### ..# ###", '6': "### #.. ### #.# ###", '7': "### ..# .#. .#. .#.", '8': "### #.# ### #.# ###", '9': "### #.# ### ..# ###",
}
ANGOSTAS = {'M': "#.# ### ### #.# #.#", 'W': "#.# #.# ### ### #.#", 'N': "##. #.# #.# #.# #.#"}
# Las palabras que no caben enteras ni con la letra más angosta se parten por donde se oyen.
PARTE = {'CRYPTOGRAPHY': 'CRYPTO-GRAPHY', 'FRANKENSTEIN': 'FRANKEN-STEIN', 'QUETZALCOATL': 'QUETZAL-COATL', 'STONEHENGE': 'STONE-HENGE',
         'NUTCRACKER': 'NUT-CRACKER', 'TEOTIHUACAN': 'TEOTI-HUACAN', 'STRUCTURES': 'STRUC-TURES', 'PROGRAMMER': 'PROGRAM-MER',
         'PROGRAMMING': 'PROGRAM-MING', 'TRADITIONAL': 'TRADI-TIONAL', 'ALGORITHMS': 'ALGO-RITHMS', 'MISERABLES': 'MISE-RABLES',
         'JAVASCRIPT': 'JAVA-SCRIPT', 'TYPESCRIPT': 'TYPE-SCRIPT', 'SUBVERSION': 'SUB-VERSION', 'LITERATURE': 'LITERA-TURE',
         'ASTRONOMY': 'ASTRO-NOMY', 'CONSENSUS': 'CONSEN-SUS', 'MYTHOLOGY': 'MYTHO-LOGY', 'LANGUAGES': 'LAN-GUAGES'}

def filas_de(alto, sx):
    """Qué renglón de la letra (0..4) va en cada renglón de pantalla: las barras, del grueso de las astas."""
    b = max(1, min(round(sx / 2), (alto - 2) // 3)); resto = alto - 3 * b; s1 = (resto + 1) // 2; s2 = resto - s1
    return [0] * b + [1] * s1 + [2] * b + [3] * s2 + [4] * b

def glifo(ch, angosta=False):
    g = (ANGOSTAS.get(ch) if angosta else None) or F[ch]
    return g.split()
def ancho_palabra(p, sx, gap, angosta=False):
    return sum(len(glifo(ch, angosta)[0]) * sx for ch in p) + gap * (len(p) - 1)
def ancho_renglon(palabras, sx, gap, angosta=False):
    return sum(ancho_palabra(p, sx, gap, angosta) for p in palabras) + (2 * sx + gap) * (len(palabras) - 1)
def renglon_grande(palabras, sx, gap, alto, angosta=False):
    """Las palabras de un renglón, en letras de `alto` renglones: cada letra grande se escribe con su propia letra."""
    filas = [''] * alto; mapa = filas_de(alto, sx)
    for n, p in enumerate(palabras):
        if n: filas = [f + ' ' * (2 * sx + gap) for f in filas]
        for k, ch in enumerate(p):
            g = glifo(ch, angosta)
            if k: filas = [f + ' ' * gap for f in filas]
            for r in range(alto):
                filas[r] += ''.join((ch if c == '#' else ' ') * sx for c in g[mapa[r]])
    return filas

def palabras_de(nombre):
    """El título en mayúsculas ASCII, partido en palabras; y lo que va después de la coma, como pie."""
    titulo, _, pie = ascii_de(nombre).partition(', ')
    out = []
    for w in titulo.upper().split():
        w = ''.join(ch for ch in w if ch in F)
        if not w: continue
        if '-' in w:   # Moby-Dick: el guion se queda con la primera parte
            a, b = w.split('-', 1); out += [a + '-', b]
        else: out.append(w)
    return out, pie

def repartos(palabras):
    """Todas las maneras de repartir las palabras, en orden, en renglones."""
    n = len(palabras)
    for m in range(1 << (n - 1)):
        L = [[palabras[0]]]
        for i in range(1, n):
            if m >> (i - 1) & 1: L.append([palabras[i]])
            else: L[-1].append(palabras[i])
        if all(not (l[-1].endswith('-') and i == len(L) - 1) for i, l in enumerate(L)): yield L

def mejor_plan(palabras, filas):
    """El acomodo de letras más grandes que cabe en el marco y en `filas` renglones."""
    mejor = None
    for dentro, castigo_d in ((34, 1.0), (36, .8)):
        for sx, gap in ((4, 2), (3, 2), (2, 2), (2, 1), (1, 1)):
            for angosta in ((False, True) if sx == 1 else (False,)):
                for L in repartos(palabras):
                    # una palabra partida con guion no comparte renglón con la que sigue
                    if any(p.endswith('-') and k < len(l) - 1 for l in L for k, p in enumerate(l)): continue
                    anchos = [ancho_renglon(l, sx, gap, angosta) for l in L]
                    if max(anchos) > dentro: continue
                    n = len(L)
                    for alto in range(15, 4, -1):
                        sep = 1 if alto < 8 else 2
                        total = n * alto + (n - 1) * sep
                        if total > filas: continue
                        forma = 2 * alto / (5 * sx)
                        if not (.8 <= forma <= 1.7 or (sx == 1 and forma <= 2.45)): continue
                        area = sum(anchos) * alto
                        nota = area * castigo_d * (.7 if angosta else 1) * (1 - .2 * abs(forma - 1.2)) * (.9 if gap < min(sx, 2) else 1) - 3 * (max(anchos) - min(anchos))
                        if mejor is None or nota > mejor[0]:
                            mejor = (nota, dict(L=L, sx=sx, gap=gap, alto=alto, sep=sep, angosta=angosta, filas=total, dentro=dentro))
    return mejor[1] if mejor else None

def con_partes(palabras, todas=False):
    out = []
    for p in palabras:
        if p in PARTE and (todas or ancho_palabra(p, 1, 1, True) > COLS - 2): a, b = PARTE[p].split('-'); out += [a + '-', b]
        else: out.append(p)
    return out

ROMBOS = (' /\\   ' * 7)[:36].rstrip().center(36), (' \\/   ' * 7)[:36].rstrip().center(36)
FLORES = ('*   .   ' * 5)[:33].rstrip().center(36)

def marco(nombre, filas):
    """`filas` renglones de 38: un marco con banderines colgando de arriba y el nombre en grande adentro. None si no cabe."""
    palabras, pie = palabras_de(nombre); dentro = COLS - 2
    util = filas - 3 - (2 if pie else 0)         # sin los bordes, los banderines ni el pie
    plan = None
    for pal in (con_partes(palabras), con_partes(palabras, True)):
        plan = mejor_plan(pal, util - 2) or mejor_plan(pal, util)
        if plan: break
    if plan is None: return None
    cuerpo = []
    for n, l in enumerate(plan['L']):
        if n: cuerpo += [''] * plan['sep']
        g = renglon_grande(l, plan['sx'], plan['gap'], plan['alto'], plan['angosta'])
        w = max(len(x) for x in g); izq = (dentro - w) // 2
        cuerpo += [' ' * izq + x for x in g]
    if pie: cuerpo += ['', ' ' * ((dentro - len(pie)) // 2) + pie]
    sobra = filas - 3 - len(cuerpo)
    # lo que sobra: aire alrededor del nombre y confeti arriba y abajo
    arriba, abajo = [], []
    if sobra >= 12: arriba = ['', FLORES, ROMBOS[0], ROMBOS[1]]; abajo = [ROMBOS[0], ROMBOS[1], FLORES, '']
    elif sobra >= 8: arriba = ['', ROMBOS[0], ROMBOS[1]]; abajo = [ROMBOS[0], ROMBOS[1], '']
    elif sobra >= 5: arriba = ['', FLORES]; abajo = [FLORES, '']
    elif sobra >= 4: arriba = [FLORES]; abajo = [FLORES]
    sobra -= len(arriba) + len(abajo)
    sup = sobra // 2; inf = sobra - sup
    centro = arriba + [''] * sup + cuerpo + [''] * inf + abajo
    borde = '+' + '=' * dentro + '+'
    out = [borde, '|' + '\\/' * (dentro // 2) + '|'] + ['|' + x.ljust(dentro) + '|' for x in centro] + [borde]
    assert len(out) == filas and all(len(x) == COLS for x in out), (nombre, len(out), filas)
    return out, plan
