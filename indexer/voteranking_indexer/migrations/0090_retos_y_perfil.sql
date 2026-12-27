-- 0090: el perfil público de un fan y los retos entre fans (docs/RETOS_Y_PERFIL.md).
--
-- Decidido por Juan entre el 26 y el 27 de diciembre de 2026: los dos juntos, el perfil
-- con cuatro partes que nacen apagadas, y los retos con aviso y 30 días de vida.
-- APAGADO: sin VR_SOCIAL en el servidor nada de esto se lee ni se escribe.
--
-- Solo agrega tablas. El número salta a propósito: 0061 es de los Boosts según la cuenta,
-- 0070 de Clean Count y 0080 del panel de IA, que se construyen a la vez. Cada migración se
-- aplica por su nombre, sin importar en qué orden se unan. Para quitarlo:
--   DROP TABLE fan_challenge_answers, fan_challenges, fan_profiles;

-- Que haya fila es que el perfil está abierto. Cerrarlo la borra: si se vuelve a abrir,
-- nace otra dirección y las cuatro partes vuelven a estar apagadas.
CREATE TABLE fan_profiles (
    member_id bigint PRIMARY KEY REFERENCES forum_members ON DELETE CASCADE,
    -- La dirección de su página: al azar, sin el apodo ni la wallet.
    code      text NOT NULL UNIQUE CHECK (code ~ '^[2-9a-hjkmnp-z]{12}$'),
    opened_at timestamptz NOT NULL,
    -- Cada parte tiene su interruptor. Las tres últimas salen de los votos: ocultarlos las apaga.
    jury      boolean NOT NULL DEFAULT false,
    seasons   boolean NOT NULL DEFAULT false,
    shelf     boolean NOT NULL DEFAULT false,
    votes     boolean NOT NULL DEFAULT false
);

-- "Yo voté por esto, ¿y tú?": un tema y el candidato que el lector leyó en el voto propio de
-- quien reta. No hay texto que escribir ni destinatario: quien reta reparte el enlace.
CREATE TABLE fan_challenges (
    id           bigserial PRIMARY KEY,
    code         text NOT NULL UNIQUE CHECK (code ~ '^[2-9a-hjkmnp-z]{12}$'),
    member_id    bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    topic_id     bigint NOT NULL REFERENCES topics ON DELETE CASCADE,
    candidate_id bigint NOT NULL REFERENCES topic_candidates ON DELETE CASCADE,
    created_at   timestamptz NOT NULL,
    -- 30 días después. Al llegar se borra con sus respuestas (Forum.forget_expired).
    expires_at   timestamptz NOT NULL,
    -- Con los votos ocultos solo se crea si la persona dijo que sí después de leer qué se verá.
    -- Sin ese sí, el reto deja de leerse en cuanto los oculta (docs/VOTO_OCULTO.md).
    shown_anyway boolean NOT NULL DEFAULT false,
    UNIQUE (member_id, topic_id, candidate_id)
);
CREATE INDEX fan_challenges_expiry ON fan_challenges (expires_at);

-- Lo que contestó cada amigo, tocando "enviar mi respuesta". Solo lo lee quien retó.
CREATE TABLE fan_challenge_answers (
    challenge_id bigint NOT NULL REFERENCES fan_challenges ON DELETE CASCADE,
    member_id    bigint NOT NULL REFERENCES forum_members ON DELETE CASCADE,
    candidate_id bigint NOT NULL REFERENCES topic_candidates ON DELETE CASCADE,
    answered_at  timestamptz NOT NULL,
    shown_anyway boolean NOT NULL DEFAULT false,
    PRIMARY KEY (challenge_id, member_id)
);
CREATE INDEX fan_challenge_answers_member ON fan_challenge_answers (member_id);
