-- 0001: bitácora de la cadena.
--
-- Aquí queda, tal cual llegó, cada pago de voto leído de una cadena. Es la
-- única parte de la base que viene de la cadena y por eso nunca se edita:
-- todo lo demás (votos válidos, posiciones, fotos) se calcula a partir de
-- esta bitácora y del catálogo, y se puede volver a calcular desde cero.

-- Una wallet por cadena. Los datos voluntarios del fan y las cuentas con
-- correo se ligarán a esta tabla más adelante, en tablas aparte y con
-- consentimiento; aquí solo vive lo que ya es público en la cadena.
CREATE TABLE wallets (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    chain         text NOT NULL,
    address       text NOT NULL,
    first_seen_at timestamptz NOT NULL,
    UNIQUE (chain, address)
);

CREATE TABLE chain_votes (
    chain        text NOT NULL,
    tx_hash      text NOT NULL,
    block        bigint NOT NULL,              -- ledger, bloque o slot
    tx_index     integer NOT NULL DEFAULT 0,   -- orden dentro del bloque
    close_time   timestamptz NOT NULL,         -- hora de la cadena, no la nuestra
    wallet_id    bigint NOT NULL REFERENCES wallets,
    amount       numeric(78, 0) NOT NULL CHECK (amount >= 0),  -- unidad mínima de la cadena
    memo_version smallint NOT NULL,
    community    text NOT NULL,                -- lo que dice el memo, sin interpretar
    ranking      text NOT NULL,
    candidate    text NOT NULL,
    memo         jsonb NOT NULL,               -- el memo completo, para campos futuros
    ingested_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (chain, tx_hash)
);

-- Orden único en que se repasan los votos al reconstruir.
CREATE INDEX chain_votes_replay
    ON chain_votes (close_time, chain, block, tx_index, tx_hash);

CREATE FUNCTION chain_votes_append_only() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'chain_votes es de solo agregar: lo que dijo la cadena no se edita'
        USING ERRCODE = 'restrict_violation';
END $$;

CREATE TRIGGER chain_votes_append_only
    BEFORE UPDATE OR DELETE ON chain_votes
    FOR EACH ROW EXECUTE FUNCTION chain_votes_append_only();

-- Hasta dónde se leyó cada cadena.
CREATE TABLE cursors (
    chain      text PRIMARY KEY,
    block      bigint NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);
