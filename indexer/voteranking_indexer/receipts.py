"""El comprobante de entrada: quién firmó, según la wallet que lo comprobó.

Decidido por el fundador el 21 de diciembre de 2026 ("Una sola firma" y
"Xaman por ahora"). En el navegador, Xaman solo acepta solicitudes nuestras
después de que la persona ya firmó con ellos. Pedir además nuestro propio
reto serían dos firmas. Por eso, en la alpha, la persona firma una vez con
Xaman y este servidor revisa el comprobante que Xaman emite: un JWT firmado
con la llave privada de Xaman, que se revisa con sus llaves públicas. Aquí no
se guarda ningún secreto de Xaman.

Qué se revisa, y qué ataque frena:
1. La firma del comprobante (solo RS256, con las llaves públicas de Xaman):
   uno inventado o cambiado.
2. El emisor (`iss`) y la aplicación para la que se emitió (`client_id`): uno
   emitido por otro, o para otro sitio que también usa Xaman.
3. El vencimiento, y que se emitiera después de pedir nuestro reto: uno viejo
   o robado del navegador.
4. El reto (`state`), cuando el comprobante lo trae: uno de otro intento.
5. La red: uno de la red principal.
6. La cuenta (`sub`): que sea una dirección de XRPL bien formada.
El reto sirve una sola vez y cada comprobante también (forum.py).

Cambiar de comprobador. `Forum` solo conoce la forma `SignInProof`. Para que
este servidor compruebe la firma de la wallet directamente (pendiente para
antes de la red principal), se escribe otra clase con `check` y se pasa a
`Forum(sign_in_proof=...)`; las rutas, la base y la web no cambian.
Ver docs/CUENTA.md.
"""

from __future__ import annotations

import hashlib
import json
import logging
import time
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from threading import Lock
from typing import Callable, Protocol

log = logging.getLogger(__name__)

XAMAN_ISSUER = "https://oauth2.xumm.app"
XAMAN_KEYS_URL = XAMAN_ISSUER + "/certs"
# Margen por relojes que no marcan igual.
CLOCK_SKEW = timedelta(seconds=30)
# Las llaves públicas se guardan en memoria una hora. Si llega un comprobante
# con una llave desconocida se vuelven a pedir, pero a lo sumo una vez por
# minuto: así nadie usa comprobantes falsos para que preguntemos sin parar.
KEYS_TTL_SECONDS = 3600
KEYS_RETRY_SECONDS = 60
# Cómo llama Xaman a cada red de prueba que aceptamos.
XAMAN_NETWORKS = {"xrpl-testnet": "TESTNET", "xrpl-devnet": "DEVNET"}


class ProofError(Exception):
    """El comprobante no vale. `code` lo traduce la web a cada idioma."""

    def __init__(self, code: str, message: str, status: int = 401) -> None:
        super().__init__(message)
        self.code = code
        self.status = status


@dataclass(frozen=True)
class Proven:
    address: str
    proof_hash: str


class SignInProof(Protocol):
    """Lo que `Forum` necesita de cualquier comprobador."""

    def check(self, proof: str, *, nonce: str, issued_after: datetime, now: datetime) -> Proven: ...


def fetch_keys(url: str = XAMAN_KEYS_URL) -> dict:
    """Las llaves públicas de Xaman (JWKS)."""
    from urllib.request import Request, urlopen

    request = Request(url, headers={"Accept": "application/json", "User-Agent": "voteRanking-indexer"})
    with urlopen(request, timeout=8) as response:
        return json.loads(response.read(200_000))


class XamanReceipts:
    """Revisa los comprobantes de Xaman para una aplicación y una red."""

    def __init__(self, api_key: str, chain: str, fetch: Callable[[], dict] = fetch_keys,
                 clock: Callable[[], float] = time.monotonic) -> None:
        if chain not in XAMAN_NETWORKS:
            raise ValueError(f"Xaman receipts aren't set up for {chain!r}")
        self.api_key = api_key.strip().lower()
        self.network = XAMAN_NETWORKS[chain]
        self._fetch = fetch
        self._clock = clock
        self._keys: list = []
        self._fetched_at: float | None = None
        self._tried_at: float | None = None
        self._lock = Lock()

    # ---- Llaves públicas ----

    def _load(self) -> None:
        import jwt

        self._tried_at = self._clock()
        found = []
        for raw in self._fetch().get("keys", []):
            if raw.get("kty") != "RSA" or raw.get("use", "sig") != "sig":
                continue
            try:
                found.append((raw.get("kid"), jwt.PyJWK(raw, algorithm="RS256").key))
            except jwt.PyJWTError:
                continue
        if found:
            self._keys = found
            self._fetched_at = self._clock()

    def _candidates(self, kid: str | None) -> list:
        """Las llaves con las que pudo firmarse, la que dice el comprobante o todas."""
        with self._lock:
            now = self._clock()
            fresh = self._fetched_at is not None and now - self._fetched_at < KEYS_TTL_SECONDS
            known = any(kid == k for k, _ in self._keys)
            rested = self._tried_at is None or now - self._tried_at >= KEYS_RETRY_SECONDS
            if (not fresh or (kid is not None and not known)) and rested:
                try:
                    self._load()
                except Exception as exc:  # Xaman no respondió
                    log.warning("No se pudieron leer las llaves públicas de Xaman: %s", type(exc).__name__)
            if not self._keys:
                raise ProofError("receipt_unavailable",
                                 "I couldn't check your signature with Xaman. Try again in a moment.", 503)
            if kid is None:
                return [key for _, key in self._keys]
            return [key for k, key in self._keys if k == kid]

    # ---- El comprobante ----

    def _claims(self, token: str, now: datetime) -> dict:
        import jwt

        try:
            header = jwt.get_unverified_header(token)
        except jwt.PyJWTError as exc:
            raise ProofError("bad_receipt", "Xaman's receipt couldn't be read") from exc
        if header.get("alg") != "RS256":
            raise ProofError("bad_receipt", "Xaman's receipt isn't signed the way we expect")
        for key in self._candidates(header.get("kid")):
            try:
                # Las fechas se revisan abajo, con el reloj que nos pasan.
                return jwt.decode(token, key, algorithms=["RS256"], options={
                    "verify_exp": False, "verify_iat": False, "verify_nbf": False, "verify_aud": False,
                    "verify_iss": False, "require": ["iss", "sub", "iat", "exp", "client_id"]})
            except jwt.MissingRequiredClaimError as exc:
                log.warning("Comprobante de Xaman sin el dato %s", exc.claim)
                raise ProofError("bad_receipt", "Xaman's receipt is missing something we need") from exc
            except jwt.PyJWTError:
                continue
        raise ProofError("bad_receipt", "Xaman's receipt isn't authentic")

    def check(self, proof: str, *, nonce: str, issued_after: datetime, now: datetime) -> Proven:
        from xrpl.core.addresscodec import is_valid_classic_address

        claims = self._claims(proof, now)
        if claims["iss"] != XAMAN_ISSUER:
            raise ProofError("bad_receipt", "That receipt wasn't issued by Xaman")
        if str(claims["client_id"]).lower() != self.api_key:
            raise ProofError("bad_receipt", "That receipt was issued for another site")
        try:
            issued = datetime.fromtimestamp(int(claims["iat"]), timezone.utc)
            expires = datetime.fromtimestamp(int(claims["exp"]), timezone.utc)
        except (TypeError, ValueError, OverflowError, OSError) as exc:
            raise ProofError("bad_receipt", "Xaman's receipt has unreadable dates") from exc
        if expires <= now or issued > now + CLOCK_SKEW:
            raise ProofError("old_receipt", "Xaman's receipt expired. Sign in again.")
        if issued < issued_after - CLOCK_SKEW:
            raise ProofError("old_receipt", "That signature is from an earlier visit. Sign in again.")
        state = claims.get("state")
        if state and state != nonce:
            raise ProofError("bad_receipt", "That receipt belongs to another sign-in")
        # Con READONLY, Xaman no comprobó que la cuenta sea de quien firma.
        if claims.get("accountaccess", "FULL") != "FULL":
            raise ProofError("bad_receipt", "Xaman didn't confirm that you control that account")
        if str(claims.get("network_type") or "").upper() != self.network:
            raise ProofError("wrong_network", "Your wallet is on another network. Switch to Testnet in Xaman and try again.")
        address = claims["sub"]
        if not isinstance(address, str) or not is_valid_classic_address(address):
            raise ProofError("bad_receipt", "Xaman's receipt doesn't name an XRPL account")
        return Proven(address, hashlib.sha256(proof.encode()).hexdigest())
