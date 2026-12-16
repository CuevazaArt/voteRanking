-- 0013: el inglés pasa a ser el idioma base del contenido.
--
-- Decidido por Juan el 16 de diciembre de 2026 ("revisa que todo el sitio en
-- principio este en ingles y a partir de eso estructuralmente se tradusca a
-- los demas"). La interfaz ya tenía el inglés por omisión; ahora también lo
-- que vive en la base: lo nuevo se escribe en inglés y los demás idiomas se
-- derivan de él con la tabla de traducciones (0012, docs/TRADUCCION.md).
--
-- Esta migración solo cambia lo que se supone cuando no se dice el idioma.
-- Lo que ya existe conserva el suyo: los catálogos lo declaran al cargarse
-- (catalog.load) y cada mensaje del foro guarda el idioma en que se escribió.

ALTER TABLE rankings      ALTER COLUMN lang SET DEFAULT 'en';
ALTER TABLE nodes         ALTER COLUMN lang SET DEFAULT 'en';
ALTER TABLE forum_threads ALTER COLUMN lang SET DEFAULT 'en';
ALTER TABLE forum_posts   ALTER COLUMN lang SET DEFAULT 'en';
