-- 0039: qué votos suyos fue a leer cada fan en el ledger.
--
-- Misión de lectura, elegida por Juan el 26 de diciembre de 2026: el fan busca su
-- voto en el explorador público y trae su número de ledger. Cada voto cuenta una
-- vez, sin plazo, y solo hace crecer su pieza. docs/MISIONES.md, "La prueba de lectura".
--
-- Es un dato nuevo por wallet. Es privado: solo se lee con la sesión de su dueño
-- (docs/VOTO_OCULTO.md), no se guarda el número que escribió ni sus intentos, y se
-- va con la cuenta (Forum._close_account).
--
-- El pago no apunta a `votes` a propósito: `resync` borra y relee los votos, y lo
-- ya leído debe seguir ahí. Para quitarlo: DROP TABLE fan_ledger_reads;

CREATE TABLE fan_ledger_reads (
    member_id bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    chain     text NOT NULL,
    tx_hash   text NOT NULL,
    read_at   timestamptz NOT NULL,
    PRIMARY KEY (member_id, chain, tx_hash)
);
