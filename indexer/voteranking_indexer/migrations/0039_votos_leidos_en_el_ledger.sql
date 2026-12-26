-- 0039: qué votos suyos fue a leer cada fan en el ledger.
--
-- Misión de lectura, elegida por Juan el 26 de diciembre de 2026: el fan busca su
-- voto en el explorador público y elige su número de ledger entre tres. Cada voto cuenta una
-- vez, sin plazo, y solo hace crecer su pieza. docs/MISIONES.md, "La prueba de lectura".
--
-- Es un dato nuevo por wallet. Es privado: solo se lee con la sesión de su dueño
-- (docs/VOTO_OCULTO.md) y se va con la cuenta (Forum._close_account). De los fallos
-- solo se guarda cuándo fue el último, para que la pregunta descanse y no convenga
-- tocar al azar; no se guarda qué eligió, en qué voto ni cuántas veces falló.
--
-- El pago no apunta a `votes` a propósito: `resync` borra y relee los votos, y lo
-- ya leído debe seguir ahí. Para quitarlo: DROP TABLE fan_ledger_reads, fan_ledger_misses;

CREATE TABLE fan_ledger_reads (
    member_id bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    chain     text NOT NULL,
    tx_hash   text NOT NULL,
    read_at   timestamptz NOT NULL,
    PRIMARY KEY (member_id, chain, tx_hash)
);

CREATE TABLE fan_ledger_misses (
    member_id bigint PRIMARY KEY REFERENCES forum_members ON DELETE CASCADE,
    missed_at timestamptz NOT NULL
);
