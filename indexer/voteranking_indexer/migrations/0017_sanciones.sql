-- 0017: la pena para quien finge ser muchos (granjas de wallets).
--
-- Decidido por el fundador el 19 de diciembre de 2026 (revisión de ataques,
-- "Sí, apruebo ambos"; punto de partida ajustable en la alfa): en los
-- términos se prohíbe fingir ser muchos y "solo habra una advertencia luego
-- castigo sin remedio". docs/SANCIONES.md lo explica.
--
--   - wallet_funders: quién fondeó (activó) cada wallet que votó, leído de la
--     cadena. Es público en XRPL. Sirve para ver grupos de wallets con el
--     mismo origen; es una señal para el equipo, no un castigo automático
--     (un exchange fondea a miles de fans reales).
--   - wallet_sanctions: una fila por wallet advertida o expulsada. La
--     expulsión es retroactiva: sus votos gratis y pagados dejan de contar.
--   - funder_blacklist: cuentas que fondearon una granja expulsada. Los votos
--     de toda wallet fondeada por ellas dejan de contar.
--
-- No se guarda IP ni huella del navegador: la decisión vigente es medir sin
-- IP (17 de diciembre de 2026) y cambiarla necesita al fundador y a un abogado.

CREATE TABLE wallet_funders (
    chain      text NOT NULL,
    address    text NOT NULL,
    funder     text,                  -- vacío: la cadena no lo dijo (historia recortada)
    checked_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (chain, address)
);
CREATE INDEX wallet_funders_by_funder ON wallet_funders (chain, funder);

CREATE TABLE wallet_sanctions (
    chain        text NOT NULL,
    address      text NOT NULL,
    warned_at    timestamptz,
    warn_reason  text,
    banned_at    timestamptz,
    ban_reason   text,
    -- Qué grupo de wallets se juzgó junto (por ejemplo, la cuenta que las fondeó).
    case_label   text NOT NULL DEFAULT '',
    updated_by   bigint REFERENCES forum_members,
    PRIMARY KEY (chain, address),
    CHECK (warned_at IS NOT NULL OR banned_at IS NOT NULL)
);

CREATE TABLE funder_blacklist (
    chain      text NOT NULL,
    funder     text NOT NULL,
    reason     text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by bigint REFERENCES forum_members,
    PRIMARY KEY (chain, funder)
);
