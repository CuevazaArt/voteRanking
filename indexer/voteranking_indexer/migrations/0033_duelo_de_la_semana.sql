-- 0033: el duelo de la semana en el Jury Room (docs/FORO_Y_CICLO.md, sección 12).
--
-- Pedido por el fundador el 24 de diciembre de 2026 (tomar las funciones
-- que funcionan en los foros con más éxito). Dos candidatos del mismo ranking, una semana y
-- una conversación fijada. Lo elige el admin mientras dure la alfa.
--
-- El duelo no guarda votos: se cuentan los del ranking (tabla `votes`). `result`
-- guarda la cuenta final, en totales, porque un reinicio de la Testnet vacía
-- esa tabla; nunca dice quién votó por quién.
--
-- Solo agrega. Para quitarlo:
--   DROP TABLE weekly_duels;

CREATE TABLE weekly_duels (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ranking_id   bigint NOT NULL REFERENCES rankings ON DELETE CASCADE,
    left_id      bigint NOT NULL REFERENCES ranking_candidates ON DELETE CASCADE,
    right_id     bigint NOT NULL REFERENCES ranking_candidates ON DELETE CASCADE,
    -- Con esto nace su conversación el día que abre.
    title        text NOT NULL,
    body         text NOT NULL,
    lang         text NOT NULL DEFAULT 'en',
    opens_at     timestamptz NOT NULL,
    closes_at    timestamptz NOT NULL,
    created_by   bigint NOT NULL REFERENCES forum_members,
    created_at   timestamptz NOT NULL,
    cancelled_at timestamptz,
    -- Vacío hasta que alguien visita el Jury Room ya empezada la semana.
    thread_id    bigint UNIQUE REFERENCES forum_threads ON DELETE SET NULL,
    result       jsonb,
    CHECK (left_id <> right_id),
    CHECK (closes_at > opens_at),
    -- Uno a la vez: dos duelos vigentes no comparten ni un minuto.
    CONSTRAINT weekly_duels_one_at_a_time
        EXCLUDE USING gist (tstzrange(opens_at, closes_at) WITH &&) WHERE (cancelled_at IS NULL)
);
CREATE INDEX weekly_duels_by_date ON weekly_duels (opens_at DESC) WHERE cancelled_at IS NULL;

-- A quién le contestaron (el aviso dentro del sitio busca por aquí).
CREATE INDEX forum_posts_by_reply ON forum_posts (reply_to) WHERE reply_to IS NOT NULL;
