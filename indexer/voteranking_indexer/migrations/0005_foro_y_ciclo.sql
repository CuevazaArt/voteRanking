-- 0005: el foro y el ciclo de vida de cada ranking.
--
-- Decidido por el fundador el 14 de diciembre de 2026 ("Construye con las
-- cuatro"):
--   1. El foro vive en este mismo servicio y esta misma base.
--   2. Se entra firmando con la wallet un reto de un solo uso, sin pagar
--      nada; la sesión dura 30 días.
--   3. Roles fan, moderador y admin. Los mensajes salen al instante y se
--      moderan después: reportar, cola, ocultar sin borrar, todo registrado.
--   4. A XRPL solo va la huella de la lista final de cada ronda. Lo escrito
--      en el foro nunca va a la cadena.
--
-- Privacidad desde el diseño: del fan solo se guarda su wallet (que ya es
-- pública en la cadena), lo que escribe y lo que hace en el foro. Las
-- sesiones se guardan como huella del token, nunca el token.

-- ---- Personas del foro ----

CREATE TABLE forum_members (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    chain        text NOT NULL,
    address      text NOT NULL,
    role         text NOT NULL DEFAULT 'fan' CHECK (role IN ('fan', 'moderator', 'admin')),
    -- Silenciado: puede leer, no puede escribir, hasta esa fecha.
    muted_until  timestamptz,
    created_at   timestamptz NOT NULL DEFAULT now(),
    last_seen_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (chain, address)
);

-- Retos de inicio de sesión: un número de un solo uso que la wallet firma.
CREATE TABLE auth_challenges (
    nonce      text PRIMARY KEY,
    chain      text NOT NULL,
    address    text NOT NULL,
    message    text NOT NULL,                  -- el texto exacto que la wallet firma
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    used_at    timestamptz
);

CREATE INDEX auth_challenges_expires ON auth_challenges (expires_at);
CREATE INDEX auth_challenges_live ON auth_challenges (chain, address) WHERE used_at IS NULL;

CREATE TABLE forum_sessions (
    token_hash text PRIMARY KEY,               -- SHA-256 del token; el token no se guarda
    member_id  bigint NOT NULL REFERENCES forum_members,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    -- "wallet" si firmó; "practice" solo en desarrollo, nunca en producción.
    method     text NOT NULL DEFAULT 'wallet' CHECK (method IN ('wallet', 'practice'))
);

CREATE INDEX forum_sessions_member ON forum_sessions (member_id);

-- ---- Rondas: fin de la postulación y verificación de la huella ----

ALTER TABLE ranking_rounds
    ADD COLUMN nominations_close_at timestamptz,
    ADD COLUMN list_closed_at       timestamptz,   -- cuándo se cerró de verdad la lista
    ADD COLUMN list_text            text,          -- el texto canónico de la huella
    ADD COLUMN list_verified_at     timestamptz,   -- cuándo se comprobó en la cadena
    ADD CONSTRAINT ranking_rounds_nomination_window CHECK (
        nominations_close_at IS NULL OR opens_at IS NULL OR nominations_close_at > opens_at),
    ADD CONSTRAINT ranking_rounds_curation_after_nomination CHECK (
        nominations_close_at IS NULL OR closes_at IS NULL OR closes_at >= nominations_close_at);

-- Las rondas que ya existían vinieron del catálogo: su lista ya está cerrada.
UPDATE ranking_rounds SET list_closed_at = COALESCE(closes_at, opens_at, now()) WHERE list_closed_at IS NULL;

-- Un ranking tiene una sola ronda sin cerrar a la vez.
CREATE UNIQUE INDEX ranking_rounds_one_open ON ranking_rounds (ranking_id) WHERE list_closed_at IS NULL;

-- ---- Hilos y mensajes ----

CREATE TABLE forum_threads (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- discussion: conversación libre. nomination: la discusión de una
    -- postulación. ranking_proposal: un fan propone un ranking nuevo.
    kind        text NOT NULL CHECK (kind IN ('discussion', 'nomination', 'ranking_proposal')),
    ranking_id  bigint REFERENCES rankings,
    title       text NOT NULL CHECK (length(title) BETWEEN 3 AND 140),
    author_id   bigint NOT NULL REFERENCES forum_members,
    created_at  timestamptz NOT NULL DEFAULT now(),
    last_post_at timestamptz NOT NULL DEFAULT now(),
    post_count  integer NOT NULL DEFAULT 0,
    hidden_at   timestamptz,                   -- oculto por moderación (no se borra)
    hidden_reason text,
    locked_at   timestamptz                    -- cerrado: ya no recibe respuestas
);

CREATE INDEX forum_threads_recent ON forum_threads (last_post_at DESC, id DESC);
CREATE INDEX forum_threads_ranking ON forum_threads (ranking_id, last_post_at DESC);

CREATE TABLE forum_posts (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    thread_id   bigint NOT NULL REFERENCES forum_threads,
    author_id   bigint NOT NULL REFERENCES forum_members,
    body        text NOT NULL CHECK (length(body) <= 5000),
    created_at  timestamptz NOT NULL DEFAULT now(),
    edited_at   timestamptz,
    -- Oculto por moderación: el texto se guarda para revisarlo.
    hidden_at   timestamptz,
    hidden_reason text,
    -- Borrado por su autor: el texto se vacía de verdad (derecho a retirar
    -- lo que uno escribió); queda solo la marca de que hubo un mensaje.
    deleted_at  timestamptz,
    CHECK (deleted_at IS NULL OR body = '')
);

CREATE INDEX forum_posts_thread ON forum_posts (thread_id, id);
CREATE INDEX forum_posts_author ON forum_posts (author_id, created_at DESC);

-- ---- Postulaciones ----

CREATE TABLE nominations (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    round_id      bigint NOT NULL REFERENCES ranking_rounds,
    thread_id     bigint NOT NULL UNIQUE REFERENCES forum_threads,
    name          text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
    -- Si postula algo que ya existe en la red, el nodo; si no, el slug que
    -- tendrá al aprobarse (lo fija el curador).
    node_id       bigint REFERENCES nodes,
    slug          slug,
    nominated_by  bigint NOT NULL REFERENCES forum_members,
    created_at    timestamptz NOT NULL DEFAULT now(),
    status        text NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'approved', 'merged', 'rejected', 'withdrawn')),
    merged_into   bigint REFERENCES nominations,
    decided_by    bigint REFERENCES forum_members,
    decided_at    timestamptz,
    decision_reason text,
    CHECK (status <> 'merged' OR merged_into IS NOT NULL),
    CHECK (status <> 'approved' OR slug IS NOT NULL OR node_id IS NOT NULL)
);

CREATE INDEX nominations_round ON nominations (round_id, status);
-- No se postula dos veces lo mismo en una ronda (por nombre plegado).
CREATE UNIQUE INDEX nominations_unique_name ON nominations (round_id, vr_fold(name))
    WHERE status IN ('pending', 'approved');

-- Apoyos a una postulación: señal para los curadores, fuera de la cadena.
CREATE TABLE nomination_supports (
    nomination_id bigint NOT NULL REFERENCES nominations,
    member_id     bigint NOT NULL REFERENCES forum_members,
    created_at    timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (nomination_id, member_id)
);

-- ---- Moderación ----

CREATE TABLE forum_reports (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    target_kind  text NOT NULL CHECK (target_kind IN ('post', 'thread')),
    target_id    bigint NOT NULL,
    reporter_id  bigint NOT NULL REFERENCES forum_members,
    reason       text NOT NULL CHECK (reason IN ('spam', 'abuse', 'off_topic', 'illegal', 'rights', 'other')),
    note         text NOT NULL DEFAULT '' CHECK (length(note) <= 500),
    created_at   timestamptz NOT NULL DEFAULT now(),
    resolved_at  timestamptz,
    resolved_by  bigint REFERENCES forum_members,
    resolution   text CHECK (resolution IN ('hidden', 'kept')),
    UNIQUE (target_kind, target_id, reporter_id)
);

CREATE INDEX forum_reports_open ON forum_reports (target_kind, target_id) WHERE resolved_at IS NULL;

-- Registro de moderación: público y de solo agregar. Nunca muestra quién
-- reportó; sí quién decidió, qué y por qué.
CREATE TABLE moderation_log (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    at          timestamptz NOT NULL DEFAULT now(),
    actor_id    bigint REFERENCES forum_members,  -- NULL: el sistema (p. ej., ocultado por reportes)
    action      text NOT NULL,
    target_kind text NOT NULL,
    target_id   bigint,
    reason      text NOT NULL DEFAULT '',
    details     jsonb NOT NULL DEFAULT '{}'
);

CREATE INDEX moderation_log_recent ON moderation_log (at DESC, id DESC);

CREATE FUNCTION moderation_log_append_only() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'moderation_log es de solo agregar: lo decidido no se reescribe'
        USING ERRCODE = 'restrict_violation';
END $$;

CREATE TRIGGER moderation_log_append_only
    BEFORE UPDATE OR DELETE ON moderation_log
    FOR EACH ROW EXECUTE FUNCTION moderation_log_append_only();
