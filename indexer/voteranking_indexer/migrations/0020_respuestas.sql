-- 0020: responder a un mensaje en particular.
--
-- Pedido del fundador el 21 de diciembre de 2026 (punto 47 de la revisión de
-- la alpha): "posibilidad de desarrollar conversaciones y discuciones de forma
-- facil e intuitiva para navegar la discusion". docs/FORO_Y_CICLO.md, sección 8.
--
-- Solo agrega dos columnas vacías: lo ya escrito queda igual, sin respuesta a
-- nadie. Para quitarlo basta con borrar las dos columnas; los mensajes se
-- quedan, en orden de llegada:
--   ALTER TABLE forum_posts DROP COLUMN branch_id, DROP COLUMN reply_to;
--
--   reply_to:  el mensaje al que contesta.
--   branch_id: el mensaje que abrió esa rama. Es el mismo para una respuesta y
--              para la respuesta a esa respuesta, así una rama se lee completa
--              sin recorrerla paso por paso.

ALTER TABLE forum_posts
    ADD COLUMN reply_to  bigint REFERENCES forum_posts,
    ADD COLUMN branch_id bigint REFERENCES forum_posts,
    -- Van juntas, y nadie se contesta a sí mismo: se contesta algo ya escrito.
    ADD CONSTRAINT forum_posts_reply_has_branch CHECK ((reply_to IS NULL) = (branch_id IS NULL)),
    ADD CONSTRAINT forum_posts_reply_goes_back CHECK (reply_to < id AND branch_id <= reply_to);

CREATE INDEX forum_posts_branch ON forum_posts (branch_id, id) WHERE branch_id IS NOT NULL;
