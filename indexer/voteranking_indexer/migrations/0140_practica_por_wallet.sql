-- 0140: los votos de práctica, por wallet.
--
-- Decidido el 28 de diciembre de 2026 (docs/PRACTICA.md): quien quiere probar cómo se vota
-- lo hace con su wallet conectada, y su práctica lo sigue entre aparatos. Hay una por
-- cuenta, tema y temporada, y se puede cambiar cuantas veces quiera.
--
-- practice_votes NO es una tabla de votos: vive aparte de `votes` y de `chain_votes`, y ni
-- el conteo, ni las misiones, ni el ranking de fans, ni el sorteo la leen. Es privada: solo
-- se lee con la sesión de su dueño. Se borra con la cuenta (Forum._close_account) y, al
-- cerrar la temporada, en la siguiente limpieza (housekeeping.py).
--
-- APAGADO: sin VR_PRACTICA en el servidor nada de esto se lee ni se escribe.
--
-- Para quitarlo: DROP TABLE practice_votes;

CREATE TABLE practice_votes (
    member_id    bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    season_id    bigint NOT NULL REFERENCES seasons ON DELETE CASCADE,  -- la temporada ya dice de qué tema es
    candidate_id bigint NOT NULL REFERENCES topic_candidates ON DELETE CASCADE,
    saved_at     timestamptz NOT NULL,
    PRIMARY KEY (member_id, season_id)
);

CREATE INDEX practice_votes_season ON practice_votes (season_id);
COMMENT ON TABLE practice_votes IS 'votos de práctica: no cuentan, solo los ve su dueño y se borran con su cuenta o al cerrar la temporada';
