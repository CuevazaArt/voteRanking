-- 0030: cada pieza de las misiones tiene su propio número de etapas.
--
-- Palabras del fundador, 22 de diciembre de 2026: "la cantidad de evoluciones
-- o progreso debe ser irregular e inconsistente (unos serán 9 avances otros
-- serán 4 o 7 u 8), debe ser misterioso". Hasta ahora todas tenían cinco, y la
-- tabla no dejaba guardar una etapa mayor. Ahora caben hasta nueve; cuántas
-- tiene cada pieza lo dice su lista en misiones.json. docs/MISIONES.md.
--
-- No cambia ninguna fila. Para volver atrás (solo si ninguna pasa de 5):
--   ALTER TABLE fan_stages DROP CONSTRAINT fan_stages_stage_check;
--   ALTER TABLE fan_stages ADD CONSTRAINT fan_stages_stage_check CHECK (stage BETWEEN 1 AND 5);

ALTER TABLE fan_stages DROP CONSTRAINT fan_stages_stage_check;
ALTER TABLE fan_stages ADD CONSTRAINT fan_stages_stage_check CHECK (stage BETWEEN 1 AND 9);
