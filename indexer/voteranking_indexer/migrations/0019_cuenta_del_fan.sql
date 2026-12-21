-- 0019: la cuenta del fan: una sola firma, apodo y rango de edad.
--
-- Decidido por el fundador el 21 de diciembre de 2026:
--   1. "Una sola firma": la misma firma que conecta la wallet abre la sesión.
--   2. "Xaman por ahora": la comprueba Xaman y este servidor revisa el
--      comprobante que Xaman emite (receipts.py). Que lo compruebe este
--      servidor directamente queda para antes de la red principal.
--   3. "Apodo y avatar" en lugar de la dirección. El avatar se dibuja en la
--      web a partir de la dirección: aquí no se guarda ninguna imagen.
--   4. "13 y 18": 13 años para tener cuenta y 18 para pagar (sujeto a la
--      revisión del abogado). Se guarda el rango, nunca la edad ni la fecha.
-- Ver docs/CUENTA.md.

-- ---- Retos: ahora también para entrar con un comprobante ----

-- Con un comprobante no se sabe la wallet hasta que la persona firma.
ALTER TABLE auth_challenges
    ALTER COLUMN address DROP NOT NULL,
    ADD COLUMN method     text NOT NULL DEFAULT 'wallet' CHECK (method IN ('wallet', 'receipt')),
    -- Huella SHA-256 del comprobante usado: ninguno abre dos sesiones.
    ADD COLUMN proof_hash text UNIQUE,
    ADD CONSTRAINT auth_challenges_wallet_known CHECK (method <> 'wallet' OR address IS NOT NULL);

-- "receipt": entró con el comprobante de Xaman.
ALTER TABLE forum_sessions DROP CONSTRAINT forum_sessions_method_check;
ALTER TABLE forum_sessions ADD CONSTRAINT forum_sessions_method_check
    CHECK (method IN ('wallet', 'practice', 'receipt'));

-- ---- Apodo y rango de edad ----

ALTER TABLE forum_members
    ADD COLUMN nickname        text CHECK (length(nickname) BETWEEN 3 AND 24),
    -- El apodo sin acentos, espacios ni letras parecidas (account.py): dos
    -- apodos que se leen igual tienen la misma llave, y la llave es única.
    ADD COLUMN nickname_key    text,
    -- true: lo escribió la persona. false: salió al azar.
    ADD COLUMN nickname_custom boolean NOT NULL DEFAULT false,
    ADD COLUMN nickname_set_at timestamptz,
    -- teen: de 13 a 17. adult: 18 o más. NULL: todavía no contesta.
    -- A quien dice tener menos de 13 no se le guarda nada.
    ADD COLUMN age_range       text CHECK (age_range IN ('teen', 'adult')),
    ADD COLUMN age_set_at      timestamptz,
    ADD CONSTRAINT forum_members_nickname_whole CHECK ((nickname IS NULL) = (nickname_key IS NULL)),
    ADD CONSTRAINT forum_members_age_whole CHECK ((age_range IS NULL) = (age_set_at IS NULL));

CREATE UNIQUE INDEX forum_members_nickname ON forum_members (chain, nickname_key) WHERE nickname_key IS NOT NULL;
