"""Los idiomas del sitio (frontend/lib/i18n) y el idioma base del contenido.

Decidido por Juan el 16 de diciembre de 2026: el inglés es la base. La
interfaz, el catálogo y los textos fijos se escriben primero en inglés, y los
demás idiomas se derivan de él con las traducciones (docs/TRADUCCION.md).
Un catálogo puede declarar otro idioma (`lang`); entonces ese es su original.
"""

SITE_LANGS = ("en", "es", "ja", "ko", "pt", "de")
BASE_LANG = "en"
