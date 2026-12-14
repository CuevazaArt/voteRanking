-- 0002: la red y el catálogo.
--
-- voteRanking se organiza como una red, no como un árbol fijo. Hay "cosas"
-- (nodos) y relaciones con tipo entre ellas (aristas). El bosque (rubro,
-- árboles, ramas), la taxonomía comunidad > categoría > clase > tipo y las
-- dimensiones que cruzan todo (voz, baile) son solo conjuntos distintos de
-- nodos y de tipos de relación: sumar otra forma de organizar es agregar
-- filas, no tablas.

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE DOMAIN slug AS text CHECK (VALUE ~ '^[a-z0-9][a-z0-9-]{0,63}$');

-- Vocabulario abierto de clases de nodo.
CREATE TABLE node_kinds (
    slug        slug PRIMARY KEY,
    name        text NOT NULL,
    description text NOT NULL DEFAULT ''
);

INSERT INTO node_kinds (slug, name, description) VALUES
    ('comunidad', 'Comunidad', 'Un fandom o rubro: el espacio donde viven sus rankings.'),
    ('categoria', 'Categoría', 'Agrupación amplia dentro de una comunidad.'),
    ('clase',     'Clase',     'Agrupación dentro de una categoría.'),
    ('tipo',      'Tipo',      'Agrupación fina dentro de una clase.'),
    ('candidato', 'Candidato', 'Lo que se vota: un personaje, una obra, una persona.'),
    ('dimension', 'Dimensión', 'Un aspecto que cruza la red: voz, baile, poder, carisma.');

CREATE TABLE nodes (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    kind        slug NOT NULL REFERENCES node_kinds,
    -- El slug es el nombre permanente del nodo: es lo que se escribe en el
    -- memo del voto y queda para siempre en la cadena. No se cambia; lo que
    -- se puede cambiar es el nombre visible.
    slug        slug NOT NULL UNIQUE,
    name        text NOT NULL,
    description text NOT NULL DEFAULT '',
    attrs       jsonb NOT NULL DEFAULT '{}',
    created_at  timestamptz NOT NULL DEFAULT now(),
    retired_at  timestamptz,
    -- Permite que otras tablas exijan "un nodo de tal clase" (ver rankings).
    UNIQUE (id, kind)
);

CREATE INDEX nodes_kind ON nodes (kind);

CREATE FUNCTION nodes_slug_is_permanent() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.slug <> OLD.slug THEN
        RAISE EXCEPTION 'El slug de un nodo no se cambia: ya puede estar escrito en la cadena'
            USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER nodes_slug_is_permanent
    BEFORE UPDATE ON nodes
    FOR EACH ROW EXECUTE FUNCTION nodes_slug_is_permanent();

-- Vocabulario abierto de tipos de relación.
CREATE TABLE edge_types (
    slug         slug PRIMARY KEY,
    name         text NOT NULL,          -- se lee de origen a destino: "pertenece a"
    inverse_name text NOT NULL,          -- se lee de destino a origen: "contiene"
    acyclic      boolean NOT NULL DEFAULT false,  -- jerarquía: no admite ciclos
    description  text NOT NULL DEFAULT ''
);

INSERT INTO edge_types (slug, name, inverse_name, acyclic, description) VALUES
    ('pertenece-a',     'pertenece a',        'contiene',           true,
     'El origen forma parte del destino. Un nodo puede pertenecer a varios.'),
    ('subcategoria-de', 'es subcategoría de', 'tiene subcategoría', true,
     'El origen es una división más fina del destino.'),
    ('subdimension-de', 'es subdimensión de', 'se divide en',       true,
     'Una dimensión que nació de dividir otra.'),
    ('relacionado-con', 'se relaciona con',   'se relaciona con',   false,
     'Vínculo libre entre dos nodos, sin jerarquía.');

CREATE TABLE edges (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type       slug NOT NULL REFERENCES edge_types,
    from_node  bigint NOT NULL REFERENCES nodes,
    to_node    bigint NOT NULL REFERENCES nodes,
    attrs      jsonb NOT NULL DEFAULT '{}',
    -- La red cambia con el tiempo y guarda su historia: una relación que
    -- termina no se borra, se le pone fecha de fin.
    valid_from timestamptz NOT NULL DEFAULT now(),
    valid_to   timestamptz,
    CHECK (from_node <> to_node),
    CHECK (valid_to IS NULL OR valid_to > valid_from)
);

CREATE UNIQUE INDEX edges_current ON edges (type, from_node, to_node) WHERE valid_to IS NULL;
CREATE INDEX edges_from ON edges (from_node, type) WHERE valid_to IS NULL;
CREATE INDEX edges_to ON edges (to_node, type) WHERE valid_to IS NULL;

-- En los tipos jerárquicos no se permite cerrar un ciclo (A pertenece a B,
-- B pertenece a A). Entre tipos distintos sí puede haber caminos cruzados:
-- eso es justo lo que hace de esto una red.
CREATE FUNCTION edges_no_cycle() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.valid_to IS NULL
       AND (SELECT acyclic FROM edge_types WHERE slug = NEW.type) THEN
        IF EXISTS (
            WITH RECURSIVE up(node) AS (
                SELECT NEW.to_node
                UNION
                SELECT e.to_node
                FROM edges e JOIN up ON e.from_node = up.node
                WHERE e.type = NEW.type AND e.valid_to IS NULL AND e.id IS DISTINCT FROM NEW.id
            )
            SELECT 1 FROM up WHERE node = NEW.from_node
        ) THEN
            RAISE EXCEPTION 'La relación "%" entre los nodos % y % cerraría un ciclo',
                NEW.type, NEW.from_node, NEW.to_node
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER edges_no_cycle
    BEFORE INSERT OR UPDATE ON edges
    FOR EACH ROW EXECUTE FUNCTION edges_no_cycle();

-- Un ranking es lo que la red produce: una pregunta ("¿quién es el mago más
-- poderoso?") anclada a un nodo. Su lista de miembros es la relación
-- "compite en"; vive en su propia tabla porque de ella cuelgan los votos.
--
-- Dimensiones: cada dimensión de un ranking (voz, baile, poder) es un
-- ranking hermano, con su propia lista de votos, ligado a su ranking general
-- por general_ranking_id. Así un candidato tiene una posición general y una
-- posición por cada dimensión, y el memo del voto no cambia: votar una
-- dimensión es votar en su ranking.
CREATE TABLE rankings (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    community_id   bigint NOT NULL,                    -- "c" del memo
    community_kind slug GENERATED ALWAYS AS ('comunidad') STORED,
    slug           slug NOT NULL,                      -- "r" del memo; permanente
    title          text NOT NULL,
    description    text NOT NULL DEFAULT '',
    anchor_node_id bigint NOT NULL REFERENCES nodes,   -- el nodo de la red que rankea
    dimension_id   bigint,                             -- qué aspecto mide, si mide uno
    dimension_kind slug GENERATED ALWAYS AS ('dimension') STORED,
    general_ranking_id bigint REFERENCES rankings,     -- su ranking general, si es una dimensión
    -- Etapa del ciclo de vida (DISENO.md, sección 3 bis). Es una etiqueta
    -- para la web y el foro; lo que decide si un voto cuenta son las
    -- temporadas, que tienen fechas y por eso se pueden reconstruir.
    status         text NOT NULL DEFAULT 'nomination'
                   CHECK (status IN ('nomination', 'curation', 'voting', 'consolidated', 'archived')),
    -- Reglas propias del ranking; si van vacías se usan las generales.
    move_cooldown_seconds integer CHECK (move_cooldown_seconds >= 0),
    cost_unit             numeric(78, 0) CHECK (cost_unit >= 0),
    created_at     timestamptz NOT NULL DEFAULT now(),
    UNIQUE (community_id, slug),
    FOREIGN KEY (community_id, community_kind) REFERENCES nodes (id, kind),
    FOREIGN KEY (dimension_id, dimension_kind) REFERENCES nodes (id, kind),
    CHECK (general_ranking_id IS NULL OR dimension_id IS NOT NULL),
    CHECK (general_ranking_id <> id)
);

CREATE INDEX rankings_anchor ON rankings (anchor_node_id);
-- Un ranking general tiene, como mucho, un ranking por dimensión.
CREATE UNIQUE INDEX rankings_one_per_dimension
    ON rankings (general_ranking_id, dimension_id) WHERE general_ranking_id IS NOT NULL;

CREATE FUNCTION rankings_slug_is_permanent() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.slug <> OLD.slug OR NEW.community_id <> OLD.community_id THEN
        RAISE EXCEPTION 'El slug y la comunidad de un ranking no se cambian: ya pueden estar escritos en la cadena'
            USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER rankings_slug_is_permanent
    BEFORE UPDATE ON rankings
    FOR EACH ROW EXECUTE FUNCTION rankings_slug_is_permanent();

-- Rondas de postulación. La ronda 1 arma la lista fundadora; las siguientes
-- son las rondas periódicas de miembros nuevos. La huella de la lista final
-- (un hash publicado en la cadena) se guarda aquí cuando exista.
CREATE TABLE ranking_rounds (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ranking_id   bigint NOT NULL REFERENCES rankings,
    number       integer NOT NULL CHECK (number >= 1),
    opens_at     timestamptz,
    closes_at    timestamptz,
    list_hash    text,
    list_chain   text,
    list_tx_hash text,
    UNIQUE (ranking_id, number),
    CHECK (closes_at IS NULL OR opens_at IS NULL OR closes_at > opens_at)
);

-- "Compite en": qué nodos son miembros de qué ranking, y desde cuándo.
-- Un miembro nuevo entra sin votos y su historia empieza en joined_at.
CREATE TABLE ranking_candidates (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ranking_id bigint NOT NULL REFERENCES rankings,
    node_id    bigint NOT NULL REFERENCES nodes,
    round_id   bigint REFERENCES ranking_rounds,
    joined_at  timestamptz NOT NULL,
    retired_at timestamptz,
    UNIQUE (ranking_id, node_id),
    CHECK (retired_at IS NULL OR retired_at > joined_at)
);

CREATE INDEX ranking_candidates_node ON ranking_candidates (node_id);

-- Temporadas de cada ranking. Un voto cuenta en la temporada que cubre su
-- hora en la cadena. La última puede no tener fecha de fin todavía.
CREATE TABLE seasons (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ranking_id bigint NOT NULL REFERENCES rankings,
    number     integer NOT NULL CHECK (number >= 1),
    starts_at  timestamptz NOT NULL,
    ends_at    timestamptz,
    UNIQUE (ranking_id, number),
    CHECK (ends_at IS NULL OR ends_at > starts_at),
    -- Dos temporadas del mismo ranking no se pueden encimar.
    EXCLUDE USING gist (ranking_id WITH =, tstzrange(starts_at, ends_at) WITH &&)
);

CREATE INDEX seasons_ranking ON seasons (ranking_id, starts_at);

-- Toda la red en una sola vista de aristas, para graficarla: las relaciones
-- libres, quién compite en qué ranking, dónde se ancla cada ranking y qué
-- dimensión mide. Los rankings aparecen como "ranking:<id>".
CREATE VIEW network_edges AS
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
WHERE r.general_ranking_id IS NOT NULL;
