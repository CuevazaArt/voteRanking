-- 0150: los mensajes de prueba del formulario de contacto.
--
-- Decisión del 29 de diciembre de 2026: lo que manda quien administra, con su
-- sesión abierta, queda marcado como prueba. Lo marca el servidor por la sesión,
-- nunca por un dato del formulario (contact.py). Los mensajes de antes no lo son.

ALTER TABLE contact_messages ADD COLUMN is_test boolean NOT NULL DEFAULT false;
