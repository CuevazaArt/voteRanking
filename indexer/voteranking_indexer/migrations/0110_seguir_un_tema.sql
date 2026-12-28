-- 0110: el toque "Sigo con…", y el boleto del sorteo por semanas de seguir temas.
--
-- Elegido el 27 de diciembre de 2026 (docs/SEGUIR_UN_TEMA.md): seguir se dice con un toque,
-- las piezas crecen con tres temas por semana, un boleto cada tres semanas y los Boosts ya no suman.
--
-- fan_follows es un dato nuevo por cuenta: en qué tema y qué día dijo el fan que sigue
-- con su favorito. Sin hora y sin decir quién es el favorito, que ya lo dice su voto. Es
-- privado: solo se lee con la sesión de su dueño, no sale en ninguna respuesta pública y
-- se va con la cuenta (Forum._close_account). Un tema se dice una vez por semana, de
-- lunes a domingo en UTC, y lo cuida la base.
--
-- Los sorteos siguen apagados y no hay ninguno anunciado, así que sus dos columnas
-- cambian de nombre sin convertir nada.
--
-- Para quitarlo todo:
--   DROP TABLE fan_follows;
--   ALTER TABLE draws RENAME COLUMN weeks_per_ticket TO votes_per_ticket;
--   ALTER TABLE draw_entrants RENAME COLUMN weeks TO own_votes;

CREATE TABLE fan_follows (
    member_id bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    topic_id  bigint NOT NULL REFERENCES topics,
    week      date NOT NULL CHECK (extract(isodow FROM week) = 1),  -- el lunes de esa semana
    day       date NOT NULL,                                        -- el día, en UTC
    PRIMARY KEY (member_id, topic_id, week),
    CHECK (day BETWEEN week AND week + 6)
);

ALTER TABLE draws RENAME COLUMN votes_per_ticket TO weeks_per_ticket;
ALTER TABLE draw_entrants RENAME COLUMN own_votes TO weeks;
COMMENT ON COLUMN draws.weeks_per_ticket IS 'semanas de la temporada siguiendo algún tema por cada boleto';
COMMENT ON COLUMN draw_entrants.weeks IS 'semanas de la temporada en que siguió algún tema, al cerrar la lista. Es público; en qué temas, no';
