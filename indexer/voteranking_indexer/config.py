"""Configuración leída de variables de entorno."""

from __future__ import annotations

import hashlib
import logging
import os
import re
from dataclasses import dataclass, field
from urllib.parse import urlparse

from .ai_panel import KNOWN, MODELS
from .nebius import MODELS as NEBIUS_MODELS
from .auth import SITE_DOMAINS
from .paradigma import MAX_PAID_VOTES, MOVE_COOLDOWN_SECONDS, PRICE_GRACE, PRICE_SCALE

log = logging.getLogger(__name__)

# Prototipo experimental: solo se permiten nodos de la Testnet o Devnet de XRPL.
# No hay camino a la red principal (mainnet) habilitado.
ALLOWED_HOSTS = {
    "s.altnet.rippletest.net",
    "testnet.xrpl-labs.com",
    "s.devnet.rippletest.net",
}
# Qué nodos son de qué red. Un voto se guarda con el nombre de su cadena: si el
# nodo fuera de otra red, quedaría guardado bajo la cadena equivocada.
CHAIN_HOSTS = {
    "xrpl-testnet": {"s.altnet.rippletest.net", "testnet.xrpl-labs.com"},
    "xrpl-devnet": {"s.devnet.rippletest.net"},
}


# Una dirección de correo y nada más: sin nombre, sin lista y sin espacios.
ONE_ADDRESS = re.compile(r"[^@\s,;<>\"]{1,64}@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+")
# Direcciones de prueba o ajenas: por ellas el filtro de imágenes no trabaja.
NOT_OWN_DOMAINS = (".r2.dev", ".r2.cloudflarestorage.com", ".vercel.app", ".onrender.com", ".workers.dev", ".pages.dev")


def check_chains_and_node(chains: tuple[str, ...], url: str) -> None:
    """Hoy hay un solo nodo (VR_XRPL_URL): sirve a una sola cadena, y de su red.

    Con dos cadenas sobre el mismo nodo, cada pago se leería dos veces y se
    contaría en las dos.
    """
    if len(chains) > 1:
        raise SystemExit(
            f"VR_CHAINS tiene {len(chains)} cadenas, pero VR_XRPL_URL es un solo nodo. "
            "Por ahora el lector lee una cadena a la vez."
        )
    host = urlparse(url).hostname or ""
    for chain in chains:
        hosts = CHAIN_HOSTS.get(chain)
        if hosts is not None and host not in hosts:
            raise SystemExit(f"El nodo {host!r} no es de la red {chain!r}. Revisa VR_XRPL_URL y VR_CHAINS.")


def ensure_test_network(url: str) -> str:
    host = urlparse(url).hostname or ""
    if host not in ALLOWED_HOSTS:
        raise SystemExit(
            f"Nodo no permitido: {host!r}. Este prototipo solo funciona en la "
            f"Testnet o Devnet de XRPL ({', '.join(sorted(ALLOWED_HOSTS))})."
        )
    return url


@dataclass(frozen=True)
class Settings:
    project_account: str
    xrpl_url: str
    cost_unit_drops: int
    poll_seconds: float
    chains: tuple[str, ...] = ("xrpl-testnet",)
    # Conexión a PostgreSQL (Neon). Todo lo que el lector guarda vive ahí.
    database_url: str = field(default="", repr=False)  # lleva contraseña: no se imprime
    # Espera entre un cambio del voto gratis y el siguiente. Provisional:
    # 7 días, del paradigma inicial (paradigma.py), que se ajusta con la experiencia.
    move_cooldown_seconds: int = MOVE_COOLDOWN_SECONDS
    # Tope de votos pagados por wallet, ranking y temporada (propuesta "media").
    max_paid_votes: int = MAX_PAID_VOTES
    # Freno de precio por candidato (cost.py): escala k y votos de margen.
    # 0 en VR_PRICE_SCALE apaga el freno para las temporadas que se abran.
    price_scale: int | None = PRICE_SCALE
    price_grace: int = PRICE_GRACE
    # Cada cuánto se guarda el avance de lectura cuando no llegan votos. Es
    # largo a propósito: la base de Neon se duerme si nadie la toca, y así no
    # gasta horas del plan gratis.
    cursor_save_seconds: float = 3600
    # Cargar el catálogo de ejemplo al arrancar (mientras no exista el foro).
    seed_example: bool = False
    # Wallets del admin del foro (la del fundador), separadas por comas.
    admin_wallets: tuple[str, ...] = ()
    # Entrar al foro sin firmar, solo para desarrollo. Apagado por omisión.
    forum_practice: bool = False
    # Llave para firmar los boletos del formulario de contacto. Es opcional:
    # si falta, se deriva de la conexión a la base (que ya es secreta).
    contact_secret: str = field(default="", repr=False)
    # El aviso por correo de cada mensaje de contacto (contact_notice.py, docs/CONTACTO.md).
    # APAGADO sin VR_AVISO_CONTACTO=1 o si falta uno de los otros cuatro datos. Las
    # direcciones y la cuenta no salen en los registros; la clave va primero a Bitwarden.
    contact_notice_on: bool = False
    contact_notice_to: str = field(default="", repr=False)
    contact_notice_from: str = field(default="", repr=False)
    contact_notice_account: str = field(default="", repr=False)
    contact_notice_key: str = field(default="", repr=False)
    # Llave compartida con el puente de la web (VR_BRIDGE_KEY en Render y en
    # Vercel). Con ella puesta, el lector solo acepta escrituras del foro y
    # del contacto que llegan por el puente. Sin ella, acepta como antes.
    bridge_key: str = field(default="", repr=False)
    # Los sitios que pueden nombrarse en lo que firma la wallet para entrar
    # (auth.py). El primero es el principal.
    site_domains: tuple[str, ...] = SITE_DOMAINS
    # La API Key pública de la app de Xaman, la misma que usa la web
    # (NEXT_PUBLIC_XAMAN_API_KEY). Con ella se entra con una sola firma y el
    # comprobante de Xaman (receipts.py). Sin ella, la web pide dos, como antes.
    xaman_api_key: str = ""
    # El "API Secret" de esa app. Con él, este servidor pide las firmas y la
    # persona no ve la página de Xaman al conectar (xaman.py). Va primero a
    # Bitwarden (vr-produccion) y de ahí a Render. Sin él, todo sigue como antes.
    xaman_api_secret: str = field(default="", repr=False)
    # Que quien no ha entrado pueda votar y entrar con una sola firma (xaman.py).
    # Con VR_VOTAR_AL_ENTRAR=0 la web vuelve sola a las dos firmas.
    vote_sign_in: bool = True
    # El arte de cada voto, en una segunda nota del mismo pago (arte.py,
    # docs/ARTE_DEL_VOTO.md). Vacío: apagado. "1": para todos. Una lista de
    # wallets separadas por comas: solo para ellas, para probarlo antes.
    vote_art: str = ""
    # El QR dentro del voto (qr_del_voto.py, docs/QR_DEL_VOTO.md): los votos de estas wallets
    # llevan el arte con un QR hacia la web, en bits, en una nota aparte. Vacío: apagado.
    # Una lista de wallets separadas por comas: solo ellas. "1": todos.
    vote_qr: str = ""
    # Que en Xaman solo pueda firmar la wallet conectada aquí (xaman.py, docs/FIRMA_EN_XAMAN.md,
    # sección 7). Vacío: apagado. Una lista de wallets: solo para ellas. "1": todas.
    only_connected: str = ""
    # Votar con una wallet que no es Xaman (signed_votes.py, docs/OTHER_WALLETS.md). Vacías las dos:
    # apagado, y la web no nombra ninguna. `open_wallets`: los nombres de las que ya puede usar
    # cualquiera, separados por comas; con `:paused` detrás, en mantenimiento. `other_wallets`: las
    # cuentas que prueban las demás.
    open_wallets: str = ""
    other_wallets: str = ""
    # El sorteo de piezas únicas (draws.py, docs/SORTEO.md). APAGADO hasta que el
    # fundador lo encienda con VR_SORTEO=1: sin eso no se anuncia ningún sorteo, no
    # se lee ninguna entrada y la web no lo enseña.
    draws: bool = False
    # Solo vale la entrada que nació de una solicitud del sitio (elegido por el fundador el
    # 27 de diciembre de 2026). Con VR_SORTEO_SOLO_DEL_SITIO=0 valdría también un pago
    # mandado directo a la red; cambiarlo es decisión suya.
    draws_site_only: bool = True
    # La wallet de actas: firma el acta de cada cierre de temporada (actas.py). Es
    # una wallet aparte, solo para eso y con poco saldo; no es la cuenta que recibe
    # los votos. Su semilla es SECRETA: va primero a Bitwarden (vr-produccion) y de
    # ahí a Render. Sin ella las actas se guardan sin firmar y nada se escribe en la red.
    records_seed: str = field(default="", repr=False)
    # La dirección de esa wallet, para comprobar que la semilla es la suya. Pública.
    records_account: str = ""
    # Mostrar /docs y /openapi.json. Apagado por omisión en producción.
    api_docs: bool = False
    # Freno de lecturas y caché corto (limits.py, cache.py; hallazgo A3).
    # 0 apaga cada uno. PROVISIONALES.
    reads_per_minute: int = 300
    searches_per_minute: int = 40
    cache_seconds: float = 60
    # Lo público en la memoria del lector, para que la base duerma (public_memory.py). Es lo más que
    # puede atrasarse lo que depende del reloj; un voto lo descarta al instante. Con 0 se apaga.
    memory_seconds: float = 3600
    # Traducción a pedido (docs/TRADUCCION.md). Sin clave, el botón Traducir
    # del foro dice que no está disponible y no se gasta nada. La clave de la
    # API de Anthropic va primero a Bitwarden (vr-produccion) y de ahí a Render.
    translate_key: str = field(default="", repr=False)
    translate_model: str = "claude-haiku-5-5"
    # Topes: traducciones pagadas por visitante al día, y caracteres al mes
    # entre todos (2 millones son unos pocos dólares con Claude Haiku 5.5).
    translate_per_day: int = 40
    translate_month_chars: int = 2_000_000
    # El perfil público y los retos entre fans (profiles.py, challenges.py,
    # docs/RETOS_Y_PERFIL.md). Vacío: apagado, y la web no enseña nada. "1": para todos.
    # Una lista de wallets separadas por comas: solo ellas abren perfil y retan, para probarlo.
    social: str = ""
    # Los votos de práctica por wallet (practice.py, docs/PRACTICA.md). Vacío: apagado, y la web
    # no enseña nada. "1": para todos. Una lista de wallets separadas por comas: solo ellas.
    practice: str = ""
    # El asistente de propuestas con IA (docs/ASISTENTE.md). APAGADO hasta que el
    # fundador lo encienda: hace falta VR_ASISTENTE=1 y una clave. Todo lo demás
    # es PROVISIONAL. Sin clave propia usa la de la traducción.
    assistant: bool = False
    assistant_key: str = field(default="", repr=False)
    assistant_model: str = "claude-haiku-5-5"
    assistant_per_day: int = 10
    assistant_per_month: int = 3000
    # El panel de IA de cada tema (ai_panel.py, docs/PANEL_DE_IA.md). APAGADO hasta que el
    # fundador lo encienda: hacen falta VR_PANEL=1, su tope de gasto (VR_PANEL_MES_USD, sin
    # valor por omisión a propósito) y una clave. Sin clave propia usa la de la traducción.
    panel: bool = False
    panel_key: str = field(default="", repr=False)
    # Quién sirve los modelos del panel: "anthropic" (los tres de Claude) o "nebius" (tres
    # modelos abiertos, por Nebius Token Factory; nebius.py). Con Nebius la clave es
    # VR_NEBIUS_CLAVE y ninguna otra: la de la traducción es de otro proveedor y no se le manda.
    panel_provider: str = "anthropic"
    nebius_key: str = field(default="", repr=False)
    # Vacío: los tres del proveedor elegido (se ponen en __post_init__).
    panel_models: tuple[str, ...] = ()
    panel_month_usd: float = 0
    panel_month_asks: int = 200
    # El reporte de un toque (quick_reports.py). Apagado hasta que un abogado lo
    # revise: VR_REPORTE_RAPIDO=1 lo enciende, y la web enseña el botón sola.
    quick_reports: bool = False
    # Cuentas que fondean a muchos fans reales (el grifo de Testnet, exchanges):
    # no forman grupo de granja ni pueden ir a la lista negra (sanciones.py).
    common_funders: tuple[str, ...] = ()
    # Desde cuántas wallets con el mismo origen se arma un grupo. Vive solo en el
    # servidor, para que nadie lea aquí la regla y se quede por debajo (sanciones.py).
    min_group: int | None = None
    # Clean Count (clean_cases.py, clean_signals.py, docs/CLEAN_COUNT.md). APAGADO
    # hasta que el fundador lo encienda con VR_CLEAN_COUNT=1.
    clean_count: bool = False
    # La liga de agentes (league.py, docs/LIGA_DE_AGENTES.md). APAGADA hasta que el
    # fundador la encienda con VR_LIGA=1. `league_seats`: cuántos agentes caben por edición.
    league: bool = False
    league_seats: int = 50
    # Las imágenes de los fans (images.py, docs/IMAGENES.md). APAGADAS mientras
    # falte cualquiera de estos datos. Encenderlas es decisión del fundador.
    images: tuple[str, ...] = ()  # "avatar", "fan_art"
    # Que él confirme que el filtro contra material de abuso infantil ya está
    # encendido en su dominio: el servidor no lo puede comprobar.
    images_filter_on: bool = False
    images_url: str = ""  # el dominio propio que sirve el cubo público
    images_trusted_after: int | None = None  # None: todas esperan revisión
    r2_account: str = ""
    r2_jurisdiction: str = ""  # "eu" si los cubos se crearon con esa jurisdicción
    r2_bucket_review: str = ""
    r2_bucket_public: str = ""
    r2_key_id: str = field(default="", repr=False)
    r2_secret: str = field(default="", repr=False)

    def __post_init__(self) -> None:
        if not self.panel_models:
            # La clase no deja cambiar sus campos: así se pone el valor que depende de otro.
            object.__setattr__(self, "panel_models", NEBIUS_MODELS if self.panel_provider == "nebius" else MODELS)

    @classmethod
    def from_env(cls) -> "Settings":
        return cls(
            project_account=os.environ.get("VR_PROJECT_ACCOUNT", ""),
            xrpl_url=ensure_test_network(
                os.environ.get("VR_XRPL_URL", "https://s.altnet.rippletest.net:51234")
            ),
            cost_unit_drops=int(os.environ.get("VR_COST_UNIT_DROPS", "1000")),
            poll_seconds=float(os.environ.get("VR_POLL_SECONDS", "5")),
            chains=parse_chains(os.environ.get("VR_CHAINS", "xrpl-testnet")),
            database_url=os.environ.get("DATABASE_URL", ""),
            move_cooldown_seconds=int(os.environ.get("VR_MOVE_COOLDOWN_SECONDS", str(MOVE_COOLDOWN_SECONDS))),
            max_paid_votes=int(os.environ.get("VR_MAX_PAID_VOTES", str(MAX_PAID_VOTES))),
            price_scale=int(os.environ.get("VR_PRICE_SCALE", str(PRICE_SCALE))) or None,
            price_grace=int(os.environ.get("VR_PRICE_GRACE", str(PRICE_GRACE))),
            cursor_save_seconds=float(os.environ.get("VR_CURSOR_SAVE_SECONDS", "3600")),
            seed_example=os.environ.get("VR_SEED_EXAMPLE", "").lower() in {"1", "true", "si", "sí"},
            admin_wallets=tuple(w.strip() for w in os.environ.get("VR_ADMIN_WALLETS", "").split(",") if w.strip()),
            forum_practice=os.environ.get("VR_FORUM_PRACTICE", "").lower() in {"1", "true", "si", "sí"},
            contact_secret=os.environ.get("VR_CONTACT_SECRET", ""),
            contact_notice_on=os.environ.get("VR_AVISO_CONTACTO", "").strip().lower() in {"1", "true", "si", "sí"},
            contact_notice_to=os.environ.get("VR_AVISO_PARA", "").strip(),
            contact_notice_from=os.environ.get("VR_AVISO_DE", "").strip(),
            contact_notice_account=os.environ.get("VR_AVISO_CUENTA", "").strip().lower(),
            contact_notice_key=os.environ.get("VR_AVISO_CLAVE", "").strip(),
            bridge_key=os.environ.get("VR_BRIDGE_KEY", "").strip(),
            site_domains=parse_sites(os.environ.get("VR_SITE_DOMAIN", "")) or SITE_DOMAINS,
            xaman_api_key=os.environ.get("VR_XAMAN_API_KEY", "").strip(),
            xaman_api_secret=os.environ.get("VR_XAMAN_API_SECRET", "").strip(),
            vote_sign_in=os.environ.get("VR_VOTAR_AL_ENTRAR", "").strip().lower() not in {"0", "false", "no"},
            vote_art=os.environ.get("VR_ARTE_DEL_VOTO", "").strip(),
            vote_qr=os.environ.get("VR_QR_DEL_VOTO", "").strip(),
            only_connected=os.environ.get("VR_SOLO_LA_CONECTADA", "").strip(),
            open_wallets=os.environ.get("VR_WALLETS_ABIERTAS", "").strip(),
            other_wallets=os.environ.get("VR_OTRAS_WALLETS", "").strip(),
            draws=os.environ.get("VR_SORTEO", "").strip().lower() in {"1", "true", "si", "sí"},
            draws_site_only=os.environ.get("VR_SORTEO_SOLO_DEL_SITIO", "").strip().lower() not in {"0", "false", "no"},
            records_seed=os.environ.get("VR_ACTAS_SEMILLA", "").strip(),
            records_account=os.environ.get("VR_ACTAS_CUENTA", "").strip(),
            social=os.environ.get("VR_SOCIAL", "").strip(),
            practice=os.environ.get("VR_PRACTICA", "").strip(),
            api_docs=os.environ.get("VR_API_DOCS", "").lower() in {"1", "true", "si", "sí"},
            reads_per_minute=int(os.environ.get("VR_LECTURAS_POR_MINUTO", "300")),
            searches_per_minute=int(os.environ.get("VR_BUSQUEDAS_POR_MINUTO", "40")),
            cache_seconds=float(os.environ.get("VR_CACHE_SEGUNDOS", "60")),
            memory_seconds=float(os.environ.get("VR_MEMORIA_SEGUNDOS", "3600")),
            translate_key=os.environ.get("VR_TRADUCIR_CLAVE", "").strip(),
            translate_model=os.environ.get("VR_TRADUCIR_MODELO", "claude-haiku-5-5").strip() or "claude-haiku-5-5",
            translate_per_day=int(os.environ.get("VR_TRADUCIR_POR_DIA", "40")),
            translate_month_chars=int(os.environ.get("VR_TRADUCIR_MES_CARACTERES", "2000000")),
            assistant=os.environ.get("VR_ASISTENTE", "").strip().lower() in {"1", "true", "si", "sí"},
            assistant_key=os.environ.get("VR_ASISTENTE_CLAVE", "").strip(),
            assistant_model=os.environ.get("VR_ASISTENTE_MODELO", "").strip() or "claude-haiku-5-5",
            assistant_per_day=int(os.environ.get("VR_ASISTENTE_POR_DIA", "").strip() or "10"),
            assistant_per_month=int(os.environ.get("VR_ASISTENTE_MES", "").strip() or "3000"),
            panel=os.environ.get("VR_PANEL", "").strip().lower() in {"1", "true", "si", "sí"},
            panel_key=os.environ.get("VR_PANEL_CLAVE", "").strip(),
            panel_provider=os.environ.get("VR_PANEL_PROVEEDOR", "").strip().lower() or "anthropic",
            nebius_key=os.environ.get("VR_NEBIUS_CLAVE", "").strip(),
            panel_models=tuple(dict.fromkeys(m.strip() for m in os.environ.get("VR_PANEL_MODELOS", "").split(",") if m.strip())),
            panel_month_usd=parse_usd(os.environ.get("VR_PANEL_MES_USD", "")),
            panel_month_asks=int(os.environ.get("VR_PANEL_MES_PREGUNTAS", "").strip() or "200"),
            quick_reports=os.environ.get("VR_REPORTE_RAPIDO", "").lower() in {"1", "true", "si", "sí"},
            common_funders=tuple(w.strip() for w in os.environ.get("VR_FONDEADORES_COMUNES", "").split(",")
                                 if w.strip()),
            min_group=parse_group(os.environ.get("VR_GRUPO_MINIMO", "")),
            clean_count=os.environ.get("VR_CLEAN_COUNT", "").strip().lower() in {"1", "true", "si", "sí"},
            league=os.environ.get("VR_LIGA", "").strip().lower() in {"1", "true", "si", "sí"},
            league_seats=int(os.environ.get("VR_LIGA_LUGARES", "").strip() or "50"),
            images=tuple(k.strip() for k in os.environ.get("VR_IMAGENES", "").split(",") if k.strip()),
            images_filter_on=os.environ.get("VR_IMAGENES_FILTRO", "").strip().lower() == "encendido",
            images_url=os.environ.get("VR_IMAGENES_URL", "").strip().rstrip("/"),
            images_trusted_after=parse_trusted(os.environ.get("VR_IMAGENES_SIN_ESPERA_DESDE", "")),
            r2_account=os.environ.get("VR_R2_CUENTA", "").strip(),
            r2_jurisdiction=os.environ.get("VR_R2_JURISDICCION", "").strip().lower(),
            r2_bucket_review=os.environ.get("VR_R2_CUBO_REVISION", "").strip(),
            r2_bucket_public=os.environ.get("VR_R2_CUBO_PUBLICO", "").strip(),
            r2_key_id=os.environ.get("VR_R2_CLAVE_ID", "").strip(),
            r2_secret=os.environ.get("VR_R2_CLAVE_SECRETA", "").strip(),
        )

    def images_missing(self) -> list[str]:
        """Qué falta para encender las imágenes. Vacía: todo listo."""
        needed = {"VR_IMAGENES": self.images, "VR_IMAGENES_FILTRO": self.images_filter_on,
                  "VR_IMAGENES_URL": self.images_url, "VR_R2_CUENTA": self.r2_account,
                  "VR_R2_CUBO_REVISION": self.r2_bucket_review, "VR_R2_CUBO_PUBLICO": self.r2_bucket_public,
                  "VR_R2_CLAVE_ID": self.r2_key_id, "VR_R2_CLAVE_SECRETA": self.r2_secret}
        missing = [name for name, value in needed.items() if not value]
        if self.images_url:
            url = urlparse(self.images_url)
            # El filtro de Cloudflare solo revisa lo que pasa por un dominio propio.
            if url.scheme != "https" or not url.hostname or url.path or url.hostname.endswith(NOT_OWN_DOMAINS):
                missing.append("VR_IMAGENES_URL (un dominio propio con https, sin nada después)")
        if self.r2_bucket_review and self.r2_bucket_review == self.r2_bucket_public:
            missing.append("VR_R2_CUBO_REVISION (un cubo distinto del público)")
        return missing

    def image_storage(self):
        """El almacén de las imágenes, o None si faltan las claves o los cubos.
        Existe aunque las subidas estén apagadas: borrar tiene que servir siempre."""
        if not (self.r2_account and self.r2_bucket_review and self.r2_bucket_public and self.r2_key_id and self.r2_secret):
            return None
        from .storage import R2Storage

        zone = f".{self.r2_jurisdiction}" if self.r2_jurisdiction else ""
        return R2Storage(f"https://{self.r2_account}{zone}.r2.cloudflarestorage.com", self.r2_key_id, self.r2_secret,
                         {"review": self.r2_bucket_review, "public": self.r2_bucket_public})

    def translator(self):
        """Quien traduce a pedido, o None si no hay clave (no se gasta nada)."""
        if not self.translate_key:
            return None
        from .traduccion import ClaudeTranslator

        return ClaudeTranslator(self.translate_key, self.translate_model)

    def translate_limits(self):
        from .traduccion import Limits

        return Limits(per_visitor_day=self.translate_per_day, month_chars=self.translate_month_chars)

    def proposal_reviewer(self):
        """Quien revisa las propuestas, o None: apagado o sin clave (no se gasta nada)."""
        key = self.assistant_key or self.translate_key
        if not (self.assistant and key):
            return None
        from .proposal_rules import ClaudeReviewer

        return ClaudeReviewer(key, self.assistant_model)

    def assistant_limits(self):
        from .proposal_assistant import AssistantLimits

        return AssistantLimits(per_member_day=self.assistant_per_day, per_month=self.assistant_per_month)

    def panel_missing(self) -> list[str]:
        """Qué falta para encender el panel de IA. Vacía: todo listo."""
        missing = []
        if self.panel_provider not in ("anthropic", "nebius"):
            return ["VR_PANEL_PROVEEDOR vale anthropic o nebius"]
        if self.panel_provider == "nebius":
            # Nunca la clave de la traducción ni VR_PANEL_CLAVE: son de otro proveedor.
            if not self.nebius_key:
                missing.append("VR_NEBIUS_CLAVE")
        elif not (self.panel_key or self.translate_key):
            missing.append("VR_PANEL_CLAVE (o VR_TRADUCIR_CLAVE)")
        if self.panel_month_usd <= 0:
            missing.append("VR_PANEL_MES_USD (el tope de gasto, en dólares al mes)")
        if self.panel_month_asks <= 0:
            missing.append("VR_PANEL_MES_PREGUNTAS")
        if self.panel_provider == "nebius":
            # Sus precios se leen de la lista de Nebius al preguntar. Aquí solo se ve que no sean de otro proveedor.
            missing += [f"{m} no es un modelo de Nebius (VR_PANEL_MODELOS)" for m in self.panel_models if m in KNOWN]
        else:
            # Sin su precio no se puede respetar un tope de gasto.
            missing += [f"el precio de {m} (KNOWN, en ai_panel.py)" for m in self.panel_models if m not in KNOWN]
        return missing

    def panel_asker(self):
        """Quien le pregunta a los modelos, o None: apagado o incompleto (no se gasta nada)."""
        if not self.panel or self.panel_missing():
            return None
        if self.panel_provider == "nebius":
            from .nebius import NebiusAsker

            return NebiusAsker(self.nebius_key)
        from .ai_panel import ClaudeAsker

        return ClaudeAsker(self.panel_key or self.translate_key)

    def panel_prices(self):
        """De dónde lee el reporte los precios aunque el panel esté apagado. Con Nebius, de su
        lista, si ya hay clave: leerla no cuesta. None: los de KNOWN."""
        if self.panel_provider == "nebius" and self.nebius_key:
            from .nebius import NebiusAsker

            return NebiusAsker(self.nebius_key).info
        return None

    @property
    def panel_served_by(self) -> str:
        return {"anthropic": "Anthropic", "nebius": "Nebius Token Factory"}.get(self.panel_provider, self.panel_provider)

    def panel_limits(self):
        from .ai_panel import PanelLimits

        return PanelLimits(month_usd=self.panel_month_usd, month_asks=self.panel_month_asks)

    def contact_key(self) -> str:
        """La llave de los boletos del formulario de contacto (contact.py)."""
        if self.contact_secret:
            return self.contact_secret
        return hashlib.sha256(f"voteranking-contacto:{self.database_url}".encode()).hexdigest()

    def contact_notice_missing(self) -> list[str]:
        """Qué falta para encender el aviso por correo del contacto. Vacía: todo listo."""
        missing = []
        if not ONE_ADDRESS.fullmatch(self.contact_notice_to):
            missing.append("VR_AVISO_PARA (una sola dirección de correo)")
        if not ONE_ADDRESS.fullmatch(self.contact_notice_from):
            missing.append("VR_AVISO_DE (una dirección del dominio que envía)")
        if not re.fullmatch(r"[0-9a-f]{32}", self.contact_notice_account):
            missing.append("VR_AVISO_CUENTA (32 letras y números)")
        if not re.fullmatch(r"[!-~]+", self.contact_notice_key):
            missing.append("VR_AVISO_CLAVE")
        return missing

    def contact_notice(self):
        """Quien avisa por correo de un mensaje de contacto, o None: apagado o incompleto."""
        if not self.contact_notice_on or self.contact_notice_missing():
            return None
        from .contact_notice import ContactNotice

        return ContactNotice(account=self.contact_notice_account, key=self.contact_notice_key,
                             sender=self.contact_notice_from, to=self.contact_notice_to)

    def sign_in_proof(self):
        """Quien revisa la firma única, o None si no está configurado. Para que
        la compruebe este servidor, se cambia aquí (docs/CUENTA.md)."""
        if not self.xaman_api_key:
            return None
        from .receipts import XamanReceipts

        return XamanReceipts(self.xaman_api_key, self.chains[0])

    def xaman(self):
        """Quien le pide firmas a Xaman, o None si falta la clave o el secreto."""
        if not (self.xaman_api_key and self.xaman_api_secret):
            return None
        from .xaman import XamanApi

        return XamanApi(self.xaman_api_key, self.xaman_api_secret)

    def xrpl_node(self):
        """El nodo con el que se arma y se manda el voto que firma otra wallet, o None si está apagado."""
        if not (self.open_wallets or self.other_wallets):
            return None
        from .signed_votes import XrplNode

        return XrplNode(self.xrpl_url)

    def fetch_tx(self):
        """Lee una transacción de XRPL por su hash (para comprobar la huella de una lista)."""
        url = self.xrpl_url

        def fetch(tx_hash: str) -> dict:
            from xrpl.clients import JsonRpcClient
            from xrpl.models.requests import Tx

            return JsonRpcClient(url).request(Tx(transaction=tx_hash)).result

        return fetch

    def fetch_ledger(self):
        """Lee un ledger validado de XRPL: su número, su huella y su hora de cierre
        (para cerrar la lista de un sorteo y leer su ledger del sorteo, draws.py)."""
        url = self.xrpl_url

        def fetch(index: int | None = None) -> dict | None:
            from xrpl.clients import JsonRpcClient
            from xrpl.models.requests import Ledger

            from .chains.xrpl import RIPPLE_EPOCH

            response = JsonRpcClient(url).request(Ledger(ledger_index=index if index is not None else "validated"))
            result = response.result
            ledger = result.get("ledger") or {}
            # Solo vale un ledger validado: uno que aún no cierra puede cambiar.
            if not response.is_successful() or result.get("validated") is not True or "close_time" not in ledger:
                return None
            return {"index": int(result.get("ledger_index") or ledger["ledger_index"]),
                    "hash": str(result.get("ledger_hash") or ledger["ledger_hash"]).upper(),
                    "close_time": int(ledger["close_time"]) + RIPPLE_EPOCH}

        return fetch

    def record_signer(self):
        """Quien firma las actas, o None si falta la semilla (nada se escribe en la red)."""
        if not self.records_seed:
            return None
        from .actas import RecordSigner

        try:
            return RecordSigner(self.records_seed, self.xrpl_url, expected=self.records_account,
                                project_account=self.project_account)
        except ValueError as exc:
            # Mal configurada, la wallet de actas se queda apagada y el resto sigue. El
            # aviso dice qué falta y nunca la semilla.
            log.warning("Las actas del sorteo no se firman: %s", exc)
            return None

    def draw_rules(self):
        """Las reglas del sorteo (draws.py). Los números son los del diseño; aquí solo
        entra lo que se cambia desde el entorno."""
        from .draws import DrawRules

        return DrawRules(site_entries_only=self.draws_site_only)

    def fetch_account(self):
        """Lee una cuenta de XRPL (para saber si su llave maestra sigue activa)."""
        url = self.xrpl_url

        def fetch(address: str) -> dict:
            from xrpl.clients import JsonRpcClient
            from xrpl.models.requests import AccountInfo

            return JsonRpcClient(url).request(AccountInfo(account=address, ledger_index="validated")).result

        return fetch

    def fetch_account_tx(self):
        """Lee la transacción más vieja de una cuenta de XRPL (para saber quién la fondeó)."""
        url = self.xrpl_url

        def fetch(address: str) -> dict:
            from xrpl.clients import JsonRpcClient
            from xrpl.models.requests import AccountTx

            return JsonRpcClient(url).request(
                AccountTx(account=address, forward=True, limit=1, ledger_index_min=-1, ledger_index_max=-1)
            ).result

        return fetch

    def rules(self):
        """Las reglas generales del voto (ver engine.py)."""
        from .engine import Rules

        return Rules(self.cost_unit_drops, self.move_cooldown_seconds, self.max_paid_votes,
                     self.price_scale, self.price_grace)

    def adapters(self) -> list:
        """Un adaptador por cada cadena activa (ver chains/__init__.py)."""
        from .chains import REGISTRY

        if not self.project_account:
            raise SystemExit("Falta VR_PROJECT_ACCOUNT (ver .env.example)")
        check_chains_and_node(self.chains, self.xrpl_url)
        adapters = [REGISTRY[c](c, self.xrpl_url, self.project_account) for c in self.chains]
        for adapter in adapters:
            # Las entradas al sorteo solo se leen con el sorteo encendido (docs/SORTEO.md).
            if hasattr(adapter, "read_draws"):
                adapter.read_draws = self.draws
        return adapters


def parse_usd(value: str) -> float:
    """Un tope en dólares: "1.5". Vacío o mal escrito vale 0, que apaga lo que lo use."""
    try:
        usd = float(value.strip() or 0)
    except ValueError:
        log.warning("VR_PANEL_MES_USD no es un número: el panel de IA sigue apagado")
        return 0
    return usd if 0 < usd < 1000 else 0


def parse_trusted(value: str) -> int | None:
    """Desde cuántas imágenes aprobadas un fan publica sin espera. Vacío: nunca."""
    value = value.strip()
    if not value:
        return None
    if not value.isdigit() or int(value) < 1:
        raise SystemExit("VR_IMAGENES_SIN_ESPERA_DESDE es un número desde 1, o vacío para revisar todas")
    return int(value)


def parse_group(value: str) -> int | None:
    """Desde cuántas wallets se arma un grupo. Vacío: el equipo los ve todos."""
    value = value.strip()
    if not value:
        return None
    if not value.isdigit() or int(value) < 2:
        raise SystemExit("VR_GRUPO_MINIMO es un número desde 2, o vacío para ver todos los grupos")
    return int(value)


_SITE = re.compile(r"[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*(:[0-9]{1,5})?")


def parse_sites(value: str) -> tuple[str, ...]:
    """Lee VR_SITE_DOMAIN: dominios separados por comas. Uno mal escrito no
    arranca el lector: si no, nadie podría entrar y no se sabría por qué."""
    sites = tuple(dict.fromkeys(
        s.strip().lower().removeprefix("https://").removesuffix("/") for s in value.split(",") if s.strip()))
    for site in sites:
        if not _SITE.fullmatch(site):
            raise SystemExit(f"VR_SITE_DOMAIN: {site!r} no es un dominio. Se escribe solo, como voteranking.app.")
    return sites


def parse_chains(value: str) -> tuple[str, ...]:
    """Lee VR_CHAINS. Solo se aceptan cadenas registradas (todas de prueba)."""
    from .chains import REGISTRY

    chains = tuple(c.strip() for c in value.split(",") if c.strip())
    unknown = [c for c in chains if c not in REGISTRY]
    if unknown or not chains:
        raise SystemExit(
            f"Cadena no soportada: {unknown or value!r}. "
            f"Disponibles: {', '.join(sorted(REGISTRY))}."
        )
    return chains
