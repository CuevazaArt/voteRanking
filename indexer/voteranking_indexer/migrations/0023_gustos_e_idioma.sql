-- 0023: tres gustos, el idioma y borrar la cuenta.
--
-- Decidido por el fundador el 21 de diciembre de 2026 ("Tres gustos e
-- idioma"): hasta tres temas del catálogo, voluntarios, que ordenan el inicio
-- de esa persona, y el idioma en que usa el sitio. No se piden correo, país ni
-- cómo se enteró. Los gustos los elige la persona: nunca se deducen de sus
-- votos. Ver docs/CUENTA.md.

CREATE TABLE member_tastes (
    member_id bigint NOT NULL REFERENCES forum_members(id) ON DELETE CASCADE,
    -- La comunidad del catálogo ("science", "flavors"…).
    node_id   bigint NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
    PRIMARY KEY (member_id, node_id)
);

ALTER TABLE forum_members
    -- NULL: no se guarda (no lo tenía, o la persona lo borró).
    ADD COLUMN language  text CHECK (language ~ '^[a-z]{2}$'),
    -- Cuándo borró su cuenta. Solo queda una fila así si hay mensajes que la
    -- necesitan, o mientras se conserva el rango de edad (30 días).
    ADD COLUMN closed_at timestamptz;
