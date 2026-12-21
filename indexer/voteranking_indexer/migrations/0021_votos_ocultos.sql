-- 0021: el voto oculto en el sitio ("Hidden on voteRanking").
--
-- Decidido por el fundador el 21 de diciembre de 2026 ("Sí, así"): un
-- interruptor para toda la cuenta, apagado de origen. El voto cuenta igual,
-- pero el sitio y su API no dicen de quién es. En XRPL sigue a la vista: por
-- eso no se llama "secreto". Ver docs/VOTO_OCULTO.md.
--
-- Vive en la cuenta y no en cada voto: prenderlo cubre también los votos de
-- antes, y apagarlo los vuelve a mostrar.

ALTER TABLE forum_members ADD COLUMN votes_hidden boolean NOT NULL DEFAULT false;
