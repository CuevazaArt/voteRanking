-- 0120: el orden oficial sale solo de los votos gratis, uno por fan.
--
-- Decisión del 27 de diciembre de 2026: el orden sale solo de los votos gratis. Con pocos fans,
-- unos cuantos votos pagados compraban el primer lugar. Desde aquí `votes`, el lugar,
-- los empates, `fans` y `first_vote_at` miran solo el voto gratis de cada fan. Los
-- votos pagados siguen contándose en `paid_votes`, que se enseña aparte.
--
-- Vale para toda temporada: al aplicarse esto ninguna había cerrado. Las posiciones
-- guardadas con la regla de antes las rehace el lector al arrancar (engine.py,
-- `stale_order`). El número salta a propósito: los de en medio son de ramas en curso.

CREATE OR REPLACE FUNCTION season_standings_at(p_season bigint, members_as_of timestamptz)
RETURNS TABLE (
    candidate_id  bigint,
    node_id       bigint,
    votes         numeric,      -- los que dan el orden: igual a free_votes
    free_votes    numeric,
    paid_votes    numeric,      -- aparte: no mueven a nadie
    fans          bigint,
    first_vote_at timestamptz,
    "position"    integer
)
LANGUAGE sql STABLE AS $$
    SELECT rc.id,
           rc.node_id,
           COALESCE(t.votes, 0),
           COALESCE(t.votes, 0),
           COALESCE(t.paid_votes, 0),
           COALESCE(t.fans, 0),
           t.first_vote_at,
           (row_number() OVER (
               ORDER BY COALESCE(t.votes, 0) DESC, rc.joined_at, t.first_vote_at NULLS LAST, rc.id
           ))::integer
    FROM seasons s
    JOIN topic_candidates rc
      ON rc.topic_id = s.topic_id
     AND rc.joined_at <= members_as_of
     AND (rc.retired_at IS NULL OR (rc.retired_at > s.starts_at AND rc.retired_at > members_as_of))
    LEFT JOIN (
        SELECT v.candidate_id,
               sum(v.weight) FILTER (WHERE v.kind = 'free')                AS votes,
               sum(v.weight) FILTER (WHERE v.kind = 'paid')                AS paid_votes,
               count(DISTINCT v.wallet_id) FILTER (WHERE v.kind = 'free')  AS fans,
               min(v.cast_at) FILTER (WHERE v.kind = 'free')               AS first_vote_at
        FROM votes v
        WHERE v.season_id = p_season AND v.accepted AND v.replaced_at IS NULL
        GROUP BY v.candidate_id
    ) t ON t.candidate_id = rc.id
    WHERE s.id = p_season
$$;

CREATE OR REPLACE VIEW alltime_standings AS
SELECT t.topic_id, t.candidate_id, t.node_id, t.joined_at, t.votes, t.fans, t.seasons, t.first_vote_at,
       (row_number() OVER (
           PARTITION BY t.topic_id
           ORDER BY t.votes DESC, t.joined_at, t.first_vote_at NULLS LAST, t.candidate_id
       ))::integer AS "position",
       t.paid_votes
FROM (
    SELECT rc.topic_id,
           rc.id AS candidate_id,
           rc.node_id,
           rc.joined_at,
           COALESCE(sum(v.weight) FILTER (WHERE v.kind = 'free'), 0)   AS votes,
           count(DISTINCT v.wallet_id) FILTER (WHERE v.kind = 'free')  AS fans,
           count(DISTINCT v.season_id) FILTER (WHERE v.kind = 'free')  AS seasons,
           min(v.cast_at) FILTER (WHERE v.kind = 'free')               AS first_vote_at,
           COALESCE(sum(v.weight) FILTER (WHERE v.kind = 'paid'), 0)   AS paid_votes
    FROM topic_candidates rc
    LEFT JOIN votes v
      ON v.candidate_id = rc.id AND v.accepted AND v.replaced_at IS NULL
    WHERE rc.joined_at <= now()
    GROUP BY rc.id
) t;
