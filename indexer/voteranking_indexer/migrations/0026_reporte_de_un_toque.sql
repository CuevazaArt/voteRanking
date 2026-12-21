-- 0026: el reporte de un toque y la sal de la huella diaria.
--
-- Pedido por el fundador el 21 de diciembre de 2026 (puntos 29 y "Huella
-- diaria" de la revisión de la alpha): un botón sin respuesta, como indicador
-- rápido. docs/REPORTE_RAPIDO.md. BORRADOR hasta que lo revise un abogado: el
-- lector no acepta reportes mientras no exista VR_REPORTE_RAPIDO=1.
--
-- Solo agrega. Para quitarlo:
--   DROP TABLE quick_reports, daily_salts;

-- Un número al azar por día, que entra en la huella de cada visitante
-- (huella.py). Se borra a los dos días como mucho, y sin él la huella ya no se
-- puede volver a calcular, ni siquiera con la llave del servidor.
CREATE TABLE daily_salts (
    day  date PRIMARY KEY,
    salt bytea NOT NULL
);

CREATE TABLE quick_reports (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- 'image' espera a las fotos y el fan art: todavía no hay imágenes que reportar.
    target_kind  text NOT NULL CHECK (target_kind IN ('ranking', 'candidate', 'thread', 'post', 'image')),
    -- rankings, ranking_candidates, forum_threads o forum_posts, según el tipo.
    target_id    bigint NOT NULL,
    page         text NOT NULL DEFAULT '',
    lang         text NOT NULL DEFAULT '',
    -- Quién: la cuenta, si está abierta; si no, la huella de ese día. Nunca las
    -- dos, para no unir una huella con una wallet.
    member_id    bigint REFERENCES forum_members ON DELETE CASCADE,
    visitor_hash text,
    created_at   timestamptz NOT NULL,
    -- El equipo ya lo vio. No castiga ni oculta nada.
    reviewed_at  timestamptz,
    reviewed_by  bigint REFERENCES forum_members ON DELETE SET NULL,
    CHECK ((member_id IS NULL) <> (visitor_hash IS NULL))
);
-- Una persona cuenta una vez por cosa mientras nadie la revise.
CREATE UNIQUE INDEX quick_reports_member ON quick_reports (target_kind, target_id, member_id)
    WHERE member_id IS NOT NULL AND reviewed_at IS NULL;
CREATE UNIQUE INDEX quick_reports_visitor ON quick_reports (target_kind, target_id, visitor_hash)
    WHERE visitor_hash IS NOT NULL AND reviewed_at IS NULL;
CREATE INDEX quick_reports_created ON quick_reports (created_at);
CREATE INDEX quick_reports_by_member ON quick_reports (member_id, created_at) WHERE member_id IS NOT NULL;
