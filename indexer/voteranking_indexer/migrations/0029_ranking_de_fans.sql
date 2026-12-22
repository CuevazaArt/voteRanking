-- 0029: quién quiso salir en el ranking de fans.
--
-- Punto 5 de la revisión de la alpha, decidido por el fundador el 21 de
-- diciembre de 2026: opcional para cada fan, sin contar dinero y sin dar más
-- peso al voto. docs/RANKING_DE_FANS.md.
--
-- Solo se guarda el permiso y desde cuándo. Vacío (como nace toda cuenta): no
-- sale. Los puntos no se guardan: se calculan de los votos y del foro
-- (fans.py). Se borra al salirse, al ocultar los votos (docs/VOTO_OCULTO.md) y
-- al borrar la cuenta. Para quitarlo:
--   ALTER TABLE forum_members DROP COLUMN fan_ranking_at;

ALTER TABLE forum_members
    ADD COLUMN fan_ranking_at timestamptz,
    -- El candado: con los votos ocultos nadie puede estar en el ranking.
    ADD CONSTRAINT forum_members_hidden_not_ranked CHECK (NOT votes_hidden OR fan_ranking_at IS NULL);
