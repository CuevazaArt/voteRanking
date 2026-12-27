-- 0041: el sorteo de piezas únicas (Lucky Draw y sus Treasures).
--
-- Diseño elegido por Juan el 26 de diciembre de 2026, con sus 18 elecciones
-- (docs/SORTEO.md). APAGADO de origen: sin VR_SORTEO=1 nada escribe aquí.
--
--   - draws: cada sorteo, con las reglas que tenía al anunciarse, su lista
--     cerrada, el ledger de la suerte y el resultado.
--   - chain_draw_entries: cada entrada firmada por un fan, tal como se leyó de
--     la cadena, con la transacción entera (tercera regla de uso del ledger).
--   - draw_entrants: quién entró a cada sorteo al cerrar la lista, con cuántos
--     votos propios y boletos, y por qué quedó fuera quien quedó fuera.
--   - treasures: la pieza que salió de cada sorteo y la wallet que la ganó.
--   - draw_records: el acta de cada cierre de temporada, que firma el servidor
--     con una wallet aparte.
--
-- Lo que es público a propósito: la wallet de quien entra, cuántos votos
-- propios y boletos lleva, y la wallet que ganó. Lo decidió Juan ("Entra con
-- aviso"): quien oculta sus votos lo lee antes de firmar. Por quién votó nunca
-- se dice (docs/VOTO_OCULTO.md).
--
-- Para quitarlo todo:
--   DROP TABLE draw_records, treasures, draw_entrants, chain_draw_entries, draws;
--   DROP FUNCTION chain_draw_entries_are_kept();

CREATE TABLE draws (
    id               text PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9-]{0,95}$'),
    chain            text NOT NULL,
    kind             text NOT NULL CHECK (kind IN ('weekly', 'topic', 'crown')),
    topic_id         bigint REFERENCES topics,      -- solo la pieza de un tema
    -- La temporada que corre cuando cierra la lista: su número y cuándo termina.
    season_number    integer,
    season_ends_at   timestamptz,
    opens_at         timestamptz NOT NULL,
    closes_at        timestamptz NOT NULL,
    -- Las reglas con números, fijas desde que el sorteo se anuncia: van escritas
    -- en el boleto que firma cada fan y ya no cambian.
    -- Si solo vale la entrada que nació de una solicitud del sitio (con su sello), o
    -- también el pago mandado directo a la red con la nota del sorteo. Juan eligió
    -- "solo las del sitio" el 27 de diciembre de 2026.
    site_entries_only boolean NOT NULL DEFAULT true,
    -- El sello de las entradas del sitio sale de una llave propia de cada sorteo. Al
    -- anunciarlo se publica la huella de esa llave (seal_commit); al cerrar la lista
    -- se publica la llave (seal_key). Con ella, cualquiera comprueba en el ledger qué
    -- entradas traían el sello y rehace la lista. Antes del cierre nadie más la tiene.
    seal_commit      text NOT NULL,
    seal_key         text,
    votes_per_ticket integer NOT NULL CHECK (votes_per_ticket > 0),
    min_people       integer NOT NULL CHECK (min_people > 0),
    first_vote_days  integer NOT NULL CHECK (first_vote_days >= 0),
    wait_ledgers     integer NOT NULL CHECK (wait_ledgers > 0),
    state            text NOT NULL DEFAULT 'open' CHECK (state IN ('open', 'closed', 'drawn', 'void')),
    void_reason      text,
    -- Al cerrar la lista.
    closed_at        timestamptz,
    closing_ledger   bigint,   -- el primer ledger que cerró a la hora del cierre o después
    lucky_ledger     bigint,   -- closing_ledger + wait_ledgers
    entries          integer,  -- entradas firmadas antes del cierre, una por wallet
    people           integer,  -- personas con boleto
    tickets          integer,
    list_text        text,     -- la lista publicada, tal cual
    list_hash        text,     -- su huella SHA-256
    -- Al cerrar el ledger de la suerte.
    drawn_at         timestamptz,
    ledger_hash      text,
    attempt          integer,  -- 1, o más si quien salió ya había ganado y cedió su turno
    piece_hash       text,     -- la huella que señaló al ganador y pinta la pieza
    winning_position integer,  -- lugar del boleto ganador en la lista, desde 0
    winning_ticket   text,
    winner_wallet_id bigint REFERENCES wallets,
    winner_person    text,     -- de qué persona era la wallet ese día (mismo origen = una persona)
    CHECK ((kind = 'topic') = (topic_id IS NOT NULL)),
    CHECK (closes_at > opens_at),
    CHECK ((state = 'void') = (void_reason IS NOT NULL)),
    CHECK (state NOT IN ('closed', 'drawn') OR (list_hash IS NOT NULL AND lucky_ledger IS NOT NULL)),
    CHECK (state NOT IN ('closed', 'drawn') OR seal_key IS NOT NULL),
    CHECK (state <> 'drawn' OR (ledger_hash IS NOT NULL AND winning_ticket IS NOT NULL AND winner_wallet_id IS NOT NULL))
);
CREATE INDEX draws_by_state ON draws (state, closes_at);
CREATE UNIQUE INDEX draws_one_per_topic_close ON draws (topic_id, closes_at) WHERE kind = 'topic';
CREATE UNIQUE INDEX draws_one_per_close ON draws (kind, closes_at) WHERE kind <> 'topic';

-- Las entradas, como las dijo la cadena. Es una bitácora: solo se agrega.
CREATE TABLE chain_draw_entries (
    chain       text NOT NULL,
    tx_hash     text NOT NULL,
    block       bigint NOT NULL,
    tx_index    integer NOT NULL DEFAULT 0,
    close_time  timestamptz NOT NULL,          -- hora de la cadena, no la nuestra
    wallet_id   bigint NOT NULL REFERENCES wallets,
    amount      numeric(78, 0) NOT NULL CHECK (amount >= 0),
    draw        text NOT NULL,                 -- lo que dice la nota, sin interpretar
    -- El sello que traía la nota, sin comprobar. Lo pone el sitio al armar la entrada;
    -- un pago mandado directo a la red no lo trae. Si hace falta lo dice la regla del sorteo.
    seal        text NOT NULL DEFAULT '',
    tx_result   text NOT NULL DEFAULT 'tesSUCCESS',
    tx          jsonb NOT NULL,                -- la transacción entera, con sus notas y su resultado
    ingested_at timestamptz NOT NULL DEFAULT now(),
    -- Vacío: es de la red de hoy. Con número: la red que la tenía se reinició
    -- (chain_resets, migración 0038) y la entrada queda archivada, sin contar.
    reset_id    bigint REFERENCES chain_resets,
    PRIMARY KEY (chain, tx_hash)
);
CREATE INDEX chain_draw_entries_by_draw ON chain_draw_entries (draw, close_time, block, tx_index)
    WHERE reset_id IS NULL;

-- Lo que dijo la cadena no se edita ni se borra. Lo único que cambia es si la
-- entrada es de la red de hoy o de una que ya se reinició.
CREATE FUNCTION chain_draw_entries_are_kept() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF (NEW.chain, NEW.tx_hash, NEW.block, NEW.tx_index, NEW.close_time, NEW.wallet_id, NEW.amount,
            NEW.draw, NEW.seal, NEW.tx_result, NEW.tx, NEW.ingested_at)
           IS NOT DISTINCT FROM
           (OLD.chain, OLD.tx_hash, OLD.block, OLD.tx_index, OLD.close_time, OLD.wallet_id, OLD.amount,
            OLD.draw, OLD.seal, OLD.tx_result, OLD.tx, OLD.ingested_at)
        THEN
            RETURN NEW;
        END IF;
    END IF;
    RAISE EXCEPTION 'chain_draw_entries es de solo agregar: lo que dijo la cadena no se edita ni se borra'
        USING ERRCODE = 'restrict_violation';
END $$;

CREATE TRIGGER chain_draw_entries_are_kept
    BEFORE UPDATE OR DELETE ON chain_draw_entries
    FOR EACH ROW EXECUTE FUNCTION chain_draw_entries_are_kept();
CREATE TRIGGER chain_draw_entries_are_not_emptied
    BEFORE TRUNCATE ON chain_draw_entries
    FOR EACH STATEMENT EXECUTE FUNCTION chain_draw_entries_are_kept();

-- Quién entró a cada sorteo, anotado al cerrar la lista. Con esto cualquiera
-- rehace la lista publicada: una fila por wallet que firmó antes del cierre.
CREATE TABLE draw_entrants (
    draw_id   text NOT NULL REFERENCES draws ON DELETE CASCADE,
    wallet_id bigint NOT NULL REFERENCES wallets,
    tx_hash   text NOT NULL,       -- la entrada que contó: la primera de esa wallet
    entered_at timestamptz NOT NULL,
    own_votes integer NOT NULL,    -- votos propios vigentes de la temporada, al cerrar
    tickets   integer NOT NULL,    -- boletos con los que entró; 0 si quedó fuera
    person    text NOT NULL,       -- 'f:<cuenta que la fondeó>' o 'w:<wallet>'
    -- Por qué quedó fuera, si quedó: no_ticket, too_new, not_in_topic, banned, same_person,
    -- not_from_site (solo si la regla pide que la entrada nazca de una solicitud del sitio).
    left_out  text,
    PRIMARY KEY (draw_id, wallet_id),
    CHECK ((tickets = 0) = (left_out IS NOT NULL))
);

-- La pieza de cada sorteo y la wallet que la ganó. No es un token: es esta
-- fila. No hay nada en el sitio que la pase a otra wallet.
CREATE TABLE treasures (
    draw_id      text PRIMARY KEY REFERENCES draws,
    chain        text NOT NULL,
    address      text NOT NULL,
    kind         text NOT NULL CHECK (kind IN ('weekly', 'topic', 'crown')),
    piece_hash   text NOT NULL,
    name         text NOT NULL,
    -- La pieza de un tema lleva el medallón del candidato que respaldó el voto
    -- ganador. Solo se enseña si quien ganó no oculta sus votos.
    topic_id     bigint REFERENCES topics,
    candidate_id bigint REFERENCES topic_candidates,
    won_at       timestamptz NOT NULL
);
CREATE INDEX treasures_by_wallet ON treasures (chain, address);

-- El acta de cada cierre de temporada: la huella de las listas finales y de
-- los resultados, escrita en el ledger por la wallet de actas del proyecto.
CREATE TABLE draw_records (
    closes_at    timestamptz PRIMARY KEY,   -- el cierre de temporada
    chain        text NOT NULL,
    season_number integer,                  -- la temporada que cerró
    text         text NOT NULL,             -- lo que dice el acta, renglón por renglón
    hash         text NOT NULL,             -- su huella SHA-256
    memo         text NOT NULL,             -- los datos de la nota que va en la transacción
    -- La nota como se firmó: los datos y, debajo, la imagen que celebra el cierre.
    note         text,
    created_at   timestamptz NOT NULL DEFAULT now(),
    -- La transacción, cuando la wallet de actas la firma.
    account      text,
    tx_hash      text,
    last_ledger  bigint,                    -- el último ledger en el que podía entrar
    submitted_at timestamptz,
    attempts     integer NOT NULL DEFAULT 0,
    validated_at timestamptz,
    ledger       bigint,
    tx           jsonb                      -- la transacción entera, firmada (regla 3)
);
