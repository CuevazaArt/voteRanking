-- 0060: en el ranking solo cuentan los votos de wallets con la cuenta abierta.
--
-- Decidido por Juan el 26 de diciembre de 2026 ("Con cuenta abierta"). Una cuenta se
-- abre firmando a mano, y eso encarece una granja. Un voto de una wallet sin cuenta se
-- guarda igual, con el motivo `no_account`, y espera: si la wallet la abre antes de que
-- termine la temporada, cuenta desde ese momento (engine.py, docs/DATOS_EN_RED.md, 4.1).
--
-- El número salta a propósito: el sorteo usa desde el 0041 y los agentes el 0045.
-- Cada migración se aplica por su nombre, sin importar en qué orden se unan.

-- Cuándo se abrió la cuenta con una firma. Vacío: nunca, o la persona la borró. No basta
-- con tener fila en forum_members: también la hay de quien solo fue nombrado moderador,
-- entró en modo práctica o borró su cuenta y dejó mensajes.
ALTER TABLE forum_members ADD COLUMN account_opened_at timestamptz;

-- Quien ya la tiene abierta: el apodo se pone al entrar y se quita al borrar la cuenta.
UPDATE forum_members m SET account_opened_at = m.created_at
WHERE m.closed_at IS NULL AND m.address NOT LIKE 'rPractica%'
  AND (m.nickname IS NOT NULL
       OR EXISTS (SELECT 1 FROM forum_sessions s WHERE s.member_id = m.id AND s.method IN ('wallet', 'receipt')));

-- Los pagos de voto que ya pasaron por la regla de la cuenta, y desde cuándo cuentan.
-- Se guarda por voto y no por wallet para que borrar la cuenta no cambie lo contado y para
-- que `rebuild` dé siempre lo mismo. Un pago sin fila aquí está en espera.
CREATE TABLE vote_admissions (
    chain       text NOT NULL,
    tx_hash     text NOT NULL,
    -- La hora del pago en la cadena o, si la cuenta se abrió después, desde cuándo cuenta.
    counts_from timestamptz NOT NULL,
    -- Solo si esperó: su turno entre los que entraron a la misma hora.
    late        bigint UNIQUE,
    PRIMARY KEY (chain, tx_hash)
);
CREATE SEQUENCE vote_admissions_late OWNED BY vote_admissions.late;

-- Todo lo leído hasta hoy se juzgó con la regla de antes y se queda como está.
INSERT INTO vote_admissions (chain, tx_hash, counts_from)
SELECT chain, tx_hash, close_time FROM chain_votes;

-- Los que esperan, para encontrarlos al abrir la cuenta sin recorrer los demás.
CREATE INDEX votes_waiting ON votes (wallet_id) WHERE reason = 'no_account';

-- La solicitud de Xaman con la que alguien pidió votar y entrar con una sola firma. Si
-- firma y no vuelve al navegador, el lector mira esa solicitud y le abre la cuenta. No
-- dice de qué wallet es y se borra con su reto, un día después de vencer.
ALTER TABLE auth_challenges ADD COLUMN request_uuid text;
