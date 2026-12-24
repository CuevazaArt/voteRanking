-- 0025: la cinta de cada fan (Ranking Ribbon). PROVISIONAL.
--
-- Pedido por el fundador el 21 de diciembre de 2026: una cinta donde el fan
-- arrastra las piezas de un ranking y les da su lugar. Sobre qué significa
-- ese orden dijo "dejalo provicional como creas mejor pero a discutir mas a
-- fondo despues". Lo provisional: la cinta es solo de su dueño, no se firma,
-- no se paga y NO cuenta como voto. Nada de aquí entra al conteo.
-- Ver docs/CINTA.md.
--
-- El número salta el 0022, 0023 y 0024 a propósito: son de otras ramas de la
-- misma revisión. Las migraciones se anotan por nombre, así que da igual cuál
-- entre primero.

CREATE TABLE fan_ribbons (
    member_id  bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    ranking_id bigint NOT NULL REFERENCES rankings,
    -- Los miembros del ranking, del mejor al menos mejor, por su nodo.
    nodes      bigint[] NOT NULL CHECK (cardinality(nodes) BETWEEN 1 AND 200),
    -- true: traía a todos los que competían al guardarla. Las misiones cuentan
    -- estas: SELECT count(*) FROM fan_ribbons WHERE member_id = … AND complete
    complete   boolean NOT NULL,
    saved_at   timestamptz NOT NULL,
    PRIMARY KEY (member_id, ranking_id)
);
