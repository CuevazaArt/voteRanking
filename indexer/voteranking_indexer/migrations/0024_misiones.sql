-- 0024: las etapas que un fan ya ganó en sus misiones.
--
-- Puntos 9, 14 y 37 de la revisión de la alpha (21 de diciembre de 2026). El
-- avance NO se guarda: se calcula de los votos y del foro cada vez que su
-- dueño lo mira (missions.py), y por eso se recalcula entero al cambiar una
-- regla. Aquí queda solo el piso: cada etapa que la persona ya vio ganada. Así
-- una regla más dura, o una reacción que alguien retira, no le quita nada
-- ("lo ganado nunca se quita"). docs/MISIONES.md.
--
-- Es privado: solo se lee con la sesión de su dueño (docs/VOTO_OCULTO.md), y
-- se va con la cuenta. Para quitarlo: DROP TABLE fan_seals, fan_stages;

CREATE TABLE fan_stages (
    member_id  bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    piece      text NOT NULL,
    stage      smallint NOT NULL CHECK (stage BETWEEN 1 AND 5),
    reached_at timestamptz NOT NULL,
    -- El ranking que la hizo crecer, para la tarjeta. Vacío: no salió de uno.
    ranking_id bigint REFERENCES rankings,
    PRIMARY KEY (member_id, piece, stage)
);

-- Los sellos ya vistos, uno por ranking y uno por temporada cerrada. Cuando la
-- red de pruebas se reinicia sus votos se borran, y el sello se queda.
CREATE TABLE fan_seals (
    member_id  bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    kind       text NOT NULL CHECK (kind IN ('ranking', 'season')),
    key        text NOT NULL,   -- el id del ranking, o la fecha de cierre
    data       jsonb NOT NULL,
    PRIMARY KEY (member_id, kind, key)
);
