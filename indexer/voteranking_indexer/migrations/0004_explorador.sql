-- 0004: lo que necesita el explorador (portada, buscador, tendencias).
--
-- Plegar texto para buscar sin importar mayúsculas, acentos ni guiones:
-- "Merlín", "merlin" y "MERLIN" se encuentran igual, y el slug
-- "mas-poderoso" se busca como "mas poderoso". No usa extensiones, así que
-- funciona igual en Neon que en el PostgreSQL de las pruebas. Cuando el
-- catálogo crezca, se suma un índice de trigramas (pg_trgm) sobre esta función.
CREATE FUNCTION vr_fold(value text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
    SELECT translate(lower(COALESCE(value, '')),
                     'áàäâãéèëêíìïîóòöôõúùüûñç-_',
                     'aaaaaeeeeiiiiooooouuuunc  ')
$$;

-- La historia de posiciones se consulta "en qué lugar iba cada miembro hace
-- una semana" para las tendencias.
CREATE INDEX position_history_candidate_at ON position_history (season_id, candidate_id, at DESC, id DESC);
