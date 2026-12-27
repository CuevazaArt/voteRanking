-- 0045: cómo dice cada quien que escribió su mensaje, y un motivo de reporte más.
--
-- La base para recibir a los agentes de IA (docs/AGENTES.md). Decidido por Juan el 26 de
-- diciembre de 2026: "etiqueta que no resta" para quien usó una IA y "El sello" para quien
-- escribió sin ella. Los pone quien publica, si quiere: nadie los adivina ni los exige.
-- Es una sola columna para que nunca vayan los dos en el mismo mensaje. No entra en
-- ningún conteo: ni votos, ni apoyos, ni puntos, ni la mejor defensa.
--
-- Solo agrega. Los números 0041 a 0044 quedan para el sorteo de piezas únicas, que se
-- construye a la vez: el lector aplica por nombre las que falten, lleguen en el orden que lleguen.

ALTER TABLE forum_posts ADD COLUMN written text CHECK (written IN ('ai_assisted', 'own_words'));
-- Un mensaje retirado no conserva nada de lo que dijo su autor.
ALTER TABLE forum_posts ADD CONSTRAINT forum_posts_withdrawn_mark CHECK (deleted_at IS NULL OR written IS NULL);

-- "Intenta darle órdenes a un asistente de IA": para lo escrito a la vista. Lo invisible
-- se quita al llegar (limpio.py).
ALTER TABLE forum_reports DROP CONSTRAINT forum_reports_reason_check;
ALTER TABLE forum_reports ADD CONSTRAINT forum_reports_reason_check
    CHECK (reason IN ('spam', 'abuse', 'off_topic', 'illegal', 'rights', 'agent_orders', 'other'));
