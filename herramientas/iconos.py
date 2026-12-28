"""Rehace los recortes del ícono del sitio (frontend/lib/iconos.ts) a partir
del dibujo original de 1024 x 1024 px.

Uso, desde la raíz del repositorio:

    python herramientas/iconos.py RUTA/AL/logo-1024.png

Necesita Pillow (pip install pillow). Escribe frontend/public/favicon.ico y
los PNG de frontend/public/icons/. Si cambian los tamaños, cambia también
ARCHIVOS_DE_ICONO en frontend/lib/iconos.ts: la prueba lo revisa.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

PUBLIC = Path(__file__).resolve().parent.parent / "frontend" / "public"
# Recorte más cerrado para los tamaños chicos: el podio ocupa más del cuadro
# y se lee mejor en una pestaña. Los grandes van con el margen completo,
# porque el teléfono les recorta las esquinas.
CERRADO = (112, 107, 912, 907)
# Los dos íconos "maskable" son para la pantalla de inicio de Android
# (docs/EN_EL_CELULAR.md): cada teléfono los recorta con su propia forma, a
# veces en círculo, y solo promete dejar entero el círculo del centro que mide
# el 80 % del ancho. El dibujo va más chico para que el podio quepa completo
# ahí, sobre la misma noche, con la orilla difuminada para que no se note dónde
# termina el dibujo y empieza el fondo.
ZONA_SEGURA = 0.8
ORILLA = 40


def para_recortar(dibujo: Image.Image) -> Image.Image:
    lado = dibujo.width
    chico = dibujo.resize((round(lado * ZONA_SEGURA),) * 2, Image.LANCZOS)
    mascara = Image.new("L", chico.size, 0)
    ImageDraw.Draw(mascara).rectangle((ORILLA, ORILLA, chico.width - ORILLA, chico.height - ORILLA), fill=255)
    mascara = mascara.filter(ImageFilter.GaussianBlur(ORILLA / 2.5))
    lienzo = Image.new("RGB", dibujo.size, dibujo.getpixel((0, 0)))
    orilla = (lado - chico.width) // 2
    lienzo.paste(chico, (orilla, orilla), mascara)
    return lienzo


def main(origen: str) -> None:
    dibujo = Image.open(origen).convert("RGB")
    if dibujo.size != (1024, 1024):
        sys.exit(f"El dibujo debe medir 1024 x 1024 px; mide {dibujo.size}.")
    cerrado = dibujo.crop(CERRADO)
    icons_dir = PUBLIC / "icons"
    icons_dir.mkdir(parents=True, exist_ok=True)
    fino = Image.LANCZOS
    dibujo.resize((512, 512), fino).save(icons_dir / "icon-512.png", optimize=True)
    dibujo.resize((192, 192), fino).save(icons_dir / "icon-192.png", optimize=True)
    dibujo.resize((180, 180), fino).save(icons_dir / "apple-touch-icon.png", optimize=True)
    recortable = para_recortar(dibujo)
    recortable.resize((512, 512), fino).save(icons_dir / "icon-maskable-512.png", optimize=True)
    recortable.resize((192, 192), fino).save(icons_dir / "icon-maskable-192.png", optimize=True)
    cerrado.resize((32, 32), fino).save(icons_dir / "icon-32.png", optimize=True)
    cerrado.resize((48, 48), fino).save(PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    print(f"Listo: {PUBLIC / 'favicon.ico'} y {icons_dir}/")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
