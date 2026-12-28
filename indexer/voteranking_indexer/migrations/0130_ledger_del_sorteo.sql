-- 0130: la columna del ledger que decide un sorteo deja de llamarse "lucky".
--
-- Decidido el 28 de diciembre de 2026 (docs/SORTEO.md): el sorteo de piezas únicas se
-- llama Piece Draw, y ni sus textos ni sus nombres hablan de suerte. El ledger de cierre
-- más la espera es el "draw ledger": la columna, y el campo que contesta el lector, se
-- llaman igual.
--
-- La tabla está vacía mientras el sorteo siga apagado. Para volver atrás:
--   ALTER TABLE draws RENAME COLUMN draw_ledger TO lucky_ledger;

ALTER TABLE draws RENAME COLUMN lucky_ledger TO draw_ledger;
