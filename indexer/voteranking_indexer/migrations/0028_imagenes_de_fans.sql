-- 0028: las imágenes de los fans: foto de avatar y fan art del Jury Room.
--
-- Decidido por el fundador el 21 de diciembre de 2026 (puntos 10 y 16 de la
-- revisión de la alpha): se guardan en "Cloudflare R2", con revisión previa, y
-- siguen apagadas hasta tener la cuenta, un dominio propio y el filtro contra
-- material de abuso infantil. La foto es opcional y borrable, y nunca va a
-- XRPL. docs/IMAGENES.md.
--
-- Aquí no vive ninguna imagen: solo quién la subió, en qué va su revisión y
-- cómo se llama su archivo. No se guarda el archivo original ni sus datos
-- ocultos (cámara, fecha, ubicación).
--
-- Para quitarlo basta con borrar las dos tablas y vaciar los dos cubos:
--   DROP TABLE fan_images, image_trash;

CREATE TABLE fan_images (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- Vacío: la cuenta se borró, y su imagen se borra en la siguiente limpieza.
    member_id   bigint REFERENCES forum_members ON DELETE SET NULL,
    kind        text NOT NULL CHECK (kind IN ('avatar', 'fan_art')),
    -- El mensaje que ilustra: el fan art siempre cuelga de uno.
    post_id     bigint REFERENCES forum_posts,
    -- waiting:   espera revisión; solo la ven su autor y quien revisa.
    -- published: a la vista de todos.
    -- rejected:  no se publicó. removed: se publicó y el equipo la quitó.
    -- withdrawn: la quitó su autor, o la cambió por otra.
    -- sealed:    posible abuso infantil: ni se muestra ni se borra (docs/IMAGENES.md).
    status      text NOT NULL DEFAULT 'waiting'
                CHECK (status IN ('waiting', 'published', 'rejected', 'removed', 'withdrawn', 'sealed')),
    -- El archivo en el almacén, con nombre al azar. Vacío cuando ya no existe.
    object_key  text UNIQUE,
    width       integer NOT NULL CHECK (width > 0),
    height      integer NOT NULL CHECK (height > 0),
    -- Qué se ve, en palabras de su autor, para quien no la puede ver.
    alt         text NOT NULL DEFAULT '' CHECK (length(alt) <= 200),
    -- Cuándo marcó el fan que la imagen es suya, y qué versión del texto leyó.
    declared_at timestamptz NOT NULL,
    declaration text NOT NULL,
    created_at  timestamptz NOT NULL,
    decided_at  timestamptz,
    decided_by  bigint REFERENCES forum_members ON DELETE SET NULL,
    reason      text NOT NULL DEFAULT '',
    -- Solo si se sella: la wallet que la subió, aunque después borre su cuenta.
    sealed_from text,
    CONSTRAINT fan_images_art_has_post CHECK ((kind = 'fan_art') = (post_id IS NOT NULL)),
    CONSTRAINT fan_images_file_while_alive
        CHECK ((status IN ('waiting', 'published', 'sealed')) = (object_key IS NOT NULL))
);

CREATE INDEX fan_images_by_member ON fan_images (member_id, created_at);
CREATE INDEX fan_images_by_status ON fan_images (status, id);
-- Una imagen viva por mensaje; por fan, una foto publicada y una en espera.
CREATE UNIQUE INDEX fan_images_one_per_post ON fan_images (post_id) WHERE status IN ('waiting', 'published');
CREATE UNIQUE INDEX fan_images_one_avatar ON fan_images (member_id, status)
    WHERE kind = 'avatar' AND status IN ('waiting', 'published');

-- Archivos por borrar del almacén. Se anotan antes de crearlos y en la misma
-- transacción en que dejan de usarse: si algo se corta a la mitad, la limpieza
-- siguiente los borra, y ninguno se queda sin dueño.
CREATE TABLE image_trash (
    place      text NOT NULL CHECK (place IN ('review', 'public')),
    object_key text NOT NULL,
    due_at     timestamptz NOT NULL,
    PRIMARY KEY (place, object_key)
);
