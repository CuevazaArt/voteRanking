-- 0031: el asistente de propuestas con IA (docs/ASISTENTE.md).
--
-- Aprobado por el fundador el 22 de diciembre de 2026: orienta al fan antes de
-- publicar y no decide nada. APAGADO mientras no exista VR_ASISTENTE=1; con él
-- apagado estas tablas se quedan vacías.
--
-- Solo agrega. Para quitarlo:
--   DROP TABLE proposal_checks, assistant_usage;

CREATE TABLE proposal_checks (
    id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    created_at       timestamptz NOT NULL,
    -- De quién es. Nunca sale hacia el proveedor de IA. Se va con su cuenta.
    member_id        bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    kind             text NOT NULL CHECK (kind IN ('ranking', 'candidate')),
    -- Solo para un candidato: el ranking al que va.
    ranking_id       bigint REFERENCES rankings ON DELETE CASCADE,
    lang             text NOT NULL,
    title            text NOT NULL,
    body             text NOT NULL,
    -- La huella de lo que escribió y la de la versión corregida: así el
    -- servidor sabe qué se publicó sin fiarse de lo que diga el navegador.
    text_hash        text NOT NULL,
    suggested_title  text,
    suggested_body   text,
    suggested_hash   text,
    light            text NOT NULL CHECK (light IN ('green', 'yellow', 'red')),
    reason           text NOT NULL,
    note             text NOT NULL DEFAULT '',   -- solo la lee el equipo
    model            text NOT NULL,
    rules            text NOT NULL,
    -- Qué pasó después.
    published_at     timestamptz,
    used_suggestion  boolean NOT NULL DEFAULT false,
    thread_id        bigint REFERENCES forum_threads ON DELETE SET NULL,
    -- El fan pidió que lo viera una persona.
    asked_at         timestamptz,
    decision         text CHECK (decision IN ('approved', 'declined')),
    decision_reason  text,
    -- El equipo ya la vio (o ya decidió).
    seen_at          timestamptz,
    seen_by          bigint REFERENCES forum_members ON DELETE SET NULL,
    CHECK ((suggested_hash IS NULL) = (suggested_title IS NULL)),
    CHECK ((suggested_hash IS NULL) = (suggested_body IS NULL)),
    CHECK (decision IS NULL OR asked_at IS NOT NULL)
);
CREATE INDEX proposal_checks_by_member ON proposal_checks (member_id, id DESC);
CREATE INDEX proposal_checks_by_text ON proposal_checks (text_hash, id DESC);
CREATE INDEX proposal_checks_waiting ON proposal_checks (asked_at) WHERE asked_at IS NOT NULL AND decision IS NULL;
CREATE INDEX proposal_checks_notes ON proposal_checks (published_at DESC) WHERE published_at IS NOT NULL AND seen_at IS NULL;

-- Cada revisión pagada, para los topes. Sobrevive al borrado de la cuenta, sin
-- decir de quién era, para que el gasto del mes siga cuadrando.
CREATE TABLE assistant_usage (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    created_at timestamptz NOT NULL,
    member_id  bigint REFERENCES forum_members ON DELETE SET NULL
);
CREATE INDEX assistant_usage_created ON assistant_usage (created_at);
CREATE INDEX assistant_usage_by_member ON assistant_usage (member_id, created_at) WHERE member_id IS NOT NULL;
