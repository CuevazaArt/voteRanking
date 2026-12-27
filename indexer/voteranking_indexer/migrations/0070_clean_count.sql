-- 0070: Clean Count, los casos de quien finge ser muchos, a la vista.
--
-- Decidido por el fundador el 27 de diciembre de 2026, en nueve respuestas
-- (docs/CLEAN_COUNT.md): una sola invitación privada a dejarlo, que vale hasta el
-- cierre de la temporada; si el grupo se detiene, queda un voto por tema para todos;
-- si reincide, expulsión y caso público con sus wallets, salvo las de 13 a 17 años.
-- Los fans avisan en privado y quien acierta gana un sello. Apagado mientras no
-- exista VR_CLEAN_COUNT=1: sin él, ninguna de estas tablas se llena.
--
-- Solo agrega. Para quitarlo:
--   DROP TABLE clean_seals, clean_signals, clean_corrections, clean_case_votes, clean_case_wallets, clean_cases;
--   ALTER TABLE wallet_sanctions DROP COLUMN warning_ends_at;

-- Hasta cuándo vale una advertencia. Vacío: no caduca (las de antes de Clean Count).
ALTER TABLE wallet_sanctions ADD COLUMN warning_ends_at timestamptz;

-- Un caso: un grupo de wallets que el equipo juzgó junto.
CREATE TABLE clean_cases (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    chain        text NOT NULL,
    -- La cuenta que las fondeó, si el grupo salió de ahí. Solo la ve el equipo.
    funder       text,
    opened_at    timestamptz NOT NULL,   -- cuándo se les invitó a dejarlo
    expires_at   timestamptz NOT NULL,   -- el cierre de esa temporada
    -- El grupo se detuvo: cuenta un voto por tema entre todos (engine.py).
    one_vote_at  timestamptz,
    banned_at    timestamptz,
    published_at timestamptz,            -- el admin publicó el caso, a mano
    trick        text CHECK (trick IN ('crowd', 'choir', 'cardboard')),
    CHECK (published_at IS NULL OR (banned_at IS NOT NULL AND trick IS NOT NULL)),
    CHECK (expires_at > opened_at)
);
CREATE INDEX clean_cases_live ON clean_cases (chain, expires_at);

CREATE TABLE clean_case_wallets (
    case_id   bigint NOT NULL REFERENCES clean_cases ON DELETE CASCADE,
    address   text NOT NULL,
    joined_at timestamptz NOT NULL,
    -- Se cuenta en el total, pero su dirección no se enseña. No se guarda por qué.
    unlisted  boolean NOT NULL DEFAULT false,
    lifted_at timestamptz,               -- fue un error del equipo: ya no está en el caso
    PRIMARY KEY (case_id, address)
);
CREATE INDEX clean_case_wallets_by_address ON clean_case_wallets (address);

-- Los votos que se le quitaron al caso al expulsarlo. Lo público es la suma del
-- grupo por candidato; qué votó cada wallet no sale de aquí (docs/VOTO_OCULTO.md).
CREATE TABLE clean_case_votes (
    case_id      bigint NOT NULL REFERENCES clean_cases ON DELETE CASCADE,
    address      text NOT NULL,
    candidate_id bigint NOT NULL REFERENCES topic_candidates ON DELETE CASCADE,
    votes        integer NOT NULL CHECK (votes > 0),
    PRIMARY KEY (case_id, address, candidate_id)
);

-- "Nos equivocamos": lo que se devolvió de un caso que ya era público.
CREATE TABLE clean_corrections (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id    bigint NOT NULL REFERENCES clean_cases ON DELETE CASCADE,
    at         timestamptz NOT NULL,
    wallets    integer NOT NULL CHECK (wallets > 0),
    votes      integer NOT NULL CHECK (votes >= 0)
);
CREATE INDEX clean_corrections_by_case ON clean_corrections (case_id);

-- La señal privada de un fan: un tema y qué le pareció raro, nunca a quién.
CREATE TABLE clean_signals (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id   bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    topic_id    bigint NOT NULL REFERENCES topics ON DELETE CASCADE,
    kind        text NOT NULL CHECK (kind IN ('burst', 'new_wallets', 'asked', 'other')),
    created_at  timestamptz NOT NULL,
    status      text NOT NULL DEFAULT 'checking' CHECK (status IN ('checking', 'confirmed', 'not_proven')),
    answered_at timestamptz,
    case_id     bigint REFERENCES clean_cases ON DELETE SET NULL,
    CHECK ((status = 'checking') = (answered_at IS NULL))
);
-- Una por tema y persona mientras el equipo la revisa.
CREATE UNIQUE INDEX clean_signals_open ON clean_signals (member_id, topic_id) WHERE status = 'checking';
CREATE INDEX clean_signals_by_member ON clean_signals (member_id, created_at);
CREATE INDEX clean_signals_by_topic ON clean_signals (topic_id) WHERE status = 'checking';

-- El sello Keen Eye: uno por temporada, para quien acertó.
CREATE TABLE clean_seals (
    member_id      bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    season_ends_at timestamptz NOT NULL,
    season         integer NOT NULL,
    earned_at      timestamptz NOT NULL,
    PRIMARY KEY (member_id, season_ends_at)
);
