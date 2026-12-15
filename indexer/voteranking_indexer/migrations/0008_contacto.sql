-- 0008: el formulario de contacto.
--
-- Pedido por el fundador el 15 de diciembre de 2026: un formulario en la web
-- en vez de un correo público, "suficientemente cauteloso" contra el spam y
-- las bromas, que entregue un folio en pantalla. La respuesta automática por
-- correo llegará cuando el proyecto tenga dominio; aquí no se envía correo.
--
-- Privacidad desde el diseño: se guarda lo que la persona escribe y nada
-- más. De quien envía no se guarda la dirección IP: solo una huella que
-- cambia cada día y sirve para contar envíos (docs/CONTACTO.md).

CREATE TABLE contact_messages (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- El número que la persona ve en pantalla al enviar: VR-XXXX-XXXX.
    folio        text NOT NULL UNIQUE,
    reason       text NOT NULL CHECK (reason IN ('privacy', 'takedown', 'press', 'support', 'other')),
    name         text NOT NULL,
    email        text NOT NULL,
    -- Solo en un retiro de contenido: qué contenido (enlace, o ranking y candidato).
    content_ref  text NOT NULL DEFAULT '',
    body         text NOT NULL,
    -- Idioma de la página desde la que se envió, para saber en qué responder.
    lang         text NOT NULL DEFAULT '',
    -- Huella diaria de quien envía (no es su IP) y huella del texto: para los
    -- límites por día y para no guardar dos veces el mismo mensaje.
    visitor_hash text NOT NULL,
    body_hash    text NOT NULL,
    status       text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'attended', 'discarded')),
    status_at    timestamptz,
    status_by    bigint REFERENCES forum_members,
    created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX contact_messages_created ON contact_messages (created_at);
CREATE INDEX contact_messages_status ON contact_messages (status, id);

-- Boletos ya usados: cada envío gasta uno, y no se puede repetir.
CREATE TABLE contact_tickets (
    id      text PRIMARY KEY,
    used_at timestamptz NOT NULL DEFAULT now()
);
