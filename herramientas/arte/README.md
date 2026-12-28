# El taller del arte de cada voto

Arma las piezas que el servidor escribe en la segunda nota de cada voto y las deja en `indexer/voteranking_indexer/arte_del_voto.json`. Qué es ese arte, sus reglas y cómo se enciende: [docs/ARTE_DEL_VOTO.md](../../docs/ARTE_DEL_VOTO.md).

No corre en GitHub ni en el servidor: se usa a mano cuando cambia el catálogo o un dibujo, y su resultado se sube en un PR. Las pruebas del lector (`indexer/tests/test_arte.py`) revisan que haya una pieza para cada voto posible, que todas quepan y cuánto llenan.

## Cómo se usa

```
pip install numpy pillow cairosvg        # solo en la máquina de quien arma las piezas
python herramientas/arte/arma.py go octopus   # enseña las piezas de esos candidatos, sin guardar
python herramientas/arte/arma.py --guardar go octopus   # rehace solo esas y las cambia en el archivo
python herramientas/arte/arma.py              # arma todas y reescribe arte_del_voto.json (varios minutos)
python -m unittest discover -s herramientas/arte -v   # las pruebas del marco, sin instalar nada
```

Las formas se miden con una letra de ancho fijo. Xaman enseña las notas con Ubuntu Mono Bold y con ella se armaron las piezas publicadas; `ARTE_LETRA` dice dónde está el archivo de la letra. Con otra letra, o con otra versión de las librerías, algunos signos de las orillas pueden cambiar: lo que vale es el archivo publicado.

## Las piezas del arte con QR

El QR dentro del voto ([docs/QR_DEL_VOTO.md](../../docs/QR_DEL_VOTO.md)) tiene sus propias piezas, una por voto, en `indexer/voteranking_indexer/arte_del_voto_qr.json`:

```
pip install numpy pillow cairosvg qrcode
python herramientas/arte/arma_qr.py octopus go   # enseña las de esos candidatos, sin guardar
python herramientas/arte/arma_qr.py              # arma todas (varios minutos)
```

`qr.py` hace el QR y lo pasa a bits y a medios bloques; `arma_qr.py` arma cada pieza: el arte de siempre con el espacio que deja la nota del QR, que va aparte, en bits. Hasta el 28 de diciembre de 2026 hubo otra forma, con el QR en letras junto a un retrato chico: sus piezas ya no se arman, pero el archivo conserva ese QR, porque un voto quedó escrito así y el lector lo reconoce por él. Las pruebas del lector (`indexer/tests/test_qr_del_voto.py`) revisan que cada QR lleve a voteranking.app y que todo quepa.

## El dibujo de gracias de los apoyos

Es uno solo y está hecho a mano ([docs/APOYO.md](../../docs/APOYO.md)). Para cambiarlo, sin instalar nada:

```
python herramientas/arte/gracias.py nuevo.txt   # lo revisa y lo deja en el lector y en la web
```

## Qué hace cada archivo

| Archivo | Qué hace |
| --- | --- |
| `arma.py` | Lee los catálogos fundadores, calcula cuántos bytes deja libre cada voto y arma su pieza: frase, título, banderines, retrato y lema. |
| `taller2.py`, `taller.py` | El retrato: separa el dibujo propio del sitio en manchas de color, escribe la mancha principal con las letras del nombre y le da a cada una de las demás una textura distinta de sus vecinas. |
| `retrato.py`, `letras.py`, `base.py` | Las manchas de color, la forma de cada signo y el dibujo del SVG sin la hoja que lo enmarca. |
| `a_mano.py` | Retratos hechos a mano, para dibujos de puro trazo fino: la Osa Mayor, con sus líneas escritas con las letras del nombre. |
| `qr.py`, `arma_qr.py` | El QR hacia la web y las piezas del arte que lo acompaña (arriba). |
| `gracias.py` | Revisa el dibujo de gracias de los apoyos y lo copia a los dos lugares que lo usan (arriba). |
| `marco.py` | Para quien no tiene dibujo propio: su nombre en letras grandes, cada una escrita con su propia letra, dentro de un marco con banderines y confeti. |

## Reglas que cuidan las piezas

- Solo ASCII imprimible, 38 letras de ancho como mucho, sin espacios al final de los renglones.
- En un retrato, las únicas letras son las del nombre del candidato.
- Solo salen de los dibujos del sitio (`frontend/public/candidates`) y de los textos del catálogo. Nada escrito por fans.
- Siguen la base del sitio: banderines y confeti. Sin símbolos de una temporada (docs/DISFRACES.md): un voto se queda escrito para siempre.
- Una palabra de más de nueve letras no cabe en letras grandes: se parte por donde se oye (`PARTE` en `marco.py`). Un candidato nuevo con una palabra así necesita su entrada ahí.
