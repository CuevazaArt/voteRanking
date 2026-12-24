-- 0034: todo tema cuelga de una categoría.
--
-- Decidido por Juan el 24 de diciembre de 2026: "si que lo exija pero dejalo
-- preparado para aportar mas y pueda escalar la plataforma cuando este
-- madura". Hasta hoy un tema (tabla `rankings`) podía colgar directo de su
-- galaxia (el nodo `comunidad`), y al abrir su votación metía a esa galaxia al
-- Gran Ranking, junto a sus propias categorías.
--
-- La regla vive en una sola columna, `node_kinds.holds_topics`: de qué clases
-- de nodo puede colgar un tema. Hoy, solo de una categoría. Permitir otra capa
-- más adelante es cambiar una fila, sin tocar las tablas ni el lector.
--
-- Los triggers miran lo que entra de aquí en adelante. Lo que ya estaba en una
-- base vieja no se toca ni se borra: se arregla cargando el catálogo nuevo en
-- una base limpia.

ALTER TABLE node_kinds
    ADD COLUMN holds_topics boolean NOT NULL DEFAULT false,
    -- Grupos que existen por dentro y no se le enseñan al fan (la cohorte).
    ADD COLUMN internal     boolean NOT NULL DEFAULT false;

UPDATE node_kinds SET holds_topics = true WHERE slug = 'categoria';

-- Las descripciones decían la forma del 13 de diciembre (docs/GLOSARIO.md).
UPDATE node_kinds SET name = 'Galaxia',
    description = 'El grupo más grande de contenido. Junta categorías.' WHERE slug = 'comunidad';
UPDATE node_kinds SET description = 'Agrupa temas de un mismo asunto. Compite en el Gran Ranking.' WHERE slug = 'categoria';
UPDATE node_kinds SET description = 'Grupo de candidatos de la misma naturaleza, dentro de una categoría.' WHERE slug = 'clase';
UPDATE node_kinds SET description = 'La parte más fina de una clase.' WHERE slug = 'tipo';
UPDATE node_kinds SET description = 'Lo que compite en un tema. Puede competir en varios.' WHERE slug = 'candidato';
UPDATE node_kinds SET description = 'La mirada de un tema hermano: elegancia, velocidad.' WHERE slug = 'dimension';

-- Una clase agrupa solo por naturaleza (decisión de Juan del mismo día). Lo que
-- agrupa por época, como los lenguajes veteranos, es una cohorte: de uso interno.
INSERT INTO node_kinds (slug, name, description, internal) VALUES
    ('cohorte', 'Cohorte', 'Candidatos de la misma época o de la misma ronda. De uso interno.', true);

-- Dos relaciones que nadie usó. La primera sugería una cuarta capa, y las capas
-- son tres: categoría, clase y tipo. En una base que sí las tenga, se quedan.
DELETE FROM edge_types t WHERE t.slug IN ('subcategoria-de', 'subdimension-de')
    AND NOT EXISTS (SELECT 1 FROM edges e WHERE e.type = t.slug);

-- El Gran Ranking es el único tema sin categoría: ordena a las categorías mismas.
-- Vive en la comunidad propia del sitio (paradigma.GENERAL_COMMUNITY).
CREATE FUNCTION vr_topic_hangs_from_a_category() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    anchor_slug text;
    ok boolean;
BEGIN
    IF (SELECT slug FROM nodes WHERE id = NEW.community_id) = 'voteranking' THEN
        RETURN NEW;
    END IF;
    SELECT n.slug, k.holds_topics INTO anchor_slug, ok
    FROM nodes n JOIN node_kinds k ON k.slug = n.kind WHERE n.id = NEW.anchor_node_id;
    IF NOT COALESCE(ok, false) THEN
        RAISE EXCEPTION 'El tema "%" necesita una categoría: "%" no lo es', NEW.slug, anchor_slug
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER rankings_hang_from_a_category
    BEFORE INSERT OR UPDATE OF anchor_node_id ON rankings
    FOR EACH ROW EXECUTE FUNCTION vr_topic_hangs_from_a_category();

CREATE FUNCTION vr_grand_ranking_takes_categories() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM rankings r JOIN nodes c ON c.id = r.community_id
               WHERE r.id = NEW.ranking_id AND c.slug = 'voteranking' AND r.slug = 'grand-ranking')
       AND NOT EXISTS (SELECT 1 FROM nodes n JOIN node_kinds k ON k.slug = n.kind
                       WHERE n.id = NEW.node_id AND k.holds_topics) THEN
        RAISE EXCEPTION 'En el Gran Ranking solo compiten categorías: el nodo % no lo es', NEW.node_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER ranking_candidates_grand_ranking
    BEFORE INSERT ON ranking_candidates
    FOR EACH ROW EXECUTE FUNCTION vr_grand_ranking_takes_categories();
