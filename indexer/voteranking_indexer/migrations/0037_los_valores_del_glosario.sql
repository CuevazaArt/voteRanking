-- Los valores guardados, con las palabras del glosario (docs/GLOSARIO.md).
--
-- La 0036 cambió el nombre de las tablas; esta cambia lo que dicen por dentro:
-- qué es cada cosa de la red (galaxy, category, class, type, candidate, cohort),
-- cómo se relacionan (belongs-to, connected-to) y la etapa de un tema.
-- No cambia ningún voto, ninguna posición ni ningún nombre corto.

-- ---- Qué es cada cosa de la red ----
CREATE TEMP TABLE kind_words (old text, new text) ON COMMIT DROP;
INSERT INTO kind_words VALUES
    ('comunidad', 'galaxy'), ('categoria', 'category'), ('clase', 'class'),
    ('tipo', 'type'), ('candidato', 'candidate'), ('cohorte', 'cohort');

INSERT INTO node_kinds (slug, name, description, internal, holds_topics)
SELECT w.new, k.name, k.description, k.internal, k.holds_topics
FROM node_kinds k JOIN kind_words w ON w.old = k.slug;
UPDATE nodes n SET kind = w.new FROM kind_words w WHERE n.kind = w.old;
DELETE FROM node_kinds k USING kind_words w WHERE k.slug = w.old;

-- ---- Cómo se relacionan ----
CREATE TEMP TABLE edge_words (old text, new text) ON COMMIT DROP;
INSERT INTO edge_words VALUES ('pertenece-a', 'belongs-to'), ('relacionado-con', 'connected-to');

-- La galaxia de un tema se busca por estos valores: la vista cambia con ellos.
CREATE OR REPLACE VIEW topic_galaxies AS
SELECT t.id AS topic_id, g.id, g.kind, g.slug, g.name, g.description, g.attrs, g.created_at, g.retired_at, g.lang
FROM topics t
JOIN nodes g ON g.id = COALESCE(
    (SELECT e.to_node FROM edges e JOIN nodes up ON up.id = e.to_node AND up.kind = 'galaxy'
     WHERE e.from_node = t.category_id AND e.type = 'belongs-to' AND e.valid_to IS NULL ORDER BY e.id LIMIT 1),
    -- Una base vieja puede tener temas colgados directo de su galaxia.
    (SELECT c.id FROM nodes c WHERE c.id = t.category_id AND c.kind = 'galaxy'),
    CASE WHEN t.category_id IS NULL THEN (SELECT s.id FROM nodes s WHERE s.slug = 'voteranking') END);

INSERT INTO edge_types (slug, name, inverse_name, acyclic, description)
SELECT w.new, t.name, t.inverse_name, t.acyclic, t.description
FROM edge_types t JOIN edge_words w ON w.old = t.slug;
UPDATE edges e SET type = w.new FROM edge_words w WHERE e.type = w.old;
DELETE FROM edge_types t USING edge_words w WHERE t.slug = w.old;
-- Que todo tema siga en su galaxia se comprueba aquí, no al cerrar.
SET CONSTRAINTS ALL IMMEDIATE;

CREATE OR REPLACE VIEW network_edges AS
SELECT e.type::text AS type, 'node:' || e.from_node AS source, 'node:' || e.to_node AS target, e.valid_from AS since
FROM edges e WHERE e.valid_to IS NULL
UNION ALL
SELECT 'competes-in', 'node:' || tc.node_id, 'topic:' || tc.topic_id, tc.joined_at
FROM topic_candidates tc WHERE tc.retired_at IS NULL
UNION ALL
SELECT 'topic-of', 'topic:' || t.id, 'node:' || COALESCE(t.category_id, g.id), t.created_at
FROM topics t JOIN topic_galaxies g ON g.topic_id = t.id
UNION ALL
SELECT 'measures', 'topic:' || t.id, 'node:' || t.dimension_id, t.created_at
FROM topics t WHERE t.dimension_id IS NOT NULL
UNION ALL
SELECT 'dimension-of', 'topic:' || t.id, 'topic:' || t.main_topic_id, t.created_at
FROM topics t WHERE t.main_topic_id IS NOT NULL AND t.dimension_id IS NOT NULL
UNION ALL
SELECT 'from-region', 'topic:' || t.id, 'node:' || t.region_id, t.created_at
FROM topics t WHERE t.region_id IS NOT NULL
UNION ALL
SELECT 'region-of', 'topic:' || t.id, 'topic:' || t.main_topic_id, t.created_at
FROM topics t WHERE t.main_topic_id IS NOT NULL AND t.region_id IS NOT NULL;

-- ---- La etapa de un tema ----
ALTER TABLE topics DROP CONSTRAINT topics_status_check;
UPDATE topics SET status = 'proposal' WHERE status = 'nomination';
ALTER TABLE topics ALTER COLUMN status SET DEFAULT 'proposal',
    ADD CONSTRAINT topics_status_check
    CHECK (status IN ('proposal', 'curation', 'voting', 'consolidated', 'archived'));

-- ---- El Jury Room ----
ALTER TABLE forum_threads DROP CONSTRAINT forum_threads_kind_check;
UPDATE forum_threads SET kind = 'proposal' WHERE kind = 'nomination';
UPDATE forum_threads SET kind = 'topic_proposal' WHERE kind = 'ranking_proposal';
ALTER TABLE forum_threads ADD CONSTRAINT forum_threads_kind_check
    CHECK (kind IN ('discussion', 'proposal', 'topic_proposal', 'comments'));

ALTER TABLE quick_reports DROP CONSTRAINT quick_reports_target_kind_check;
UPDATE quick_reports SET target_kind = 'topic' WHERE target_kind = 'ranking';
ALTER TABLE quick_reports ADD CONSTRAINT quick_reports_target_kind_check
    CHECK (target_kind IN ('topic', 'candidate', 'thread', 'post', 'image'));

ALTER TABLE proposal_checks DROP CONSTRAINT proposal_checks_kind_check;
UPDATE proposal_checks SET kind = 'topic' WHERE kind = 'ranking';
ALTER TABLE proposal_checks ADD CONSTRAINT proposal_checks_kind_check CHECK (kind IN ('topic', 'candidate'));

-- El registro público de moderación solo admite sumar: lo que ya dice se queda
-- con sus palabras (nomination_approved, ranking_created) y lo nuevo usa las de ahora.

-- ---- Los sellos de las misiones ----
ALTER TABLE fan_seals DROP CONSTRAINT fan_seals_kind_check;
UPDATE fan_seals SET kind = 'topic' WHERE kind = 'ranking';
ALTER TABLE fan_seals ADD CONSTRAINT fan_seals_kind_check CHECK (kind IN ('topic', 'season'));
UPDATE fan_seals SET data = (data - 'rankings') || jsonb_build_object('topics', data -> 'rankings') WHERE data ? 'rankings';

-- ---- Por qué no contó un pago ----
UPDATE votes SET reason = replace(reason, '_ranking', '_topic') WHERE reason IN ('unknown_ranking', 'archived_ranking', 'grouping_ranking');
