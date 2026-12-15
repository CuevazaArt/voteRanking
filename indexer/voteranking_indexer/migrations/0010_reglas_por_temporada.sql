-- 0010: cada temporada guarda las reglas del voto con las que se abrió.
--
-- Decidido por el fundador el 15 de diciembre de 2026: las reglas del voto
-- (unidad del precio, espera para mover el voto gratis y tope de votos
-- pagados) quedan fijas en cada temporada. Antes salían de las variables de
-- entorno en cada cálculo, así que cambiarlas y hacer `rebuild` volvía a
-- juzgar temporadas ya cerradas con reglas nuevas.
--
-- Cómo queda:
--   - Una temporada guarda sus reglas cuando empieza (cuando el lector la ve
--     abierta, o con el primer voto que cae en ella): las propias del
--     ranking si las tiene y, si no, las del entorno en ese momento.
--   - Una vez guardadas, no se cambian. El motor y `rebuild` juzgan cada
--     voto con las reglas de su temporada.
--   - Las variables de entorno solo deciden las reglas de las temporadas que
--     se abran desde ahora. Las que ya empezaron al llegar esta migración
--     toman las del entorno al primer arranque del lector.
--
-- Estas columnas son catálogo, no estado calculado: `rebuild` no las borra.
-- Se numera 0010 porque 0009 queda para otro cambio en curso.

ALTER TABLE seasons
    ADD COLUMN cost_unit             numeric(78, 0) CHECK (cost_unit >= 0),
    ADD COLUMN move_cooldown_seconds integer CHECK (move_cooldown_seconds >= 0),
    ADD COLUMN max_paid_votes        integer CHECK (max_paid_votes >= 0),
    ADD COLUMN rules_fixed_at        timestamptz,
    -- Las tres reglas se guardan juntas, o ninguna.
    ADD CONSTRAINT seasons_rules_all_or_none CHECK (
        (rules_fixed_at IS NULL AND cost_unit IS NULL AND move_cooldown_seconds IS NULL
             AND max_paid_votes IS NULL)
        OR (rules_fixed_at IS NOT NULL AND cost_unit IS NOT NULL AND move_cooldown_seconds IS NOT NULL
             AND max_paid_votes IS NOT NULL));

CREATE FUNCTION seasons_rules_are_permanent() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.rules_fixed_at IS NOT NULL AND (
        NEW.rules_fixed_at IS DISTINCT FROM OLD.rules_fixed_at
        OR NEW.cost_unit IS DISTINCT FROM OLD.cost_unit
        OR NEW.move_cooldown_seconds IS DISTINCT FROM OLD.move_cooldown_seconds
        OR NEW.max_paid_votes IS DISTINCT FROM OLD.max_paid_votes) THEN
        RAISE EXCEPTION 'Las reglas de una temporada ya abierta no se cambian'
            USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER seasons_rules_are_permanent
    BEFORE UPDATE ON seasons
    FOR EACH ROW EXECUTE FUNCTION seasons_rules_are_permanent();
