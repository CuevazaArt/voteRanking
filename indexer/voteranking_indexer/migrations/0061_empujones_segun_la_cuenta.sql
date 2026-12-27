-- 0061: no cuentan los votos pagados (Boosts) de una cuenta que dijo tener de 13 a 17 años.
--
-- Decidido por Juan el 26 de diciembre de 2026 ("No cuentan"). Desde el sitio esa cuenta no
-- puede pagar; esto es para los pagos que llegan directo por XRPL (docs/CUENTA.md, 6). Su
-- voto gratis cuenta igual. El de una cuenta que no ha contestado su edad espera a que la
-- conteste: la pregunta sale después de entrar, y sin esa espera la regla no serviría.

-- Si este pago puede contar como voto pagado: se decide una vez y no cambia, aunque la
-- cuenta corrija su edad o se borre, para que `rebuild` dé siempre lo mismo. Vacío: es el
-- voto gratis, nunca llegó a contar por otro motivo, o espera a que la cuenta conteste.
ALTER TABLE vote_admissions ADD COLUMN boost boolean;

-- Los que ya contaban se quedan como están.
UPDATE vote_admissions a SET boost = true FROM votes v
WHERE v.chain = a.chain AND v.tx_hash = a.tx_hash AND v.accepted AND v.kind = 'paid';

-- Los que esperan, para encontrarlos en cuanto la cuenta conteste.
CREATE INDEX votes_waiting_for_age ON votes (wallet_id) WHERE reason = 'boost_no_age';
