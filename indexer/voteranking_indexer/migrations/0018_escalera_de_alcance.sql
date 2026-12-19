-- 0018: la escalera de alcance para el odio y el retiro inmediato.
--
-- Postura del fundador (19 de diciembre de 2026, revisión de ataques): cada
-- quien publica en su nombre; el sitio se deslinda en los términos y reduce
-- al máximo el alcance de quien incurre en odio. Propuesta aprobada como
-- punto de partida ("sujeta a ajustes ... seguimos en alpha"):
--
--   1ª falta confirmada: el mensaje se pliega y pierde su tarjeta para compartir.
--   2ª: sus mensajes nuevos solo los ven él y el equipo hasta que se aprueben.
--   3ª: fuera del foro (ya no escribe).
--
-- Las amenazas, la exposición de datos personales y el material de abuso
-- infantil se retiran al recibir el aviso: el texto se borra de verdad y la
-- falta cuenta. docs/COMENTARIOS.md y docs/SANCIONES.md.

ALTER TABLE forum_posts
    -- Plegado por una falta confirmada: se lee si uno lo abre, no se comparte.
    ADD COLUMN folded_at  timestamptz,
    -- Escrito con revisión previa: solo lo ven su autor y el equipo hasta aprobarlo.
    ADD COLUMN pending_at timestamptz,
    -- Retirado por el equipo (amenaza, datos personales…): el texto se vació.
    ADD COLUMN removed_at timestamptz,
    ADD CONSTRAINT forum_posts_removed_is_empty CHECK (removed_at IS NULL OR body = '');

ALTER TABLE forum_members
    -- Desde la 2ª falta: lo nuevo que escriba espera aprobación.
    ADD COLUMN review_required_at timestamptz,
    -- Desde la 3ª falta: ya no escribe en el foro.
    ADD COLUMN forum_banned_at    timestamptz;

CREATE TABLE forum_strikes (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id  bigint NOT NULL REFERENCES forum_members,
    post_id    bigint REFERENCES forum_posts,
    kind       text NOT NULL CHECK (kind IN ('fault', 'removed')),
    category   text NOT NULL DEFAULT '',
    at         timestamptz NOT NULL,
    by_id      bigint REFERENCES forum_members,
    UNIQUE (post_id)
);
CREATE INDEX forum_strikes_by_member ON forum_strikes (member_id);

-- Cuántos mensajes ocultaron los reportes en el día (tope diario, ver forum.py).
CREATE INDEX moderation_log_auto_hide ON moderation_log (at) WHERE action = 'auto_hide';
