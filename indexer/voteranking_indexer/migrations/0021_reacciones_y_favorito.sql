-- 0021: reacciones a un mensaje y el favorito que defiende.
--
-- Decidido por el fundador el 21 de diciembre de 2026: "Reacciones y su
-- favorito" (punto 47 de la revisión de la alpha). docs/FORO_Y_CICLO.md,
-- sección 10.
--
-- Solo agrega: lo ya escrito queda sin favorito y sin reacciones. Para quitarlo:
--   DROP TABLE forum_reactions, forum_reaction_quota;
--   ALTER TABLE forum_posts DROP COLUMN backs_id;
--
-- El favorito lo elige la persona al escribir y puede quedar vacío. Nunca se
-- llena con sus votos: ver votos ajenos aquí rompería el voto oculto.

ALTER TABLE forum_posts ADD COLUMN backs_id bigint REFERENCES ranking_candidates;

-- Una de cada tipo por persona y mensaje. Ninguna es negativa.
CREATE TABLE forum_reactions (
    post_id    bigint NOT NULL REFERENCES forum_posts ON DELETE CASCADE,
    member_id  bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    kind       text NOT NULL CHECK (kind IN ('applause', 'good_point', 'convinced', 'fun')),
    created_at timestamptz NOT NULL,
    PRIMARY KEY (post_id, member_id, kind)
);
CREATE INDEX forum_reactions_member ON forum_reactions (member_id);

-- Cuántas veces puso o quitó una reacción en el día. Quitar también cuenta: si
-- no, poner y quitar sin parar no tendría límite.
CREATE TABLE forum_reaction_quota (
    member_id bigint PRIMARY KEY REFERENCES forum_members ON DELETE CASCADE,
    day       date NOT NULL,
    used      integer NOT NULL CHECK (used > 0)
);
