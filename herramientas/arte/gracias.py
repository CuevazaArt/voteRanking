"""Cambia el dibujo de gracias que lleva cada apoyo (docs/APOYO.md, sección 2).

    python herramientas/arte/gracias.py globo.txt   # lo revisa y lo deja en los dos lugares que lo usan
    python herramientas/arte/gracias.py             # rehace el de la web a partir del que ya está

El dibujo es uno solo, igual para todos: un archivo de texto hecho a mano. El servidor lo lee de
`gracias.txt`; la web, que arma el pago cuando el servidor no pide las firmas, de `gracias.ts`.
No hace falta instalar nada.
"""
import json, os, sys

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TXT = REPO + '/indexer/voteranking_indexer/gracias.txt'
TS = REPO + '/frontend/lib/gracias.ts'
ANCHO = 38
# Lo que cabe en la nota: los 1,024 bytes de la red menos los 27 de su envoltura y su tipo.
CABE = 997

def problema(texto):
    """Por qué este dibujo no se puede usar, o None."""
    if not all(c == '\n' or ' ' <= c <= '~' for c in texto): return 'solo puede llevar ASCII imprimible'
    if max(map(len, texto.split('\n'))) > ANCHO: return f'tiene un renglón de más de {ANCHO} letras'
    if len(texto) > CABE: return f'pesa {len(texto)} bytes y caben {CABE}'
    return None if texto.strip() else 'está vacío'

def modulo(texto):
    renglones = '\n'.join('  ' + json.dumps(r) + ',' for r in texto.split('\n'))
    return ('// El dibujo de gracias que lleva la nota de cada apoyo, igual para todos (docs/APOYO.md).\n'
            '// Lo escribe herramientas/arte/gracias.py; no se cambia a mano. Es el mismo texto que\n'
            '// indexer/voteranking_indexer/gracias.txt, y apoyo.test.ts lo comprueba.\n'
            'export const GRACIAS = [\n' + renglones + '\n].join("\\n");\n')

if __name__ == '__main__':
    with open(sys.argv[1] if len(sys.argv) > 1 else TXT, encoding='utf-8') as f:
        dibujo = '\n'.join(r.rstrip() for r in f.read().rstrip('\n').split('\n'))
    mal = problema(dibujo)
    if mal: raise SystemExit('Este dibujo no sirve: ' + mal)
    with open(TXT, 'w', encoding='ascii', newline='\n') as f: f.write(dibujo + '\n')
    with open(TS, 'w', encoding='ascii', newline='\n') as f: f.write(modulo(dibujo))
    print(dibujo); print(f'\n{len(dibujo)} de {CABE} bytes')
