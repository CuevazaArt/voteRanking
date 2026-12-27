-- 0071: los casos de Clean Count se publican sin direcciones.
--
-- Decidido por el fundador el 27 de diciembre de 2026 (docs/CLEAN_COUNT.md): la página
-- de un caso dice la maña, los temas, los candidatos y cuántas wallets fueron. Como ya
-- no enseña ninguna, sobra la marca de cuáles no se enseñaban.
--
-- La tabla está vacía mientras Clean Count siga apagado. Para volver atrás:
--   ALTER TABLE clean_case_wallets ADD COLUMN unlisted boolean NOT NULL DEFAULT false;

ALTER TABLE clean_case_wallets DROP COLUMN unlisted;
