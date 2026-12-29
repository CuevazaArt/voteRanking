"""Deja la letra de los títulos con un solo ancho, el 75 % que usa el sitio (docs/IDENTIDAD.md).

El archivo que sirve Google trae todos los anchos y pesa el doble. Este toma ese mismo
archivo, lo fija en el ancho del sitio y conserva todos los grosores.

    pip install fonttools brotli
    python herramientas/letras/angosta.py ORIGEN.woff2 frontend/letras/bricolage-75.woff2

El origen es el que descarga next/font: en css2?family=Bricolage+Grotesque:wdth,wght@75..100,200..800,
el pedazo "latin" y el "latin-ext". La licencia (OFL) va junto a los archivos.
"""
import sys

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

origen, destino = sys.argv[1:]
letra = instancer.instantiateVariableFont(TTFont(origen), {"wdth": 75})
letra.flavor = "woff2"
letra.save(destino)
