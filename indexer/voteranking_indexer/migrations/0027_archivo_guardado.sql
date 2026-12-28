-- 0027: los resultados finales, a salvo de un reinicio de la red de pruebas.
--
-- Decisión del 21 de diciembre de 2026: los resultados se guardan aparte. Las fotos
-- de 0003 son estado calculado: cuando la Testnet se reinicia, el lector
-- olvida la bitácora y ellas se van con ella (Store.forget_chain). Justo
-- antes, el resultado de cada temporada cerrada se copia aquí, y aquí se queda.
--
-- Solo guarda cuentas por candidato, igual que las fotos: ninguna wallet.

CREATE TABLE saved_results (
    season_id   bigint PRIMARY KEY REFERENCES seasons,
    taken_at    timestamptz NOT NULL,   -- cuándo se tomó la foto original
    total_votes numeric NOT NULL,
    fans        bigint NOT NULL,        -- wallets distintas; ya no se pueden contar después
    hash        text NOT NULL,
    saved_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE saved_result_rows (
    season_id    bigint NOT NULL REFERENCES saved_results ON DELETE CASCADE,
    candidate_id bigint NOT NULL REFERENCES ranking_candidates,
    "position"   integer NOT NULL,
    votes        numeric NOT NULL,
    free_votes   numeric NOT NULL,
    paid_votes   numeric NOT NULL,
    fans         bigint NOT NULL,
    PRIMARY KEY (season_id, candidate_id)
);

-- Quién quedó arriba de siempre en cada ranking que ya se había despedido.
CREATE TABLE saved_farewells (
    ranking_id   bigint PRIMARY KEY REFERENCES rankings,
    candidate_id bigint NOT NULL REFERENCES ranking_candidates,
    votes        numeric NOT NULL,      -- los de ese candidato
    total_votes  numeric NOT NULL,      -- los de todo el ranking
    saved_at     timestamptz NOT NULL DEFAULT now()
);

-- El resultado de cada temporada cerrada. Manda la foto de la red de hoy; la
-- copia entra cuando esa foto falta o quedó en cero, que es lo que pasa al
-- volver a leer una red reiniciada: una temporada vieja se cierra sin votos.
CREATE VIEW past_results AS
SELECT p.season_id, p.taken_at, p.total_votes, NULL::bigint AS fans, p.hash, false AS saved
FROM season_snapshots p
WHERE p.total_votes > 0 OR NOT EXISTS (SELECT 1 FROM saved_results g WHERE g.season_id = p.season_id)
UNION ALL
SELECT g.season_id, g.taken_at, g.total_votes, g.fans, g.hash, true
FROM saved_results g
WHERE NOT EXISTS (SELECT 1 FROM season_snapshots p WHERE p.season_id = g.season_id AND p.total_votes > 0);
