-- 0014: comentarios en cada ranking.
--
-- Pedido por Juan el 16 de diciembre de 2026 ("si a Comentarios en cada
-- ranking"), sobre sus decisiones de comunidad del 15 de diciembre: comunidad
-- chica, el staff modera al principio, sin mensajes privados y comentarios en
-- cada ranking que se puedan compartir en redes (docs/COMENTARIOS.md).
--
-- Los comentarios no son un sistema aparte: son los mensajes de un hilo del
-- foro de tipo 'comments', uno por ranking, que nace con el primer
-- comentario. Así heredan todo lo que el foro ya tiene: la sesión con la
-- wallet, los reportes con antigüedad, ocultar sin borrar, el registro
-- público de moderación, los límites diarios, retirar lo propio y el botón
-- Traducir.

ALTER TABLE forum_threads DROP CONSTRAINT forum_threads_kind_check;
ALTER TABLE forum_threads ADD CONSTRAINT forum_threads_kind_check
    CHECK (kind IN ('discussion', 'nomination', 'ranking_proposal', 'comments'));

-- Un solo hilo de comentarios por ranking, y siempre ligado a uno.
CREATE UNIQUE INDEX forum_threads_one_comments ON forum_threads (ranking_id) WHERE kind = 'comments';
ALTER TABLE forum_threads ADD CONSTRAINT forum_threads_comments_ranking
    CHECK (kind <> 'comments' OR ranking_id IS NOT NULL);
