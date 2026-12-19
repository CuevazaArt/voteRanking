-- 0016: el freno de precio por candidato.
--
-- Decidido por el fundador el 19 de diciembre de 2026 ("Sí, apruebo ambos"),
-- como punto de partida "sujeta a ajustes sobre revisiones subsecuentes,
-- seguimos en alpha": el precio del voto pagado sube también con los votos
-- pagados que el candidato ya juntó en la temporada, vengan de la wallet que
-- vengan (cost.py). Así una granja de wallets deja de abaratar el empujón.
--
-- Cada temporada guarda, con sus demás reglas:
--   - price_scale (k): la escala del freno. NULL = sin freno.
--   - price_grace: cuántos votos de margen se dan cuando dos fans pagan a la
--     vez el mismo precio (el segundo llega con el candidato ya un voto más
--     caro). Sin margen, ese segundo pago quedaría sin voto.
--
-- Las temporadas que ya fijaron sus reglas reciben k = 10 y margen 2 aquí.
-- Es la única vez que una temporada abierta cambia de reglas, y es a
-- propósito: el freno debe valer desde la alfa, y al llegar esta migración
-- la temporada 1 tiene un solo voto pagado, cuyo veredicto no cambia (con
-- P = 0 el freno cuesta lo mismo que el segundo voto de su wallet).
-- Después de esta migración vuelven a ser permanentes.

ALTER TABLE seasons
    ADD COLUMN price_scale integer CHECK (price_scale > 0),
    ADD COLUMN price_grace integer CHECK (price_grace >= 0);

UPDATE seasons SET price_scale = 10, price_grace = 2 WHERE rules_fixed_at IS NOT NULL;

-- Una temporada sin reglas fijas no tiene margen; con reglas, siempre lo tiene
-- (la escala puede quedar vacía: sin freno).
ALTER TABLE seasons
    ADD CONSTRAINT seasons_grace_with_rules CHECK ((rules_fixed_at IS NULL) = (price_grace IS NULL));

CREATE OR REPLACE FUNCTION seasons_rules_are_permanent() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.rules_fixed_at IS NOT NULL AND (
        NEW.rules_fixed_at IS DISTINCT FROM OLD.rules_fixed_at
        OR NEW.cost_unit IS DISTINCT FROM OLD.cost_unit
        OR NEW.move_cooldown_seconds IS DISTINCT FROM OLD.move_cooldown_seconds
        OR NEW.max_paid_votes IS DISTINCT FROM OLD.max_paid_votes
        OR NEW.price_scale IS DISTINCT FROM OLD.price_scale
        OR NEW.price_grace IS DISTINCT FROM OLD.price_grace) THEN
        RAISE EXCEPTION 'Las reglas de una temporada ya abierta no se cambian'
            USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN NEW;
END $$;
