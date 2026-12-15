-- 0007: un tema archivado se despide del ranking general con una cuenta atrás.
--
-- Decidido por el fundador el 15 de diciembre de 2026: el tema de un ranking
-- archivado sale solo del ranking general "despues de una cuenta atras, tal
-- vez una fiesta de despedida". La duración de la cuenta atrás es provisional
-- y vive en paradigma.py (FAREWELL_HOURS).

-- Cuándo se archivó cada ranking. La cuenta atrás de su tema empieza ahí.
ALTER TABLE rankings ADD COLUMN archived_at timestamptz;
UPDATE rankings SET archived_at = now() WHERE status = 'archived';

CREATE FUNCTION vr_rankings_archived_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.status = 'archived' THEN
        IF TG_OP = 'INSERT' OR OLD.status <> 'archived' THEN
            NEW.archived_at := COALESCE(NEW.archived_at, now());
        ELSE
            NEW.archived_at := COALESCE(NEW.archived_at, OLD.archived_at, now());
        END IF;
    ELSE
        NEW.archived_at := NULL;
    END IF;
    RETURN NEW;
END
$$;

CREATE TRIGGER rankings_archived_at
BEFORE INSERT OR UPDATE OF status ON rankings
FOR EACH ROW EXECUTE FUNCTION vr_rankings_archived_at();

-- Un miembro retirado deja la tabla de la temporada en el momento en que se
-- retira, no al terminar la temporada. Sus votos siguen en la cadena y en la
-- historia de posiciones; ya no se le puede votar (engine.py).
CREATE OR REPLACE FUNCTION season_standings_at(p_season bigint, members_as_of timestamptz)
RETURNS TABLE (
    candidate_id  bigint,
    node_id       bigint,
    votes         numeric,
    free_votes    numeric,
    paid_votes    numeric,
    fans          bigint,
    first_vote_at timestamptz,
    "position"    integer
)
LANGUAGE sql STABLE AS $$
    SELECT rc.id,
           rc.node_id,
           COALESCE(t.votes, 0),
           COALESCE(t.free_votes, 0),
           COALESCE(t.paid_votes, 0),
           COALESCE(t.fans, 0),
           t.first_vote_at,
           (row_number() OVER (
               ORDER BY COALESCE(t.votes, 0) DESC, rc.joined_at, t.first_vote_at NULLS LAST, rc.id
           ))::integer
    FROM seasons s
    JOIN ranking_candidates rc
      ON rc.ranking_id = s.ranking_id
     AND rc.joined_at <= members_as_of
     AND (rc.retired_at IS NULL OR (rc.retired_at > s.starts_at AND rc.retired_at > members_as_of))
    LEFT JOIN (
        SELECT v.candidate_id,
               sum(v.weight)                                 AS votes,
               COALESCE(sum(v.weight) FILTER (WHERE v.kind = 'free'), 0) AS free_votes,
               COALESCE(sum(v.weight) FILTER (WHERE v.kind = 'paid'), 0) AS paid_votes,
               count(DISTINCT v.wallet_id)                   AS fans,
               min(v.cast_at)                                AS first_vote_at
        FROM votes v
        WHERE v.season_id = p_season AND v.accepted AND v.replaced_at IS NULL
        GROUP BY v.candidate_id
    ) t ON t.candidate_id = rc.id
    WHERE s.id = p_season
$$;
