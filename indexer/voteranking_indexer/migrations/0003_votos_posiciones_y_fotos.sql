-- 0003: votos, posiciones y fotos por temporada.
--
-- Todo lo de este archivo es estado calculado: sale de repasar la bitácora
-- de la cadena (chain_votes) contra el catálogo, en orden, con las reglas
-- del lector. Si una regla cambia, se borra y se vuelve a calcular con
-- `python -m voteranking_indexer rebuild`; la bitácora no se toca.

-- El veredicto del lector sobre cada pago de voto: si contó, y si no, por qué.
CREATE TABLE votes (
    chain        text NOT NULL,
    tx_hash      text NOT NULL,
    wallet_id    bigint NOT NULL REFERENCES wallets,
    cast_at      timestamptz NOT NULL,          -- hora de la cadena
    accepted     boolean NOT NULL,
    reason       text,                          -- por qué no contó (vacío si contó)
    ranking_id   bigint REFERENCES rankings,
    season_id    bigint REFERENCES seasons,
    candidate_id bigint REFERENCES ranking_candidates,
    kind         text CHECK (kind IN ('free', 'paid')),
    vote_number  integer,                       -- 1 = gratis; 2, 3... = pagados de la temporada
    cost         numeric(78, 0),                -- lo que costaba ese voto
    weight       numeric NOT NULL DEFAULT 1,    -- cuánto vale el voto en el conteo
    -- Mover el voto gratis: el voto anterior no se borra; se marca cuándo
    -- dejó de estar vigente y qué voto lo reemplazó.
    moved_from_tx  text,
    replaced_at    timestamptz,
    replaced_by_tx text,
    PRIMARY KEY (chain, tx_hash),
    FOREIGN KEY (chain, tx_hash) REFERENCES chain_votes,
    CHECK (accepted = (reason IS NULL)),
    CHECK (NOT accepted OR (ranking_id IS NOT NULL AND season_id IS NOT NULL
                            AND candidate_id IS NOT NULL AND kind IS NOT NULL)),
    CHECK ((replaced_at IS NULL) = (replaced_by_tx IS NULL)),
    -- Solo el voto gratis se mueve; los pagados son fijos en su temporada.
    CHECK (replaced_at IS NULL OR (accepted AND kind = 'free'))
);

-- El candado central: una wallet tiene, como mucho, un voto gratis vigente
-- por temporada (y cada temporada es de un solo ranking).
CREATE UNIQUE INDEX votes_one_free_in_force
    ON votes (wallet_id, season_id)
    WHERE accepted AND kind = 'free' AND replaced_at IS NULL;

CREATE INDEX votes_in_force ON votes (season_id, candidate_id)
    WHERE accepted AND replaced_at IS NULL;
CREATE INDEX votes_wallet_season ON votes (wallet_id, season_id) WHERE accepted;
CREATE INDEX votes_recent ON votes (cast_at DESC) WHERE accepted;

-- El orden de un ranking en una temporada, con los miembros que ya habían
-- entrado en el momento `members_as_of`. Es la única definición del orden:
-- la usan las vistas, la historia de posiciones y las fotos.
--
-- Cuentan los votos vigentes (aceptados y no reemplazados). Los empates se
-- resuelven así: primero quien entró antes al ranking (por eso un miembro
-- nuevo, sin votos, queda abajo), luego quien recibió antes su primer voto.
CREATE FUNCTION season_standings_at(p_season bigint, members_as_of timestamptz)
RETURNS TABLE (
    candidate_id  bigint,
    node_id       bigint,
    votes         numeric,
    free_votes    numeric,
    paid_votes    numeric,
    fans          bigint,
    first_vote_at timestamptz,
    "position"    integer
)
LANGUAGE sql STABLE AS $$
    SELECT rc.id,
           rc.node_id,
           COALESCE(t.votes, 0),
           COALESCE(t.free_votes, 0),
           COALESCE(t.paid_votes, 0),
           COALESCE(t.fans, 0),
           t.first_vote_at,
           (row_number() OVER (
               ORDER BY COALESCE(t.votes, 0) DESC, rc.joined_at, t.first_vote_at NULLS LAST, rc.id
           ))::integer
    FROM seasons s
    JOIN ranking_candidates rc
      ON rc.ranking_id = s.ranking_id
     AND rc.joined_at <= members_as_of
     AND (rc.retired_at IS NULL OR rc.retired_at > s.starts_at)
    LEFT JOIN (
        SELECT v.candidate_id,
               sum(v.weight)                                 AS votes,
               COALESCE(sum(v.weight) FILTER (WHERE v.kind = 'free'), 0) AS free_votes,
               COALESCE(sum(v.weight) FILTER (WHERE v.kind = 'paid'), 0) AS paid_votes,
               count(DISTINCT v.wallet_id)                   AS fans,
               min(v.cast_at)                                AS first_vote_at
        FROM votes v
        WHERE v.season_id = p_season AND v.accepted AND v.replaced_at IS NULL
        GROUP BY v.candidate_id
    ) t ON t.candidate_id = rc.id
    WHERE s.id = p_season
$$;

-- Vista "de hoy" de cualquier temporada: sus votos vigentes ahora mismo.
-- Para una temporada ya cerrada da su resultado final.
CREATE VIEW season_standings AS
SELECT s.id AS season_id, s.ranking_id, s.number AS season_number, st.*
FROM seasons s
CROSS JOIN LATERAL season_standings_at(
    s.id, LEAST(now(), COALESCE(s.ends_at, 'infinity'::timestamptz))
) st
WHERE s.starts_at <= now();

-- Vista histórica, de todos los tiempos: la suma de lo que quedó vigente en
-- cada temporada. Un voto gratis que se movió cuenta una sola vez, donde
-- terminó.
CREATE VIEW alltime_standings AS
SELECT t.*,
       (row_number() OVER (
           PARTITION BY t.ranking_id
           ORDER BY t.votes DESC, t.joined_at, t.first_vote_at NULLS LAST, t.candidate_id
       ))::integer AS "position"
FROM (
    SELECT rc.ranking_id,
           rc.id AS candidate_id,
           rc.node_id,
           rc.joined_at,
           COALESCE(sum(v.weight), 0)   AS votes,
           count(DISTINCT v.wallet_id)  AS fans,
           count(DISTINCT v.season_id)  AS seasons,
           min(v.cast_at)               AS first_vote_at
    FROM ranking_candidates rc
    LEFT JOIN votes v
      ON v.candidate_id = rc.id AND v.accepted AND v.replaced_at IS NULL
    WHERE rc.joined_at <= now()
    GROUP BY rc.id
) t;

-- Posición actual de cada miembro en cada temporada, guardada para detectar
-- cambios sin recalcular la historia entera.
CREATE TABLE standings (
    season_id    bigint NOT NULL REFERENCES seasons,
    candidate_id bigint NOT NULL REFERENCES ranking_candidates,
    "position"   integer NOT NULL,
    votes        numeric NOT NULL,
    updated_at   timestamptz NOT NULL,
    PRIMARY KEY (season_id, candidate_id)
);

-- Historia de posiciones: una fila cada vez que un miembro cambia de
-- posición o de votos. Con esto se dibuja cómo sube y baja cada uno.
CREATE TABLE position_history (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    season_id    bigint NOT NULL REFERENCES seasons,
    candidate_id bigint NOT NULL REFERENCES ranking_candidates,
    at           timestamptz NOT NULL,
    "position"   integer NOT NULL,
    votes        numeric NOT NULL,
    -- El voto que causó el cambio; vacío cuando fue el inicio de la
    -- temporada o la entrada de un miembro nuevo.
    chain        text,
    tx_hash      text
);

CREATE INDEX position_history_season ON position_history (season_id, at, id);
CREATE INDEX position_history_candidate ON position_history (candidate_id, at, id);

-- Foto de cada temporada al cerrar: el resultado final, con una huella
-- (hash) que cualquiera puede recalcular leyendo la cadena.
CREATE TABLE season_snapshots (
    season_id   bigint PRIMARY KEY REFERENCES seasons,
    taken_at    timestamptz NOT NULL,
    total_votes numeric NOT NULL,
    hash        text NOT NULL
);

CREATE TABLE season_snapshot_rows (
    season_id    bigint NOT NULL REFERENCES season_snapshots ON DELETE CASCADE,
    candidate_id bigint NOT NULL REFERENCES ranking_candidates,
    "position"   integer NOT NULL,
    votes        numeric NOT NULL,
    free_votes   numeric NOT NULL,
    paid_votes   numeric NOT NULL,
    fans         bigint NOT NULL,
    PRIMARY KEY (season_id, candidate_id)
);
