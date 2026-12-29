-- 0040: la copia completa de cada transacción nuestra.
--
-- Tercera regla de uso del ledger (docs/DATOS_EN_RED.md, sección 1 bis): "El sitio
-- guarda copia completa de cada transacción suya". Hasta aquí la bitácora guardaba
-- de cada voto solo lo que el lector entiende, y de un apoyo nada. Decidido el
-- 26 de diciembre de 2026: la copia se guarda entera.
--
-- `entry` es la respuesta de la red tal cual: la transacción con todas sus notas,
-- su comisión y su firma, y lo que la red dice que pasó con ella.

CREATE TABLE chain_transactions (
    chain       text NOT NULL,
    tx_hash     text NOT NULL,
    block       bigint NOT NULL,
    tx_index    integer NOT NULL,
    close_time  timestamptz NOT NULL,   -- hora de la cadena
    note        text NOT NULL,          -- la primera nota nuestra que lleva: voteRanking/v2, voteRanking/apoyo/v0...
    entry       jsonb NOT NULL,
    copied_at   timestamptz NOT NULL DEFAULT now(),
    -- Vacío mientras la red en la que está siga viva. Si la red de pruebas se
    -- reinicia, dice en qué reinicio se perdió: aquí se queda, no se mueve ni se borra.
    reset_id    bigint REFERENCES chain_resets,
    PRIMARY KEY (chain, tx_hash)
);

CREATE FUNCTION chain_transactions_are_kept() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF to_jsonb(NEW) - 'reset_id' = to_jsonb(OLD) - 'reset_id' THEN
            RETURN NEW;
        END IF;
    END IF;
    RAISE EXCEPTION 'chain_transactions no se borra ni se edita: es la copia de lo que dijo la red'
        USING ERRCODE = 'restrict_violation';
END $$;

CREATE TRIGGER chain_transactions_are_kept
    BEFORE UPDATE OR DELETE ON chain_transactions
    FOR EACH ROW EXECUTE FUNCTION chain_transactions_are_kept();
CREATE TRIGGER chain_transactions_are_not_emptied
    BEFORE TRUNCATE ON chain_transactions
    FOR EACH STATEMENT EXECUTE FUNCTION chain_transactions_are_kept();

-- ¿La copia empieza desde el inicio de la red? Lo que se leyó antes de esta
-- migración no la tiene: el lector relee la cadena una vez, copia lo que falte y lo
-- anota aquí. Los votos ya contados no se cuentan otra vez.
ALTER TABLE cursors ADD COLUMN whole_copy boolean NOT NULL DEFAULT false;
