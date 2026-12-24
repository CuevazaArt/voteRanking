-- 0036: las tablas y las columnas con los nombres del glosario.
--
-- Lista aprobada por Juan el 24 de diciembre de 2026 (docs/GLOSARIO.md). Lo que
-- se vota es un tema (topic); el ranking es el orden que sale de sus votos. Aquí
-- solo cambian nombres y dónde se guarda de qué cuelga un tema: ningún voto, fecha
-- ni posición. Las palabras que viajan en las respuestas del lector no cambian aquí.

-- ---- Lo que se rehace porque nombra lo que cambia ----
DROP VIEW network_edges;
DROP TRIGGER rankings_hang_from_a_category ON rankings;
DROP TRIGGER vr_rankings_group_shape ON rankings;
DROP TRIGGER vr_seasons_not_for_groups ON seasons;
DROP TRIGGER ranking_candidates_grand_ranking ON ranking_candidates;
DROP FUNCTION vr_topic_hangs_from_a_category(), vr_rankings_group_shape(),
              vr_seasons_not_for_groups(), vr_grand_ranking_takes_categories();

-- ---- Tablas y vistas ----
ALTER TABLE rankings              RENAME TO topics;
ALTER TABLE ranking_candidates    RENAME TO topic_candidates;
ALTER TABLE ranking_rounds        RENAME TO topic_rounds;
ALTER TABLE ranking_presentations RENAME TO topic_presentations;
ALTER TABLE nominations           RENAME TO proposals;
ALTER TABLE nomination_supports   RENAME TO proposal_supports;
ALTER TABLE candidate_labels      RENAME TO candidate_cards;
ALTER VIEW  current_candidate_labels RENAME TO current_candidate_cards;

-- ---- Columnas ----
-- La que apunta a un tema se llama igual en todas las tablas y vistas.
DO $$
DECLARE c record;
BEGIN
    FOR c IN SELECT table_name, column_name FROM information_schema.columns
             WHERE table_schema = current_schema() AND column_name IN ('ranking_id', 'nomination_id')
    LOOP
        EXECUTE format('ALTER TABLE %I RENAME COLUMN %I TO %I', c.table_name, c.column_name,
                       CASE c.column_name WHEN 'ranking_id' THEN 'topic_id' ELSE 'proposal_id' END);
    END LOOP;
END $$;
ALTER TABLE proposals    RENAME COLUMN nominated_by TO proposed_by;
ALTER TABLE topic_rounds RENAME COLUMN nominations_close_at TO proposals_close_at;
ALTER TABLE chain_votes  RENAME COLUMN ranking TO topic;  -- la "t" de la nota del voto

ALTER FUNCTION rankings_slug_is_permanent() RENAME TO topics_slug_is_permanent;
CREATE OR REPLACE FUNCTION topics_slug_is_permanent() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.slug <> OLD.slug AND EXISTS (SELECT 1 FROM chain_votes WHERE topic = OLD.slug) THEN
        RAISE EXCEPTION 'El nombre corto "%" ya está escrito en un voto: no se cambia', OLD.slug
            USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN NEW;
END $$;

-- ---- De qué cuelga un tema: solo de su categoría ----
-- La galaxia ya no se guarda en el tema: es la de su categoría. Así una categoría
-- se muda de galaxia con todos sus temas cambiando un solo lazo.
ALTER TABLE topics RENAME COLUMN anchor_node_id TO category_id;
ALTER TABLE topics ALTER COLUMN category_id DROP NOT NULL;
UPDATE topics SET category_id = NULL
    WHERE community_id = (SELECT id FROM nodes WHERE slug = 'voteranking');
-- Si una base vieja guardaba la galaxia solo en el tema, el lazo se escribe antes de quitarla.
INSERT INTO edges (type, from_node, to_node, valid_from)
SELECT DISTINCT 'pertenece-a', t.category_id, t.community_id, now() FROM topics t
WHERE t.category_id <> t.community_id AND NOT EXISTS (
    SELECT 1 FROM edges e JOIN nodes g ON g.id = e.to_node AND g.kind = 'comunidad'
    WHERE e.type = 'pertenece-a' AND e.from_node = t.category_id AND e.valid_to IS NULL);
ALTER TABLE topics DROP COLUMN community_kind;
ALTER TABLE topics DROP COLUMN community_id;
ALTER TABLE topics ADD CONSTRAINT topics_have_a_category
    CHECK (category_id IS NOT NULL OR slug = 'grand-ranking');

-- ---- La familia de un tema: un solo tema principal ----
-- Un hermano mide una dimensión o es de una región; en los dos casos señala a su
-- tema principal, y `dimension_id` o `region_id` dicen cuál de las dos cosas es.
ALTER TABLE topics DROP CONSTRAINT rankings_check;
ALTER TABLE topics DROP CONSTRAINT rankings_region_not_dimension;
ALTER TABLE topics RENAME COLUMN general_ranking_id TO main_topic_id;
UPDATE topics SET main_topic_id = group_ranking_id WHERE group_ranking_id IS NOT NULL;
ALTER TABLE topics DROP COLUMN group_ranking_id;  -- y con ella su índice y sus reglas
ALTER TABLE topics
    ADD CONSTRAINT topics_sibling_says_how
        CHECK (main_topic_id IS NULL OR dimension_id IS NOT NULL OR region_id IS NOT NULL),
    ADD CONSTRAINT topics_region_not_dimension CHECK (region_id IS NULL OR dimension_id IS NULL);
CREATE UNIQUE INDEX topics_one_per_region ON topics (main_topic_id, region_id) WHERE main_topic_id IS NOT NULL;

-- ---- Los nombres de índices, reglas y triggers siguen a sus tablas ----
CREATE FUNCTION pg_temp.con_glosario(viejo text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT replace(replace(replace(replace(replace(replace(replace(replace(viejo,
        'general_ranking_id', 'main_topic_id'), 'anchor_node_id', 'category_id'),
        'rankings_anchor', 'topics_category'), 'nominated_by', 'proposed_by'),
        'nomination', 'proposal'), 'candidate_labels', 'candidate_cards'), 'rankings', 'topics'), 'ranking', 'topic')
$$;
DO $$
DECLARE x record;
BEGIN
    FOR x IN SELECT c.conname AS viejo, r.relname AS tabla FROM pg_constraint c JOIN pg_class r ON r.oid = c.conrelid
             WHERE r.relnamespace = current_schema()::regnamespace AND pg_temp.con_glosario(c.conname) <> c.conname
    LOOP
        EXECUTE format('ALTER TABLE %I RENAME CONSTRAINT %I TO %I', x.tabla, x.viejo, pg_temp.con_glosario(x.viejo));
    END LOOP;
    FOR x IN SELECT indexname AS viejo FROM pg_indexes
             WHERE schemaname = current_schema() AND pg_temp.con_glosario(indexname) <> indexname
    LOOP
        EXECUTE format('ALTER INDEX %I RENAME TO %I', x.viejo, pg_temp.con_glosario(x.viejo));
    END LOOP;
    FOR x IN SELECT t.tgname AS viejo, r.relname AS tabla FROM pg_trigger t JOIN pg_class r ON r.oid = t.tgrelid
             WHERE NOT t.tgisinternal AND r.relnamespace = current_schema()::regnamespace
               AND pg_temp.con_glosario(t.tgname) <> t.tgname
    LOOP
        EXECUTE format('ALTER TRIGGER %I ON %I RENAME TO %I', x.viejo, x.tabla, pg_temp.con_glosario(x.viejo));
    END LOOP;
END $$;
ALTER FUNCTION vr_rankings_archived_at()     RENAME TO vr_topics_archived_at;
ALTER FUNCTION label_history_only_closes()   RENAME TO history_only_closes;

-- ---- La galaxia de cada tema ----
-- La de su categoría; si la categoría está en varias, la primera a la que entró.
-- El Gran Ranking no tiene categoría y vive en la galaxia propia del sitio.
CREATE VIEW topic_galaxies AS
SELECT t.id AS topic_id, g.id, g.kind, g.slug, g.name, g.description, g.attrs, g.created_at, g.retired_at, g.lang
FROM topics t
JOIN nodes g ON g.id = COALESCE(
    (SELECT e.to_node FROM edges e JOIN nodes up ON up.id = e.to_node AND up.kind = 'comunidad'
     WHERE e.from_node = t.category_id AND e.type = 'pertenece-a' AND e.valid_to IS NULL ORDER BY e.id LIMIT 1),
    -- Una base vieja puede tener temas colgados directo de su galaxia.
    (SELECT c.id FROM nodes c WHERE c.id = t.category_id AND c.kind = 'comunidad'),
    CASE WHEN t.category_id IS NULL THEN (SELECT s.id FROM nodes s WHERE s.slug = 'voteranking') END);

-- ---- Las reglas de la red, con los nombres nuevos ----
CREATE FUNCTION vr_topic_hangs_from_a_category() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    category slug;
    ok boolean;
BEGIN
    IF NEW.category_id IS NULL THEN  -- solo el Gran Ranking: lo cuida un CHECK
        RETURN NEW;
    END IF;
    SELECT n.slug, k.holds_topics INTO category, ok
    FROM nodes n JOIN node_kinds k ON k.slug = n.kind WHERE n.id = NEW.category_id;
    IF NOT COALESCE(ok, false) THEN
        RAISE EXCEPTION 'El tema "%" necesita una categoría: "%" no lo es', NEW.slug, category
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER topics_hang_from_a_category
    BEFORE INSERT OR UPDATE OF category_id ON topics
    FOR EACH ROW EXECUTE FUNCTION vr_topic_hangs_from_a_category();

-- Una categoría con temas siempre está en una galaxia: sin ella, sus temas no
-- tendrían dónde verse. Se mira al cerrar la transacción, para poder mudarla.
CREATE FUNCTION vr_topics_have_a_galaxy() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    huerfano slug;
BEGIN
    IF TG_TABLE_NAME = 'edges' THEN
        SELECT t.slug INTO huerfano FROM topics t WHERE t.category_id = OLD.from_node
            AND NOT EXISTS (SELECT 1 FROM topic_galaxies g WHERE g.topic_id = t.id) LIMIT 1;
    ELSE
        SELECT t.slug INTO huerfano FROM topics t WHERE t.id = NEW.id
            AND NOT EXISTS (SELECT 1 FROM topic_galaxies g WHERE g.topic_id = t.id);
    END IF;
    IF huerfano IS NOT NULL THEN
        RAISE EXCEPTION 'La categoría del tema "%" no está en ninguna galaxia', huerfano
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER topics_have_a_galaxy
    AFTER INSERT OR UPDATE OF category_id ON topics DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION vr_topics_have_a_galaxy();
CREATE CONSTRAINT TRIGGER edges_keep_topics_in_a_galaxy
    AFTER UPDATE OR DELETE ON edges DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION vr_topics_have_a_galaxy();

CREATE FUNCTION vr_grand_ranking_takes_categories() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM topics t WHERE t.id = NEW.topic_id AND t.slug = 'grand-ranking')
       AND NOT EXISTS (SELECT 1 FROM nodes n JOIN node_kinds k ON k.slug = n.kind
                       WHERE n.id = NEW.node_id AND k.holds_topics) THEN
        RAISE EXCEPTION 'En el Gran Ranking solo compiten categorías: el nodo % no lo es', NEW.node_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER topic_candidates_grand_ranking
    BEFORE INSERT ON topic_candidates
    FOR EACH ROW EXECUTE FUNCTION vr_grand_ranking_takes_categories();

-- El tema principal de una familia por región suma a sus hermanos: no tiene
-- temporadas propias, ni región, ni es una dimensión (migración 0011).
CREATE FUNCTION vr_topic_family_shape() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    m topics%ROWTYPE;
BEGIN
    IF NEW.main_topic_id IS NOT NULL AND NEW.region_id IS NOT NULL THEN
        SELECT * INTO m FROM topics WHERE id = NEW.main_topic_id;
        IF m.region_id IS NOT NULL OR m.dimension_id IS NOT NULL OR m.main_topic_id IS NOT NULL THEN
            RAISE EXCEPTION 'El tema principal de una familia no puede tener región ni ser una dimensión'
                USING ERRCODE = 'check_violation';
        END IF;
        IF EXISTS (SELECT 1 FROM seasons WHERE topic_id = m.id) THEN
            RAISE EXCEPTION 'Un tema con temporadas propias no puede agrupar a otros por región'
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    IF (NEW.region_id IS NOT NULL OR NEW.dimension_id IS NOT NULL)
       AND EXISTS (SELECT 1 FROM topics WHERE main_topic_id = NEW.id AND region_id IS NOT NULL) THEN
        RAISE EXCEPTION 'Un tema que agrupa a otros por región no puede tener región ni ser una dimensión'
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER topics_family_shape
    BEFORE INSERT OR UPDATE OF main_topic_id, region_id, dimension_id ON topics
    FOR EACH ROW EXECUTE FUNCTION vr_topic_family_shape();

CREATE FUNCTION vr_seasons_not_for_groups() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM topics WHERE main_topic_id = NEW.topic_id AND region_id IS NOT NULL) THEN
        RAISE EXCEPTION 'El tema que agrupa por región no tiene temporadas: suma las de sus hermanos'
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER seasons_not_for_groups
    BEFORE INSERT ON seasons
    FOR EACH ROW EXECUTE FUNCTION vr_seasons_not_for_groups();


-- Las posiciones se calculan igual que en la 0007: solo cambian los nombres.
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
    JOIN topic_candidates rc
      ON rc.topic_id = s.topic_id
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

-- Toda la red en una sola vista de lazos, para graficarla (0002).
CREATE VIEW network_edges AS
SELECT e.type::text AS type, 'node:' || e.from_node AS source, 'node:' || e.to_node AS target, e.valid_from AS since
FROM edges e WHERE e.valid_to IS NULL
UNION ALL
SELECT 'compite-en', 'node:' || tc.node_id, 'ranking:' || tc.topic_id, tc.joined_at
FROM topic_candidates tc WHERE tc.retired_at IS NULL
UNION ALL
SELECT 'se-ancla-en', 'ranking:' || t.id, 'node:' || COALESCE(t.category_id, g.id), t.created_at
FROM topics t JOIN topic_galaxies g ON g.topic_id = t.id
UNION ALL
SELECT 'mide', 'ranking:' || t.id, 'node:' || t.dimension_id, t.created_at
FROM topics t WHERE t.dimension_id IS NOT NULL
UNION ALL
SELECT 'dimension-de', 'ranking:' || t.id, 'ranking:' || t.main_topic_id, t.created_at
FROM topics t WHERE t.main_topic_id IS NOT NULL AND t.dimension_id IS NOT NULL
UNION ALL
SELECT 'de-region', 'ranking:' || t.id, 'node:' || t.region_id, t.created_at
FROM topics t WHERE t.region_id IS NOT NULL
UNION ALL
SELECT 'hermano-en', 'ranking:' || t.id, 'ranking:' || t.main_topic_id, t.created_at
FROM topics t WHERE t.main_topic_id IS NOT NULL AND t.region_id IS NOT NULL;
