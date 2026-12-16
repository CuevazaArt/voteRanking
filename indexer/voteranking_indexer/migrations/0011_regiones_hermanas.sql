-- 0011: rankings hermanos por región y un ranking que los agrupa.
--
-- Decidido por Juan el 15 de diciembre de 2026: "ranking hermanos y uno que
-- los agrupe". Un mismo ranking puede tener un hermano por región (cada uno
-- con sus votos, sus temporadas y su propio slug en el memo, por ejemplo
-- `mejor-fruta-ja`) y un ranking que los agrupa. Todo sigue disponible para
-- todos: la región solo decide el orden en que la web muestra las listas
-- (primero la tuya, después lo que es para todos y al final la cola larga).
--
-- Una región es un nodo más de la red, de la clase `region`. Hoy hay una por
-- cada idioma del sitio (`region-en`, `region-es`, ...). El nodo de una
-- región se crea la primera vez que un ranking la usa (catalog.py), así la
-- red y el buscador no muestran regiones vacías.
--
-- Decidido por Juan el 16 de diciembre de 2026 ("Sí, con tus elecciones"):
--
--   1. El ranking que agrupa suma los votos de sus hermanos. No recibe votos
--      propios: por eso no tiene temporadas (aquí abajo) y el motor rechaza
--      un pago dirigido a él (engine.py, `grouping_ranking`).
--   2. Suma voto por voto: un voto en una región vale lo mismo que en otra.
--   3. Hay una región por idioma del sitio, y el idioma de la dirección
--      decide cuál va primero.
--   4. Los rankings y los votos que ya existen no cambian: una familia por
--      región se crea nueva. Un ranking que ya tuvo temporadas no puede
--      volverse el que agrupa.
--   5. Una wallet tiene un voto gratis en cada región (cada hermano tiene sus
--      temporadas) y todos suman en el ranking que agrupa.
--
-- La suma no se guarda: se calcula al leer (store.py), así reconstruir los
-- votos desde la bitácora sigue dando lo mismo.
--
-- En esta primera versión las regiones y las dimensiones no se mezclan: un
-- ranking por región no es una dimensión, y el que agrupa no es ni una
-- dimensión ni el hermano de otro.

INSERT INTO node_kinds (slug, name, description) VALUES
    ('region', 'Región', 'Una región de fans. Hoy, una comunidad de idioma del sitio.')
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE rankings
    ADD COLUMN region_id        bigint,
    ADD COLUMN region_kind      slug GENERATED ALWAYS AS ('region') STORED,
    ADD COLUMN group_ranking_id bigint REFERENCES rankings,
    ADD CONSTRAINT rankings_region_fk FOREIGN KEY (region_id, region_kind) REFERENCES nodes (id, kind),
    -- Un hermano siempre dice de qué región es.
    ADD CONSTRAINT rankings_group_needs_region CHECK (group_ranking_id IS NULL OR region_id IS NOT NULL),
    ADD CONSTRAINT rankings_group_not_self CHECK (group_ranking_id <> id),
    -- Regiones y dimensiones no se mezclan (por ahora).
    ADD CONSTRAINT rankings_region_not_dimension CHECK (
        region_id IS NULL OR (dimension_id IS NULL AND general_ranking_id IS NULL));

-- Un ranking que agrupa tiene, como mucho, un hermano por región.
CREATE UNIQUE INDEX rankings_one_per_region
    ON rankings (group_ranking_id, region_id) WHERE group_ranking_id IS NOT NULL;
CREATE INDEX rankings_region ON rankings (region_id) WHERE region_id IS NOT NULL;

-- El que agrupa vive en la misma comunidad que sus hermanos, no tiene región
-- y no es dimensión ni hermano de otro (no hay grupos de grupos).
CREATE FUNCTION vr_rankings_group_shape() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    g rankings%ROWTYPE;
BEGIN
    IF NEW.group_ranking_id IS NOT NULL THEN
        SELECT * INTO g FROM rankings WHERE id = NEW.group_ranking_id;
        IF g.community_id <> NEW.community_id THEN
            RAISE EXCEPTION 'El ranking que agrupa y sus hermanos viven en la misma comunidad'
                USING ERRCODE = 'check_violation';
        END IF;
        IF g.region_id IS NOT NULL OR g.group_ranking_id IS NOT NULL
           OR g.dimension_id IS NOT NULL OR g.general_ranking_id IS NOT NULL THEN
            RAISE EXCEPTION 'El ranking que agrupa no puede tener región ni ser una dimensión'
                USING ERRCODE = 'check_violation';
        END IF;
        -- Un ranking que ya tuvo temporadas (y quizá votos) no se convierte
        -- en el que agrupa: las familias por región se crean nuevas.
        IF EXISTS (SELECT 1 FROM seasons WHERE ranking_id = g.id) THEN
            RAISE EXCEPTION 'Un ranking con temporadas propias no puede agrupar a otros'
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    -- Si este ranking ya agrupa a otros, no puede volverse regional ni dimensión.
    IF (NEW.region_id IS NOT NULL OR NEW.dimension_id IS NOT NULL)
       AND EXISTS (SELECT 1 FROM rankings WHERE group_ranking_id = NEW.id) THEN
        RAISE EXCEPTION 'Un ranking que agrupa a otros no puede tener región ni ser una dimensión'
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER vr_rankings_group_shape
    BEFORE INSERT OR UPDATE OF region_id, group_ranking_id, dimension_id, community_id ON rankings
    FOR EACH ROW EXECUTE FUNCTION vr_rankings_group_shape();

-- El ranking que agrupa no recibe votos propios: no tiene temporadas.
CREATE FUNCTION vr_seasons_not_for_groups() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM rankings WHERE group_ranking_id = NEW.ranking_id) THEN
        RAISE EXCEPTION 'El ranking que agrupa no tiene temporadas: suma las de sus hermanos'
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER vr_seasons_not_for_groups
    BEFORE INSERT ON seasons
    FOR EACH ROW EXECUTE FUNCTION vr_seasons_not_for_groups();

-- La red completa suma dos relaciones: de qué región es cada hermano y a
-- qué ranking que agrupa pertenece.
CREATE OR REPLACE VIEW network_edges AS
SELECT e.type::text AS type,
       'node:' || e.from_node AS source,
       'node:' || e.to_node   AS target,
       e.valid_from AS since
FROM edges e
WHERE e.valid_to IS NULL
UNION ALL
SELECT 'compite-en', 'node:' || rc.node_id, 'ranking:' || rc.ranking_id, rc.joined_at
FROM ranking_candidates rc
WHERE rc.retired_at IS NULL
UNION ALL
SELECT 'se-ancla-en', 'ranking:' || r.id, 'node:' || r.anchor_node_id, r.created_at
FROM rankings r
UNION ALL
SELECT 'mide', 'ranking:' || r.id, 'node:' || r.dimension_id, r.created_at
FROM rankings r
WHERE r.dimension_id IS NOT NULL
UNION ALL
SELECT 'dimension-de', 'ranking:' || r.id, 'ranking:' || r.general_ranking_id, r.created_at
FROM rankings r
WHERE r.general_ranking_id IS NOT NULL
UNION ALL
SELECT 'de-region', 'ranking:' || r.id, 'node:' || r.region_id, r.created_at
FROM rankings r
WHERE r.region_id IS NOT NULL
UNION ALL
SELECT 'hermano-en', 'ranking:' || r.id, 'ranking:' || r.group_ranking_id, r.created_at
FROM rankings r
WHERE r.group_ranking_id IS NOT NULL;
