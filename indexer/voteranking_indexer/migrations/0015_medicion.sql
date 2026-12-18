-- 0015: medición propia, solo con permiso.
--
-- Decidido por Juan el 17 de diciembre de 2026 para la alpha cerrada ("Sí,
-- sigue así" a la recomendación de docs/ALPHA_CERRADA.md): medición propia en
-- Neon, solo de quien dice que sí, sin dirección IP y borrada a los 90 días.
-- Nada de servicios de terceros (docs/MEDICION.md).
--
-- Qué se guarda: qué pasó (un nombre de una lista cerrada), en qué página
-- (la ruta, sin lo que va después de "?" y sin wallets ni huellas de
-- transacciones), en qué idioma, si la persona llegó por la invitación de la
-- alpha, y una huella del identificador al azar que su navegador eligió al
-- decir que sí. El identificador mismo no se guarda: solo su huella firmada
-- por el lector. Quien retira el permiso puede borrar lo suyo.

CREATE TABLE measure_events (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name         text NOT NULL CHECK (name IN (
                     'page_view', 'alpha_welcome', 'wallet_connected',
                     'vote_open', 'vote_signed', 'vote_failed', 'vote_free', 'vote_paid',
                     'share', 'comment_post', 'forum_post', 'contact_sent')),
    path         text NOT NULL DEFAULT '',
    -- Un dato corto que acompaña al evento (por ejemplo, la red al compartir).
    detail       text NOT NULL DEFAULT '',
    lang         text NOT NULL DEFAULT '',
    -- 'alpha' si la persona llegó por el enlace de invitación; vacío si no.
    cohort       text NOT NULL DEFAULT '' CHECK (cohort IN ('', 'alpha')),
    visitor_hash text NOT NULL,
    created_at   timestamptz NOT NULL DEFAULT now()
);

-- Para borrar lo viejo (90 días) y para los resúmenes por día.
CREATE INDEX measure_events_created ON measure_events (created_at);
-- Para borrar lo de un visitante que retira su permiso.
CREATE INDEX measure_events_visitor ON measure_events (visitor_hash);
