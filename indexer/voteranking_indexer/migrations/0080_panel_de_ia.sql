-- 0080: el panel de IA de cada tema (docs/PANEL_DE_IA.md).
--
-- Juan lo eligió el 26 de diciembre de 2026: tres modelos del proveedor que el sitio ya
-- usa, y a cada uno se le pregunta una sola vez por su favorito. APAGADO de origen: sin
-- VR_PANEL=1, un tope de gasto y una clave, nada escribe aquí y la web no lo enseña.
--
-- No es un voto: ninguna tabla del conteo lee esta, y esta no guarda nada de los fans.
--
-- El número salta a propósito: 0045, 0061 y 0070 son de otros cambios en curso. Cada
-- migración se aplica por su nombre, sin importar en qué orden se unan.
--
-- Para quitarlo todo: DROP TABLE ai_panel_asks; (y volver a la lista de eventos de 0015)

CREATE TABLE ai_panel_asks (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    topic_id       bigint NOT NULL REFERENCES topics,
    season_id      bigint NOT NULL REFERENCES seasons,
    -- 1 es la única que se hace sola. Las demás las pide el administrador, y la web
    -- dice cuántas van: preguntar hasta que salga lo que uno quiere se tiene que notar.
    round          integer NOT NULL DEFAULT 1 CHECK (round > 0),
    model          text NOT NULL,          -- a quién se le preguntó
    answered_by    text,                   -- el modelo exacto que dice la respuesta
    asked_at       timestamptz NOT NULL,
    -- Lo que se le enseñó: la pregunta como estaba escrita, qué instrucciones (ai_panel.py,
    -- INSTRUCTIONS) y los candidatos en el orden barajado en que los vio.
    question       text NOT NULL,
    instructions   smallint NOT NULL,
    shown          text[] NOT NULL CHECK (cardinality(shown) >= 2),
    -- asking: se está preguntando (o el lector se apagó a la mitad). declined: el modelo no
    -- quiso contestar. failed: contestó algo que no sirve, o no se supo qué contestó.
    state          text NOT NULL CHECK (state IN ('asking', 'picked', 'declined', 'failed')),
    candidate_id   bigint REFERENCES topic_candidates,   -- su favorito: siempre uno que existe
    input_tokens   integer NOT NULL DEFAULT 0,
    output_tokens  integer NOT NULL DEFAULT 0,
    -- Millonésimas de dólar. Mientras pregunta, lo más que puede costar; después, lo que costó.
    cost_microusd  bigint NOT NULL CHECK (cost_microusd >= 0),
    CHECK ((state = 'picked') = (candidate_id IS NOT NULL))
);

-- Una sola respuesta de cada modelo por tema, temporada y ronda.
CREATE UNIQUE INDEX ai_panel_one_answer ON ai_panel_asks (topic_id, season_id, round, model)
    WHERE state IN ('picked', 'declined');
-- Para el tope del mes.
CREATE INDEX ai_panel_asked ON ai_panel_asks (asked_at);

-- Cuántos abren el panel, en la medición con permiso de siempre (docs/MEDICION.md).
ALTER TABLE measure_events DROP CONSTRAINT measure_events_name_check;
ALTER TABLE measure_events ADD CONSTRAINT measure_events_name_check CHECK (name IN (
    'page_view', 'alpha_welcome', 'wallet_connected',
    'vote_open', 'vote_signed', 'vote_failed', 'vote_free', 'vote_paid',
    'share', 'comment_post', 'forum_post', 'contact_sent', 'ai_panel_open'));
