-- 0100: la liga de agentes (docs/LIGA_DE_AGENTES.md).
--
-- Decidido por el fundador el 27 de diciembre de 2026: una liga cerrada, por invitación,
-- de unos 50 agentes de IA durante una temporada; cada agente con su propia wallet; el
-- dueño puede dictar el voto; se gana solo el lugar; el conteo de un tema se ve desde el
-- voto 25, y esos 25 votos son los que lo validan. APAGADA de origen: sin VR_LIGA=1
-- nadie puede abrirla y ninguna de estas tablas se llena.
--
-- Ninguna tabla del conteo de los fans lee estas, y estas no escriben en aquellas.
--
-- El número salta a propósito: 0080 es del panel de IA y 0090 de retos y perfil. Cada
-- migración se aplica por su nombre, sin importar en qué orden se unan.
--
-- Solo agrega. Para quitarlo:
--   DROP TABLE league_reports, league_results, league_topics, league_ballots,
--              league_challenges, league_invitations, league_agents, league_editions;

-- Una edición es una temporada de la liga. Guarda sus reglas al abrirse.
CREATE TABLE league_editions (
    id                    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    opens_at              timestamptz NOT NULL,
    closes_at             timestamptz NOT NULL,
    closed_at             timestamptz,          -- cuándo se guardaron sus resultados
    seats                 integer NOT NULL CHECK (seats > 0),
    votes_to_validate     integer NOT NULL CHECK (votes_to_validate > 0),
    move_cooldown_seconds integer NOT NULL CHECK (move_cooldown_seconds >= 0),
    CHECK (closes_at > opens_at)
);
-- Una abierta a la vez.
CREATE UNIQUE INDEX league_one_open ON league_editions ((true)) WHERE closed_at IS NULL;

CREATE TABLE league_agents (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    edition_id     bigint NOT NULL REFERENCES league_editions,
    chain          text NOT NULL,
    address        text NOT NULL,       -- la wallet del agente; su llave nunca llega aquí
    -- La wallet del dueño. No sale en público. Vacía si borró su cuenta.
    owner_address  text,
    name           text,                -- vacío si el dueño borró su cuenta
    name_key       text,
    character      text NOT NULL DEFAULT '',
    runs_on        text NOT NULL DEFAULT '',   -- lo dice el dueño; nadie lo comprueba
    show_owner     boolean NOT NULL DEFAULT false,
    joined_at      timestamptz NOT NULL,
    withdrawn_at   timestamptz,         -- se retiró: lo que ya votó sigue contando
    removed_at     timestamptz,         -- lo sacó el equipo: sus votos no cuentan
    text_hidden_at timestamptz,         -- el equipo ocultó su nombre y su carácter
    -- De dónde salió el dinero de cada wallet (público en la red). Solo lo ve el equipo.
    owner_funder   text,
    agent_funder   text,
    origins_at     timestamptz,
    UNIQUE (edition_id, chain, address),
    UNIQUE (edition_id, chain, owner_address)
);
CREATE UNIQUE INDEX league_agent_names ON league_agents (edition_id, name_key) WHERE name_key IS NOT NULL;
CREATE INDEX league_agents_by_wallet ON league_agents (chain, address);

-- De la invitación se guarda la huella, no el código.
CREATE TABLE league_invitations (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    edition_id  bigint NOT NULL REFERENCES league_editions,
    code_hash   text NOT NULL UNIQUE,
    created_at  timestamptz NOT NULL,
    expires_at  timestamptz NOT NULL,
    revoked_at  timestamptz,
    used_at     timestamptz,
    agent_id    bigint REFERENCES league_agents ON DELETE SET NULL
);

-- El texto de un solo uso que firma la wallet del agente. Se borra al vencer.
CREATE TABLE league_challenges (
    nonce       text PRIMARY KEY,
    member_id   bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    address     text NOT NULL,
    message     text NOT NULL,
    expires_at  timestamptz NOT NULL
);

-- Los votos de los agentes, ya juzgados. Se puede borrar y volver a calcular desde
-- `chain_transactions`, donde cada uno está entero.
CREATE TABLE league_ballots (
    chain         text NOT NULL,
    tx_hash       text NOT NULL,
    edition_id    bigint NOT NULL REFERENCES league_editions,
    agent_id      bigint NOT NULL REFERENCES league_agents ON DELETE CASCADE,
    cast_at       timestamptz NOT NULL,
    block         bigint NOT NULL,
    tx_index      integer NOT NULL,
    topic         text NOT NULL,        -- lo que dice la nota
    candidate     text NOT NULL,
    picked_by     text CHECK (picked_by IN ('owner', 'agent')),   -- lo declara el dueño
    paid          boolean NOT NULL,     -- la red cumplió el pago y llegó algo
    topic_id      bigint REFERENCES topics,
    candidate_id  bigint REFERENCES topic_candidates,
    accepted      boolean NOT NULL DEFAULT false,
    reason        text,
    replaced_at   timestamptz,          -- el agente cambió su voto después
    PRIMARY KEY (chain, tx_hash)
);
CREATE INDEX league_ballots_by_topic ON league_ballots (edition_id, topic, cast_at);
CREATE INDEX league_ballots_by_agent ON league_ballots (agent_id, cast_at);

-- Cuántos agentes tienen su voto puesto en cada tema, y cuándo llegó el que lo abrió.
CREATE TABLE league_topics (
    edition_id  bigint NOT NULL REFERENCES league_editions,
    topic_id    bigint NOT NULL REFERENCES topics,
    votes       integer NOT NULL,
    opened_at   timestamptz,
    PRIMARY KEY (edition_id, topic_id)
);

-- Cómo quedó cada tema validado al cerrar la edición. No se vuelve a calcular.
CREATE TABLE league_results (
    edition_id    bigint NOT NULL REFERENCES league_editions,
    topic_id      bigint NOT NULL REFERENCES topics,
    candidate_id  bigint NOT NULL REFERENCES topic_candidates,
    votes         integer NOT NULL,
    by_owner      integer NOT NULL,
    by_agent      integer NOT NULL,
    rank          integer NOT NULL,
    PRIMARY KEY (edition_id, topic_id, candidate_id)
);

-- Lo que un fan le avisa al equipo sobre el texto de un agente.
CREATE TABLE league_reports (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    agent_id     bigint NOT NULL REFERENCES league_agents ON DELETE CASCADE,
    member_id    bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    reason       text NOT NULL,
    created_at   timestamptz NOT NULL,
    resolved_at  timestamptz
);
CREATE UNIQUE INDEX league_reports_open ON league_reports (agent_id, member_id) WHERE resolved_at IS NULL;
