-- 0006: la etiqueta de cada postulado y la presentación de cada ranking,
-- con historia.
--
-- Decidido por el fundador el 14 de diciembre de 2026 ("la etiqueta con
-- historia como todo por ahora"; docs/POSTULADO_TIPO.md, opción 2).
--
-- Cada cambio de título, lema, imagen, animación o sonido es una versión
-- nueva: la anterior no se borra, se cierra con valid_to. Así queda quién lo
-- decidió y cuándo, igual que las relaciones de la red. El slug del nodo no
-- cambia nunca; lo que cambia es su etiqueta.

CREATE TABLE candidate_labels (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    node_id     bigint NOT NULL REFERENCES nodes,
    title       text NOT NULL CHECK (length(title) BETWEEN 1 AND 48),
    -- El lema: el texto poético que define al postulado. Vacío mientras se
    -- escribe.
    motto       text NOT NULL DEFAULT '' CHECK (length(motto) <= 140),
    image       jsonb NOT NULL DEFAULT '{}',   -- describe, alt, fuente, archivo, estado
    animation   jsonb NOT NULL DEFAULT '{}',   -- acento y, si lo pide, su preset
    sound       jsonb NOT NULL DEFAULT '{}',   -- motivo en grados de la escala
    notices     text[] NOT NULL DEFAULT '{}',  -- avisos que el staff debe resolver
    meta        jsonb NOT NULL DEFAULT '{}',   -- versión del formato, textos pendientes
    status      text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ready')),
    -- De dónde salió esta versión: un catálogo precurado, el foro o el staff.
    source      text NOT NULL DEFAULT 'catalogo' CHECK (source IN ('catalogo', 'foro', 'staff')),
    proposed_by bigint REFERENCES forum_members,
    decided_by  bigint REFERENCES forum_members,
    reason      text NOT NULL DEFAULT '',
    valid_from  timestamptz NOT NULL DEFAULT now(),
    valid_to    timestamptz,
    CHECK (valid_to IS NULL OR valid_to > valid_from),
    -- Una etiqueta lista no tiene avisos pendientes ni lema vacío.
    CHECK (status = 'draft' OR (motto <> '' AND cardinality(notices) = 0))
);

-- Una sola etiqueta vigente por postulado.
CREATE UNIQUE INDEX candidate_labels_current ON candidate_labels (node_id) WHERE valid_to IS NULL;
CREATE INDEX candidate_labels_history ON candidate_labels (node_id, valid_from DESC);

-- La presentación de un ranking: el preset de animación y el timbre que
-- heredan sus postulados. También con historia.
CREATE TABLE ranking_presentations (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ranking_id bigint NOT NULL REFERENCES rankings,
    attrs      jsonb NOT NULL DEFAULT '{}',    -- preset, timbre, imagen del ranking
    source     text NOT NULL DEFAULT 'catalogo' CHECK (source IN ('catalogo', 'foro', 'staff')),
    decided_by bigint REFERENCES forum_members,
    reason     text NOT NULL DEFAULT '',
    valid_from timestamptz NOT NULL DEFAULT now(),
    valid_to   timestamptz,
    CHECK (valid_to IS NULL OR valid_to > valid_from)
);

CREATE UNIQUE INDEX ranking_presentations_current
    ON ranking_presentations (ranking_id) WHERE valid_to IS NULL;

-- La historia no se reescribe: una versión solo se puede cerrar, una vez.
CREATE FUNCTION label_history_only_closes() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'Las versiones de una etiqueta no se borran: se cierran'
            USING ERRCODE = 'restrict_violation';
    END IF;
    IF OLD.valid_to IS NOT NULL
       OR (to_jsonb(NEW) - 'valid_to') IS DISTINCT FROM (to_jsonb(OLD) - 'valid_to') THEN
        RAISE EXCEPTION 'Una versión de etiqueta no se edita: se cierra y se agrega otra'
            USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER candidate_labels_only_close
    BEFORE UPDATE OR DELETE ON candidate_labels
    FOR EACH ROW EXECUTE FUNCTION label_history_only_closes();

CREATE TRIGGER ranking_presentations_only_close
    BEFORE UPDATE OR DELETE ON ranking_presentations
    FOR EACH ROW EXECUTE FUNCTION label_history_only_closes();

-- La etiqueta vigente de cada postulado, para leerla sin pensar en fechas.
CREATE VIEW current_candidate_labels AS
SELECT l.*, n.slug::text AS slug
FROM candidate_labels l JOIN nodes n ON n.id = l.node_id
WHERE l.valid_to IS NULL;
