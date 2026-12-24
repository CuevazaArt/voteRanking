-- 0035: la nota del voto nombra solo el tema y el candidato.
--
-- Decidido por Juan el 24 de diciembre de 2026: "Solo tema y candidato". La nota
-- nueva (voteRanking/v2, memo.py) ya no lleva la galaxia, así que un tema puede
-- cambiar de categoría, y una categoría de galaxia, sin tocar un voto.

-- Lo que dice la nota: desde aquí no trae comunidad. Las notas que ya estaban en
-- la bitácora conservan la suya, porque lo que dijo la cadena no se edita.
ALTER TABLE chain_votes ALTER COLUMN community DROP NOT NULL;

-- El nombre corto de un tema es único en todo el sitio, no solo en su galaxia.
-- (Contiene a la regla anterior, UNIQUE (community_id, slug), que ya no hace falta.)
CREATE UNIQUE INDEX rankings_slug_is_unique ON rankings (slug);
ALTER TABLE rankings DROP CONSTRAINT rankings_community_id_slug_key;

-- Un nombre corto es permanente desde su primer voto, y solo si viaja en la nota:
-- el del tema y el del candidato. Los de galaxias, categorías, clases y cohortes no
-- van en ningún voto (salvo el de una categoría votada en el Gran Ranking).
CREATE INDEX chain_votes_ranking ON chain_votes (ranking, candidate);

CREATE OR REPLACE FUNCTION rankings_slug_is_permanent() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.slug <> OLD.slug AND EXISTS (SELECT 1 FROM chain_votes WHERE ranking = OLD.slug) THEN
        RAISE EXCEPTION 'El nombre corto "%" ya está escrito en un voto: no se cambia', OLD.slug
            USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION nodes_slug_is_permanent() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.slug <> OLD.slug AND EXISTS (SELECT 1 FROM chain_votes WHERE candidate = OLD.slug) THEN
        RAISE EXCEPTION 'El nombre corto "%" ya está escrito en un voto: no se cambia', OLD.slug
            USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN NEW;
END $$;
