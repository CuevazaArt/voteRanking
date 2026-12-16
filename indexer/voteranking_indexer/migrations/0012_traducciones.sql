-- 0012: traducciones del contenido y el idioma de cada mensaje del foro.
--
-- Decidido por Juan el 16 de diciembre de 2026: la mezcla (opción C de
-- docs/TRADUCCION.md). La interfaz ya se traduce con los diccionarios de la
-- web; esto cubre lo que vive en la base:
--
--   * Catálogo (preguntas de los rankings, nombres de la red): un borrador
--     traducido por máquina o escrito a mano, que el staff revisa. Se guarda
--     aquí y se sirve ya traducido según el idioma de la página.
--   * Foro: un solo foro para todos. Cada mensaje guarda el idioma en que se
--     escribió, y quien lee pide la traducción con un botón. La traducción se
--     guarda para no pagarla dos veces.
--
-- Una traducción se identifica por el texto original (su huella sha256), no
-- por la fila que lo usa: la misma pregunta sale en la portada, el buscador
-- y la página del ranking, y se traduce una sola vez. Si el original cambia,
-- cambia la huella y la traducción vieja deja de usarse sola.
--
-- El texto original nunca se toca y sigue siendo la fuente (los slugs y los
-- memos de la cadena no cambian).

-- El idioma en que se escribió cada cosa. Todo lo que ya existe está en español.
ALTER TABLE rankings      ADD COLUMN lang text NOT NULL DEFAULT 'es' CHECK (lang ~ '^[a-z]{2}$');
ALTER TABLE nodes         ADD COLUMN lang text NOT NULL DEFAULT 'es' CHECK (lang ~ '^[a-z]{2}$');
ALTER TABLE forum_threads ADD COLUMN lang text NOT NULL DEFAULT 'es' CHECK (lang ~ '^[a-z]{2}$');
ALTER TABLE forum_posts   ADD COLUMN lang text NOT NULL DEFAULT 'es' CHECK (lang ~ '^[a-z]{2}$');

CREATE TABLE translations (
    -- sha256 del texto original, en hexadecimal.
    source_hash  text NOT NULL CHECK (source_hash ~ '^[0-9a-f]{64}$'),
    lang         text NOT NULL CHECK (lang ~ '^[a-z]{2}$'),
    -- catalog: preguntas y nombres; los revisa el staff y se sirven solos.
    -- forum: mensajes y títulos del foro; solo salen cuando alguien los pide.
    scope        text NOT NULL CHECK (scope IN ('catalog', 'forum')),
    source_lang  text NOT NULL CHECK (source_lang ~ '^[a-z]{2}$'),
    source_text  text NOT NULL CHECK (length(source_text) <= 6000),
    text         text NOT NULL CHECK (length(text) BETWEEN 1 AND 12000),
    -- machine: la hizo un modelo; staff: la escribió o corrigió una persona.
    origin       text NOT NULL CHECK (origin IN ('machine', 'staff')),
    -- draft: sin revisar (se muestra marcada como automática); reviewed: revisada.
    status       text NOT NULL CHECK (status IN ('draft', 'reviewed')),
    model        text,
    reviewed_by  text,
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (source_hash, lang),
    CHECK (lang <> source_lang),
    CHECK (status = 'draft' OR reviewed_by IS NOT NULL)
);
CREATE INDEX translations_scope_lang ON translations (scope, lang);

-- Cada traducción pagada (no las que salen de la caché), para los topes por
-- visitante y por mes. Del visitante solo queda una huella que cambia cada
-- día, como en el contacto: no sirve para seguir a nadie.
CREATE TABLE translation_usage (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    created_at  timestamptz NOT NULL DEFAULT now(),
    visitor     text NOT NULL,
    scope       text NOT NULL CHECK (scope IN ('catalog', 'forum')),
    chars       integer NOT NULL CHECK (chars >= 0)
);
CREATE INDEX translation_usage_when ON translation_usage (created_at);
CREATE INDEX translation_usage_visitor ON translation_usage (visitor, created_at);
