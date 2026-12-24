-- 0032: el freno por candidato pasa de k = 10 a k = 50, también en la
-- temporada que ya está abierta.
--
-- Decidido por el fundador el 24 de diciembre de 2026 ("freno en 50 si notamos
-- abuso lo cambiamos", y "Sí, cámbialo ahora" para la temporada actual). El
-- valor de las temporadas que se abran está en paradigma.py (PRICE_SCALE).
--
-- Es una excepción única a la regla de la 0010: las reglas de una temporada
-- abierta no se cambian. Se puede porque estamos en la alfa y la temporada 1
-- tiene un solo voto pagado, cuyo veredicto no cambia: con P = 0 el freno
-- cuesta 1 unidad con cualquier k. Un k mayor nunca sube un precio, así que lo
-- que alcanzaba con 10 sigue alcanzando con 50 para los mismos votos previos.
--
-- Solo toca las temporadas que tienen el 10 y no han terminado: una cerrada se
-- queda como se jugó. El candado se quita y se vuelve a poner dentro de la
-- misma transacción (db.migrate), así que nadie llega a ver la tabla sin él.

ALTER TABLE seasons DISABLE TRIGGER seasons_rules_are_permanent;

UPDATE seasons SET price_scale = 50
 WHERE price_scale = 10 AND rules_fixed_at IS NOT NULL AND (ends_at IS NULL OR ends_at > now());

ALTER TABLE seasons ENABLE TRIGGER seasons_rules_are_permanent;
