-- 0038: los votos leídos, a salvo de un reinicio de la red de pruebas.
--
-- Tercera regla de uso del ledger, adoptada por Juan el 26 de diciembre de 2026
-- (docs/DATOS_EN_RED.md, sección 1 bis): "Si la red se reinicia, la copia se
-- archiva y no se borra". Hasta aquí, un reinicio de la Testnet se llevaba la
-- bitácora entera (Store.forget_chain) y solo quedaban los resultados de las
-- temporadas cerradas (0027). Justo antes de olvidarla, engine.archive_votes
-- copia aquí cada pago con su veredicto. El conteo sigue empezando de cero:
-- nada de lo que se cuenta o se enseña lee estas tablas.
--
-- Guarda la wallet de cada voto, como la bitácora. Ninguna lectura pública la usa.

-- Cada vez que se olvidó la cadena.
CREATE TABLE chain_resets (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reset_at      timestamptz NOT NULL DEFAULT now(),
    chain         text,      -- la red que se reinició; vacía si fue el comando resync
    read_to       bigint,    -- hasta qué bloque se había leído
    network_block bigint,    -- el último bloque de la red ya reiniciada
    votes         bigint NOT NULL  -- cuántos pagos tenía la bitácora
);

CREATE TABLE archived_votes (
    reset_id     bigint NOT NULL REFERENCES chain_resets,  -- la última vez que se olvidó
    -- Lo que dijo la cadena: las mismas columnas que chain_votes.
    chain        text NOT NULL,
    tx_hash      text NOT NULL,
    block        bigint NOT NULL,
    tx_index     integer NOT NULL,
    close_time   timestamptz NOT NULL,
    wallet_id    bigint NOT NULL REFERENCES wallets,
    amount       numeric(78, 0) NOT NULL,
    memo_version smallint NOT NULL,
    community    text,
    topic        text NOT NULL,
    candidate    text NOT NULL,
    memo         jsonb NOT NULL,
    ingested_at  timestamptz NOT NULL,
    tx_result    text NOT NULL,
    -- El veredicto que tenía ese día: las mismas columnas que votes.
    accepted       boolean,
    reason         text,
    topic_id       bigint REFERENCES topics,
    season_id      bigint REFERENCES seasons,
    candidate_id   bigint REFERENCES topic_candidates,
    kind           text,
    vote_number    integer,
    cost           numeric(78, 0),
    weight         numeric,
    moved_from_tx  text,
    replaced_at    timestamptz,
    replaced_by_tx text,
    -- Un pago está una sola vez, aunque `resync` a mano lo olvide y lo relea.
    PRIMARY KEY (chain, tx_hash)
);
CREATE INDEX archived_votes_season ON archived_votes (season_id);

-- Lo archivado no se borra, y lo que dijo la cadena no se edita. El veredicto sí
-- se pone al día: tras un `resync` a mano, un voto releído pudo moverse después.
CREATE FUNCTION archived_votes_are_kept() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF (NEW.chain, NEW.tx_hash, NEW.block, NEW.tx_index, NEW.close_time, NEW.wallet_id, NEW.amount,
            NEW.memo_version, NEW.community, NEW.topic, NEW.candidate, NEW.memo, NEW.ingested_at, NEW.tx_result)
           IS NOT DISTINCT FROM
           (OLD.chain, OLD.tx_hash, OLD.block, OLD.tx_index, OLD.close_time, OLD.wallet_id, OLD.amount,
            OLD.memo_version, OLD.community, OLD.topic, OLD.candidate, OLD.memo, OLD.ingested_at, OLD.tx_result)
        THEN
            RETURN NEW;
        END IF;
    END IF;
    RAISE EXCEPTION 'archived_votes no se borra ni se edita: es la copia de lo que dijo una red que ya no está'
        USING ERRCODE = 'restrict_violation';
END $$;

CREATE TRIGGER archived_votes_are_kept
    BEFORE UPDATE OR DELETE ON archived_votes
    FOR EACH ROW EXECUTE FUNCTION archived_votes_are_kept();
CREATE TRIGGER archived_votes_are_not_emptied
    BEFORE TRUNCATE ON archived_votes
    FOR EACH STATEMENT EXECUTE FUNCTION archived_votes_are_kept();
