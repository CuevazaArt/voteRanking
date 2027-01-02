"""API HTTP para la interfaz.

Lo de los temas es de solo lectura y se puede pedir desde cualquier
origen. Lo del Jury Room (/jury-room/...) escribe: la web lo llama desde su propio
servidor (un puente en la misma dirección del sitio), con la sesión en una
cookie del sitio que se pasa aquí como "Authorization: Bearer".
"""

from __future__ import annotations

import hmac
import logging
import re
from collections import OrderedDict
from dataclasses import asdict
from datetime import datetime
from typing import Annotated, Callable, Literal

import psycopg.errors
from fastapi import BackgroundTasks, FastAPI, Header, HTTPException, Query, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel, Field

from . import account, paradigma
from .ai_panel import AiPanel
from .cintas import Ribbons
from .challenges import Challenges
from .config import Settings
from .clean_cases import CleanCases
from .clean_signals import CleanSignals
from .contact import REASONS as CONTACT_REASONS, Contact
from .contact_notice import ContactNotice
from .duels import Duels
from .fans import By, Fans, Period
from .forum import REPORT_REASONS, Forum, ForumError
from .images import ImageRules, Images
from .cache import OneAtATime, ReadCache, cacheable, key_of
from .public_memory import Keeper, PublicMemory
from .league import League
from .limits import (
    CHALLENGES_PER_WINDOW, MEASURES_PER_WINDOW, READ_WINDOW_SECONDS, RIBBONS_PER_WINDOW, SIGNATURE_CHECKS_PER_WINDOW,
    WINDOW_SECONDS,
    WRITES_PER_WINDOW, RateLimiter,
)
from .measure import Measure
from .practice import Practice
from .draws import Draws
from .missions import Missions
from .profiles import Profiles, Social
from .pasadas import past_votes
from .proposal_assistant import ProposalAssistant
from .quick_reports import QuickReports
from .sanciones import Sanctions
from .store import MY_VOTES_MAX, Store
from .traduccion import Translations, clean_lang
from .arte import VoteArt
from .qr_del_voto import VoteQr, read_art_and_qr
from .signed_votes import Doors, SignedVotes
from .xaman import WalletRequests
from .xaman_watch import MAX_NOTICE

log = logging.getLogger(__name__)
READ_METHODS = {"GET", "HEAD", "OPTIONS"}
# La forma del identificador de un pago, con o sin 0x según la cadena.
TX_HASH = re.compile(r"(0x)?[0-9A-Fa-f]{64}")
# Cuántas piezas de arte de votos ya leídas se guardan en memoria (unos 900 bytes cada una).
ART_KEPT = 2000
# Escrituras que no cambian nada de lo que se lee en público: no descartan el
# caché de lecturas. Si lo hicieran, bastaría con mandar visitas o reportes sin
# parar para que cada lectura llegara a la base (hallazgo A3).
QUIET_WRITES = ("/xaman/notice",  # un aviso de Xaman no cuenta nada (xaman_watch.py)
                "/jury-room/sign-in/challenge", "/jury-room/sign-out",  # abrir y cerrar la sesión no cambia lo que otros leen
                "/jury-room/measure", "/jury-room/contact", "/jury-room/quick-reports", "/jury-room/moderation/signals", "/jury-room/proposal-checks",
                "/jury-room/sign-in/wallet", "/jury-room/sign-in/vote", "/jury-room/wallet-requests",  # pedir una firma no cuenta ningún voto ni ninguna entrada
                "/jury-room/signed-votes",  # tampoco mandarlo firmado: cuenta cuando el lector lo lee (signed_votes.py)
                "/jury-room/account/ledger-reads",  # qué votos leyó un fan solo lo ve él (missions.py)
                "/jury-room/account/follows",  # qué temas sigue un fan solo lo ve él (follows.py); el toque que se guarda descarta el caché en su ruta
                "/jury-room/account/practice",  # la práctica no cuenta y solo la ve su dueño (practice.py)
                "/jury-room/account/challenges", "/jury-room/challenges/",  # no salen en ninguna lectura guardada (challenges.py)
                "/jury-room/account/ribbons/")  # la cinta de un fan solo la ve él (cintas.py)


# Cómo dice quien publica que escribió su mensaje; vacío, no dijo nada (docs/AGENTES.md).
Written = Literal["ai_assisted", "own_words"] | None


class Address(BaseModel):
    address: str = Field(max_length=64)
    # Con qué wallet entra, si no es Xaman: se comprueba que esté abierta para ella (signed_votes.py).
    wallet: str = Field("", max_length=32)


class SignedChallenge(BaseModel):
    nonce: str = Field(max_length=128)
    signed_blob: str = Field(max_length=8000)


class NewThread(BaseModel):
    kind: Literal["discussion", "topic_proposal"] = "discussion"
    title: str = Field(max_length=400)
    body: str = Field(max_length=12000)
    topic: str | None = Field(default=None, max_length=64)
    # El idioma en que se escribe (el de la página). Si falta, español.
    lang: str | None = Field(default=None, max_length=8)
    # El favorito que defiende (candidato del ranking del hilo); vacío, ninguno.
    backs: str | None = Field(default=None, max_length=64)
    written: Written = None


class NewPost(BaseModel):
    body: str = Field(max_length=12000)
    # El mensaje del mismo hilo al que contesta; vacío, contesta al hilo.
    reply_to: int | None = None
    lang: str | None = Field(default=None, max_length=8)
    backs: str | None = Field(default=None, max_length=64)
    written: Written = None


class LedgerRead(BaseModel):
    tx: str = Field(max_length=128)
    # El número de ledger que eligió.
    ledger: int = Field(ge=1, le=2**53)


class FollowTopic(BaseModel):
    topic: str = Field(max_length=64)


class PracticeVote(BaseModel):
    topic: str = Field(max_length=64)
    candidate: str = Field(max_length=64)


class SignedOnce(BaseModel):
    nonce: str = Field(max_length=64)
    receipt: str = Field(max_length=8000)


class SignInAsk(BaseModel):
    # La página a la que Xaman regresa; vacía, en la computadora.
    back: str | None = Field(default=None, max_length=300)
    # El idioma de la página: en ese se lee la solicitud dentro de Xaman (firma.py).
    lang: str | None = Field(default=None, max_length=8)


class VoteSignInAsk(SignInAsk):
    """Votar y entrar con una sola firma. La edad va antes de firmar; solo se guarda el rango."""
    topic: str = Field(max_length=64)
    candidate: str = Field(max_length=64)
    years: int


class SignInRequest(BaseModel):
    nonce: str = Field(max_length=64)
    uuid: str = Field(max_length=36)
    # Solo mirar cómo va, sin abrir la sesión.
    look_only: bool = False
    # La página vio que algo pasó con la firma: conviene mirar ya (xaman_watch.py).
    moved: bool = False


class SignatureAsk(BaseModel):
    kind: Literal["vote", "support", "fingerprint", "draw"]
    topic: str = Field(default="", max_length=64)
    # El sorteo al que se entra, cuando `kind` es "draw" (draws.py).
    draw: str = Field(default="", max_length=96)
    candidate: str = Field(default="", max_length=64)
    move: bool = False
    amount: int = 0
    round: int = Field(default=0, ge=0, le=1_000_000)
    # Con esto Xaman le avisa a su teléfono; lo guarda su navegador, no este servidor.
    push: str | None = Field(default=None, max_length=36)
    back: str | None = Field(default=None, max_length=300)
    # El idioma de la página: en ese se lee la solicitud dentro de Xaman (firma.py).
    lang: str | None = Field(default=None, max_length=8)


class SignatureRequest(BaseModel):
    uuid: str = Field(max_length=36)
    moved: bool = False


class VoteToSign(BaseModel):
    """El voto que va a firmar una wallet que no es Xaman (signed_votes.py)."""
    wallet: str = Field("", max_length=32)
    topic: str = Field(max_length=64)
    candidate: str = Field(max_length=64)
    move: bool = False
    amount: int


class SignedVote(BaseModel):
    wallet: str = Field("", max_length=32)
    seal: str = Field(max_length=80)  # 64, y delante el ledger de las wallets que ponen su plazo
    signed_blob: str = Field(max_length=8000)


class Age(BaseModel):
    years: int
    # La pregunta de cada temporada, antes de votar: no acepta menos de lo que ya se dijo.
    season: bool = False


class Nickname(BaseModel):
    nickname: str = Field(max_length=100)


class Tastes(BaseModel):
    tastes: list[str] = Field(max_length=20)


class Language(BaseModel):
    # null: que el servidor lo olvide.
    lang: str | None = Field(max_length=8)


class HideVotes(BaseModel):
    hidden: bool


class FanRankingChoice(BaseModel):
    show: bool


class ProfileChoice(BaseModel):
    """Abrir o cerrar el perfil, o una de sus partes (profiles.py)."""

    open: bool | None = None
    part: Literal["jury", "seasons", "shelf", "votes"] | None = None
    on: bool = False


class NewChallenge(BaseModel):
    topic: str = Field(max_length=64)
    # Con los votos ocultos: la persona ya leyó qué se verá y dijo que sí.
    show_anyway: bool = False


class ChallengeAnswer(BaseModel):
    show_anyway: bool = False


class NicknameReset(BaseModel):
    address: str = Field(max_length=64)
    reason: str = Field(max_length=1000)


class NewComment(BaseModel):
    body: str = Field(max_length=4000)
    reply_to: int | None = None
    lang: str | None = Field(default=None, max_length=8)
    backs: str | None = Field(default=None, max_length=64)
    written: Written = None


class Reaction(BaseModel):
    kind: Literal["applause", "good_point", "convinced", "fun"]
    on: bool = True


class TranslateRequest(BaseModel):
    target_kind: Literal["post", "thread"]
    target_id: int
    lang: str = Field(max_length=8)


class CatalogTranslation(BaseModel):
    source: str = Field(max_length=4000)
    lang: str = Field(max_length=8)
    text: str = Field(max_length=4000)
    reviewed: bool = True


class NewReport(BaseModel):
    target_kind: Literal["post", "thread"]
    target_id: int
    reason: str = Field(max_length=32)
    note: str = Field(default="", max_length=1000)


class QuickReport(BaseModel):
    kind: Literal["topic", "candidate", "thread", "post", "image"]
    # Un hilo, un mensaje o una imagen, por su número.
    id: int | None = None
    # Un tema o un candidato, por sus nombres cortos.
    topic: str = Field(default="", max_length=64)
    candidate: str = Field(default="", max_length=64)
    page: str = Field(default="", max_length=400)
    lang: str = Field(default="", max_length=8)


class ProposalCheck(BaseModel):
    kind: Literal["topic", "candidate"]
    title: str = Field(max_length=400)
    text: str = Field(max_length=12000)
    # Solo para un candidato: el tema al que va.
    topic: str | None = Field(default=None, max_length=64)
    lang: str | None = Field(default=None, max_length=8)


class ProposalDecision(BaseModel):
    decision: Literal["approve", "decline", "seen"]
    reason: str = Field(default="", max_length=1000)


class SignalReview(BaseModel):
    kind: Literal["topic", "candidate", "thread", "post", "image"]
    id: int


class Moderation(BaseModel):
    target_kind: Literal["post", "thread"]
    target_id: int
    action: Literal["hide", "restore", "lock", "unlock", "fault", "remove", "approve"]
    reason: str = Field(max_length=1000)
    # Con "remove": por qué se retira (threat, personal_data, child_abuse, other_illegal).
    category: str = Field(default="", max_length=40)


class RoleChange(BaseModel):
    address: str = Field(max_length=64)
    role: Literal["fan", "moderator"]
    reason: str = Field(default="", max_length=1000)


class Mute(BaseModel):
    address: str = Field(max_length=64)
    until: datetime | None = None
    reason: str = Field(max_length=1000)


class NewTopic(BaseModel):
    category: str = Field(max_length=64)
    slug: str = Field(max_length=64)
    title: str = Field(max_length=400)
    description: str = Field(default="", max_length=4000)
    # Solo para una categoría que todavía no existe: su nombre y su galaxia.
    category_name: str | None = Field(default=None, max_length=120)
    galaxy: str | None = Field(default=None, max_length=64)
    galaxy_name: str | None = Field(default=None, max_length=120)
    opens_at: datetime | None = None
    lang: str | None = Field(default=None, max_length=8)


class NewRound(BaseModel):
    opens_at: datetime | None = None


class NewProposal(BaseModel):
    name: str = Field(max_length=200)
    description: str = Field(max_length=4000)
    lang: str | None = Field(default=None, max_length=8)
    written: Written = None


class NewDuel(BaseModel):
    topic: str = Field(max_length=64)
    left: str = Field(max_length=64)
    right: str = Field(max_length=64)
    title: str = Field(max_length=400)
    body: str = Field(max_length=12000)
    # Vacío: el lunes que viene.
    opens_at: datetime | None = None
    lang: str | None = Field(default=None, max_length=8)


class CallOff(BaseModel):
    reason: str = Field(max_length=2000)


class Support(BaseModel):
    on: bool = True


class Decision(BaseModel):
    decision: Literal["approve", "reject", "merge"]
    reason: str = Field(max_length=1000)
    slug: str | None = Field(default=None, max_length=64)
    merge_into: int | None = None


class Anchor(BaseModel):
    tx_hash: str = Field(max_length=128)


class SanctionAction(BaseModel):
    action: Literal["warn", "ban", "lift"]
    addresses: list[str] = Field(default_factory=list, max_length=500)
    reason: str = Field(max_length=500)
    case: str = Field(default="", max_length=120)
    # Con "ban": la cuenta que fondeó al grupo va también a la lista negra.
    funder: str | None = Field(default=None, max_length=64)
    # Con "ban": expulsar sin advertencia previa (solo para un caso evidente).
    skip_warning: bool = False


class CaseDecision(BaseModel):
    """Lo que el admin decide sobre un grupo ya advertido (sanciones.py, `decide`)."""

    action: Literal["one_vote", "ban", "publish", "mistake"]
    reason: str = Field(default="", max_length=500)
    # Con "publish": cuál de las mañas de la galería fue.
    trick: str = Field(default="", max_length=16)


class CleanSignal(BaseModel):
    topic: str = Field(max_length=64)
    kind: str = Field(max_length=16)


class CleanAnswer(BaseModel):
    topic: str = Field(max_length=64)


class AgentText(BaseModel):
    """Lo que se lee de un agente de la liga (league.py). Es texto público de su dueño."""
    name: str = Field(max_length=100)
    character: str = Field(default="", max_length=600)
    runs_on: str = Field(default="", max_length=200)
    show_owner: bool = False


class NewAgent(AgentText):
    code: str = Field(max_length=64)
    nonce: str = Field(max_length=64)
    signed_blob: str = Field(max_length=8000)


class AgentReport(BaseModel):
    reason: str = Field(max_length=32)


class AgentAction(BaseModel):
    action: Literal["hide_text", "show_text", "remove", "restore", "reports_seen"]
    reason: str = Field(default="", max_length=1000)


class Invitations(BaseModel):
    count: int = Field(ge=1, le=50)


class BlacklistChange(BaseModel):
    funder: str = Field(max_length=64)
    reason: str = Field(max_length=500)


class RibbonOrder(BaseModel):
    # Del mejor al menos mejor, por su slug.
    order: list[Annotated[str, Field(max_length=64)]] = Field(max_length=200)


class ImageDecision(BaseModel):
    decision: Literal["publish", "reject", "remove"]
    reason: str = Field(default="", max_length=32)


class NewContact(BaseModel):
    ticket: str = Field(max_length=200)
    reason: str = Field(max_length=32)
    name: str = Field(max_length=200)
    email: str = Field(max_length=320)
    content_ref: str = Field(default="", max_length=1000)
    body: str = Field(max_length=8000)
    confirmed: bool = False
    lang: str = Field(default="", max_length=8)
    # Campo trampa: las personas no lo ven y llega vacío.
    website: str = Field(default="", max_length=400)


class ContactStatus(BaseModel):
    status: Literal["new", "attended", "discarded"]


class MeasureEvent(BaseModel):
    name: str = Field(max_length=32)
    path: str = Field(default="", max_length=400)
    detail: str = Field(default="", max_length=64)


class MeasureBatch(BaseModel):
    visitor: str = Field(max_length=64)
    events: list[MeasureEvent] = Field(max_length=50)
    lang: str = Field(default="", max_length=8)
    cohort: str = Field(default="", max_length=16)


class MeasureForget(BaseModel):
    visitor: str = Field(max_length=64)


def create_app(store: Store | None = None, settings: Settings | None = None,
               forum: Forum | None = None, contact: Contact | None = None,
               translations: Translations | None = None, measure: Measure | None = None,
               sanctions: Sanctions | None = None, images: Images | None = None,
               quick_reports: QuickReports | None = None, assistant: ProposalAssistant | None = None,
               wallet_requests: WalletRequests | None = None, signed_votes: SignedVotes | None = None,
               vote_awaited: Callable[[], None] | None = None, draws: Draws | None = None,
               panel: AiPanel | None = None, league: League | None = None,
               contact_notice: ContactNotice | None = None, remember: bool = False) -> FastAPI:
    """`vote_awaited`: se llama cuando preguntan por un pago que el lector aún no ve.

    `remember`: lo público se queda en memoria hasta que algo cambie (public_memory.py). Solo para quien
    lee la cadena en este mismo proceso: si la leyera otro, aquí no se sabría que llegó un voto."""
    settings = settings or Settings.from_env()
    # Sube con cada escritura aceptada: las lecturas guardadas se descartan.
    written = {"version": 0}
    if store is None:
        from .db import open_pool

        store = Store(open_pool(settings.database_url), settings.rules(), settings.cursor_save_seconds)
    if forum is None:
        forum = Forum(
            store.pool, chain=settings.chains[0], admin_wallets=settings.admin_wallets,
            practice_login=settings.forum_practice, project_account=settings.project_account,
            vote_rules=store.rules, fetch_tx=settings.fetch_tx(), fetch_account=settings.fetch_account(),
            sites=settings.site_domains, sign_in_proof=settings.sign_in_proof(),
            common_funders=settings.common_funders,
        )
    if contact is None:
        contact = Contact(store.pool, secret=settings.contact_key())
    if contact_notice is None:
        # Apagado sin VR_AVISO_CONTACTO=1 y sus cuatro datos (docs/CONTACTO.md).
        if settings.contact_notice_on and settings.contact_notice_missing():
            log.warning("El aviso por correo del contacto sigue apagado. Falta: %s", ", ".join(settings.contact_notice_missing()))
        contact_notice = settings.contact_notice()
    if translations is None:
        translations = Translations(store.pool, settings.translator(), settings.translate_limits(),
                                    secret=settings.contact_key())
    if wallet_requests is None:
        wallet_requests = WalletRequests(forum, settings.xaman(), secret=settings.xaman_api_secret, translations=translations,
                                         vote_sign_in=settings.vote_sign_in, art=VoteArt(settings.vote_art),
                                         qr=VoteQr(settings.vote_qr), only_connected=Social(settings.only_connected))
    if signed_votes is None:
        # Votar con otras wallets. Apagado sin VR_WALLETS_ABIERTAS ni VR_OTRAS_WALLETS (docs/OTHER_WALLETS.md).
        signed_votes = SignedVotes(forum, wallet_requests, settings.xrpl_node(), doors=Doors(settings.open_wallets, settings.other_wallets),
                                   secret=settings.xaman_api_secret, verdict=store.vote_verdict, read_up_to=store.last_block)
    if measure is None:
        measure = Measure(store.pool, secret=settings.contact_key())
    if sanctions is None:
        sanctions = Sanctions(store.pool, forum, rebuild=store.rebuild, fetch_account_tx=settings.fetch_account_tx(),
                              common_funders=settings.common_funders, min_cluster=settings.min_group,
                              cases=CleanCases(store.pool, forum.chain, enabled=settings.clean_count))
    clean_cases = sanctions.cases
    store.only_owner = clean_cases.enabled
    clean_signals = CleanSignals(store.pool, forum, clean_cases)
    # Quien abre su cuenta con votos en espera los ve contar en ese momento (engine.py).
    def account_opened(address: str) -> None:
        try:
            store.open_account(address, forum.chain)
        finally:
            written["version"] += 1  # su apodo ya se puede leer

    forum.on_account_opened = account_opened
    missions = Missions(store.pool, forum.chain, same_person=forum._SAME_PERSON)
    if draws is None:
        # El sorteo de piezas únicas. Apagado sin VR_SORTEO=1 (docs/SORTEO.md): apagado no
        # le pregunta nada a la red ni a la base.
        draws = Draws(store.pool, forum, enabled=settings.draws, rules=settings.draw_rules(),
                      cursor=lambda: store.last_block(forum.chain),
                      fetch_ledger=settings.fetch_ledger() if settings.draws else None,
                      fetch_account_tx=settings.fetch_account_tx() if settings.draws else None,
                      common_funders=settings.common_funders,
                      signer=settings.record_signer() if settings.draws else None, secret=settings.contact_key())
    wallet_requests.draws = draws
    if league is None:
        # La liga de agentes. Apagada sin VR_LIGA=1 (docs/LIGA_DE_AGENTES.md).
        league = League(store.pool, forum, enabled=settings.league, seats=settings.league_seats,
                        move_cooldown_seconds=settings.move_cooldown_seconds, recount=store.recount_league,
                        fetch_account_tx=settings.fetch_account_tx())
    ribbons = Ribbons(forum)
    # Los votos de práctica por wallet. Apagados sin VR_PRACTICA (docs/PRACTICA.md).
    practice_votes = Practice(forum, Social(settings.practice))
    duels = Duels(store.pool, forum)
    fans = Fans(forum)
    # El perfil público y los retos. Apagados sin VR_SOCIAL: sus rutas dicen 404.
    profiles = Profiles(forum, Social(settings.social))
    fan_challenges = Challenges(profiles)
    if quick_reports is None:
        quick_reports = QuickReports(store.pool, forum, secret=settings.contact_key(), enabled=settings.quick_reports,
                                     common_funders=settings.common_funders)
    if assistant is None:
        # Apagado sin VR_ASISTENTE=1 (docs/ASISTENTE.md).
        reviewer = settings.proposal_reviewer()
        if settings.assistant and reviewer is None:
            log.warning("El asistente de propuestas sigue apagado. Falta VR_ASISTENTE_CLAVE (o VR_TRADUCIR_CLAVE)")
        assistant = ProposalAssistant(store.pool, forum, reviewer, settings.assistant_limits())
    if panel is None:
        # Apagado sin VR_PANEL=1, un tope y una clave (docs/PANEL_DE_IA.md).
        if settings.panel and settings.panel_missing():
            log.warning("El panel de IA sigue apagado. Falta: %s", ", ".join(settings.panel_missing()))
        panel = AiPanel(store.pool, settings.panel_asker(), settings.panel_models, settings.panel_limits())
    if images is None:
        # Apagadas mientras falte un solo dato (docs/IMAGENES.md).
        missing = settings.images_missing()
        if settings.images and missing:
            log.warning("Las imágenes de los fans siguen apagadas. Falta: %s", ", ".join(missing))
        images = Images(store.pool, forum, storage=settings.image_storage(), base_url=settings.images_url,
                        kinds=() if missing else settings.images,
                        rules=ImageRules(trusted_after=settings.images_trusted_after))
        images.sweep()  # lo que un corte dejó a medias
    tr = translations
    # La documentación automática solo se muestra si se pide (VR_API_DOCS).
    docs = settings.api_docs
    app = FastAPI(title="voteRanking indexer", docs_url="/docs" if docs else None,
                  redoc_url="/redoc" if docs else None, openapi_url="/openapi.json" if docs else None)
    writes = RateLimiter(WRITES_PER_WINDOW, WINDOW_SECONDS)
    challenges = RateLimiter(CHALLENGES_PER_WINDOW, WINDOW_SECONDS)
    measures = RateLimiter(MEASURES_PER_WINDOW, WINDOW_SECONDS)
    signature_checks = RateLimiter(SIGNATURE_CHECKS_PER_WINDOW, WINDOW_SECONDS)
    ribbon_saves = RateLimiter(RIBBONS_PER_WINDOW, WINDOW_SECONDS)
    bridge_key = settings.bridge_key.encode()
    if not bridge_key:
        log.warning("VR_BRIDGE_KEY no está puesta: el lector acepta escrituras de cualquier origen")
    reads = RateLimiter(settings.reads_per_minute, READ_WINDOW_SECONDS)
    searches = RateLimiter(settings.searches_per_minute, READ_WINDOW_SECONDS)
    cache = ReadCache(settings.cache_seconds)
    turns = OneAtATime()
    # Lo público, de la memoria mientras nadie vote ni escriba: la base puede dormir (public_memory.py).
    public = PublicMemory(store.pool, settings.memory_seconds if remember else 0,
                          version=lambda: (store.version, written["version"], duels.opened),
                          moving={store.home: lambda home: home.get("votes_last_10m", 0) > 0})
    app.state.public_memory = public
    app.state.read_cache = cache
    app.state.settle_votes = wallet_requests.settle_votes
    # Quien arranca el servidor echa a andar la vuelta del sorteo con esto (__main__.py).
    app.state.draws = draws
    app.state.panel = panel

    def from_bridge(request: Request) -> bool:
        """¿Llega del servidor de la web, con la llave del puente?"""
        given = request.headers.get("x-vr-puente", "").encode()
        return bool(bridge_key) and hmac.compare_digest(given, bridge_key)

    def reader(request: Request) -> str:
        """Quién lee, para el límite de lecturas. Render pone la dirección de
        quien se conecta al principio de X-Forwarded-For; solo vive en memoria."""
        forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
        return forwarded[:64] or (request.client.host if request.client else "") or "desconocido"

    @app.middleware("http")
    async def cache_reads(request: Request, call_next):
        """Lecturas públicas: de memoria por unos segundos (cache.py, hallazgo A3)."""
        path = request.url.path
        if request.method != "GET" or not cacheable(path) or request.headers.get("authorization"):
            return await call_next(request)
        key = key_of(path, request.query_params.multi_items())
        # La web pide dos veces lo que ya venció, una por su caché y otra para esta visita
        # (frontend/lib/alDia.ts): la segunda espera a la primera y se lleva su respuesta.
        async with turns.turn(key):
            version = public.mark()
            hit = cache.get(key, version)
            if hit is not None:
                return Response(content=hit[0], media_type=hit[1], headers={"X-VR-Cache": "hit"})
            response = await call_next(request)
            if response.status_code != 200:
                return response
            body = b"".join([chunk async for chunk in response.body_iterator])
            media = response.media_type or response.headers.get("content-type", "application/json")
            cache.put(key, version, body, media)
            return Response(content=body, status_code=200, media_type=media, headers={"X-VR-Cache": "miss"})

    @app.middleware("http")
    async def guard_reads(request: Request, call_next):
        """Límite de lecturas por visitante (limits.py, hallazgo A3). El servidor de
        la web, con la llave del puente, no tiene límite: lee por todos. Cuando lee para
        una persona (el puente del foro) dice para quién, y el límite es el de ella."""
        if request.method != "GET" or request.url.path == "/health":
            return await call_next(request)
        visitor = reader(request)
        if from_bridge(request):
            visitor = request.headers.get("x-vr-visitante", "")[:64]
            if not visitor:
                return await call_next(request)
        limiter = searches if request.url.path == "/search" else reads
        if limiter.limit > 0 and not limiter.allow(visitor):
            return JSONResponse({"error": "slow_down", "detail": "You're going too fast. Wait a minute and try again."},
                                status_code=429, headers={"Retry-After": str(int(READ_WINDOW_SECONDS))})
        return await call_next(request)

    @app.middleware("http")
    async def forget_after_writes(request: Request, call_next):
        """Una escritura aceptada (catálogo, foro, traducciones) descarta el caché de lecturas."""
        response = await call_next(request)
        if request.method not in READ_METHODS and response.status_code < 400 \
                and not request.url.path.startswith(QUIET_WRITES):
            written["version"] += 1
            translations.catalog_changed()  # un texto nuevo del catálogo dice su idioma enseguida
        return response

    @app.middleware("http")
    async def guard_writes(request: Request, call_next):
        """Escrituras del foro y del contacto: solo por el puente, y con límite por visitante."""
        if request.method in READ_METHODS or not request.url.path.startswith("/jury-room/"):
            return await call_next(request)
        if bridge_key:
            given = request.headers.get("x-vr-puente", "").encode()
            if not hmac.compare_digest(given, bridge_key):
                return JSONResponse({"error": "bridge_only", "detail": "This can only be done from voteRanking"},
                                    status_code=403)
        # El puente dice desde dónde escribe la persona. Con llave es de fiar;
        # sin llave cualquiera podría inventarla, pero es lo mismo que antes.
        visitor = request.headers.get("x-vr-visitante", "")[:64] or (request.client.host if request.client else "") or "desconocido"
        if request.url.path in ("/jury-room/sign-in/challenge", "/jury-room/sign-in/receipt/challenge",
                                "/jury-room/sign-in/wallet", "/jury-room/sign-in/vote"):
            limiter = challenges
        elif request.url.path.startswith("/jury-room/measure"):
            # La medición va aparte: contar visitas no debe gastar el cupo del foro.
            limiter = measures
        elif request.url.path in ("/jury-room/sign-in/wallet/check", "/jury-room/wallet-requests/check"):
            limiter = signature_checks
        elif request.url.path.startswith(("/jury-room/account/ribbons/", "/jury-room/account/practice")):
            limiter = ribbon_saves
        else:
            limiter = writes
        if not limiter.allow(visitor):
            return JSONResponse({"error": "slow_down", "detail": "You're going too fast. Wait a few minutes and try again."},
                                status_code=429, headers={"Retry-After": str(int(WINDOW_SECONDS))})
        return await call_next(request)

    # Desde otros orígenes solo se lee. El foro escribe a través del puente
    # de la web, que llama desde su servidor y no necesita CORS.
    app.add_middleware(
        CORSMiddleware, allow_origins=["*"], allow_methods=["GET"], allow_headers=["*"]
    )

    @app.exception_handler(ForumError)
    def forum_error(_request: Request, exc: ForumError) -> JSONResponse:
        return JSONResponse({"error": exc.code, "detail": exc.message}, status_code=exc.status)

    @app.exception_handler(psycopg.errors.NumericValueOutOfRange)
    def number_too_big(_request: Request, _exc: Exception) -> JSONResponse:
        # Un número que no cabe en la base (por ejemplo un id enorme) es un
        # dato mal formado, no una falla del servidor.
        return JSONResponse({"error": "bad_number", "detail": "That number is out of range"},
                            status_code=422)

    @app.exception_handler(psycopg.DataError)
    def not_storable(_request: Request, _exc: Exception) -> JSONResponse:
        # Lo mismo con un texto que la base no guarda, como uno con el carácter nulo.
        return JSONResponse({"error": "bad_data", "detail": "That text can't be read"}, status_code=422)

    def token(authorization: str | None) -> str | None:
        if authorization and authorization.lower().startswith("bearer "):
            return authorization[7:].strip()[:200] or None
        return None

    def viewer(authorization: str | None) -> dict | None:
        return forum.session(token(authorization))

    def owner(authorization: str | None) -> str:
        """La wallet de quien pregunta, con su sesión abierta."""
        return forum._require(viewer(authorization))["address"]

    def with_topic(thread: dict, lang: str | None) -> dict:
        """El ranking de un hilo, con su pregunta en el idioma de la página."""
        if thread.get("topic"):
            thread = {**thread, "topic": tr.localize(thread["topic"], lang)}
        if thread.get("candidates"):
            thread = {**thread, "candidates": tr.localize(thread["candidates"], lang)}
        return thread

    def duel_out(duel: dict | None, lang: str | None) -> dict | None:
        """Un duelo con su ranking y sus candidatos en el idioma de la página."""
        return duel and {**duel, "topic": tr.localize(duel["topic"], lang), "sides": tr.localize(duel["sides"], lang)}

    def with_images(posts: list[dict], authorization: str | None) -> None:
        if images.kinds:
            images.attach(posts, viewer(authorization))

    async def upload(request: Request, kind: str, authorization: str | None, **kwargs) -> dict:
        """El archivo llega tal cual, sin formulario. Se deja de leer al pasar del tope."""
        images._on(kind)
        data = bytearray()
        async for chunk in request.stream():
            data += chunk
            if len(data) > images.rules.max_bytes:
                raise ForumError(413, "image_too_big", f"The image is over {images.rules.max_bytes // 1024 // 1024} MB")
        return await run_in_threadpool(
            lambda: images.upload(viewer(authorization), kind, bytes(data), **kwargs))

    def anyones(read, *args, authorization: str | None = None, **options):
        """Una lectura del Jury Room: sin sesión todos leen lo mismo, y sale de la memoria.
        Con sesión va a la base, porque lleva lo de esa persona."""
        if token(authorization) is None:
            return public(read, *args, None, **options)
        return read(*args, viewer(authorization), **options)

    def front_reads():
        """Lo que se lee por adelantado aunque nadie lo haya pedido: lo que enseñan la portada y cada tema."""
        for read, args in (
            (store.home, ()), (store.topics, ()), (store.everyone, ()), (store.network, ()),
            (store.trends, (7, 6)), (store.trends, (7, 24)), (store.timeline, (200,)), (store.timeline, (1000,)),
            (closed_votes, (None, None, None, 24, 0)), (fan_board, ("overall", "season")), (duels.board, ()),
        ):
            yield read, args, {}
        listed = {"kind": None, "galaxy": None, "topic": None, "before_id": None, "sort": "active", "offset": 0,
                  "comments": False, "waiting": False}
        yield forum.threads, (None,), {**listed, "limit": 24, "comments": True}
        for t in public(store.topics):
            topic = t["topic"]
            yield store.topic_info, (topic,), {}
            yield store.ranking, (topic, "today", None), {}
            yield store.history, (topic, None), {}
            yield forum.comments, (topic, None), {"limit": 20, "before_id": None, "include": None}
            yield forum.best_defenses, (topic,), {}
            yield forum.cycle, (topic, None), {}
            yield forum.threads, (None,), {**listed, "galaxy": t["galaxy"], "topic": topic, "limit": 3}

    # Quien arranca el servidor echa a andar a quien la mantiene llena (__main__.py).
    app.state.keeper = Keeper(public, front_reads, beats=lambda: store.beats, on_beat=translations.stay)

    def found(value):
        if value is None:
            raise HTTPException(404, "That topic doesn't exist")
        return value

    @app.get("/health")
    def health() -> dict:
        # Sale de memoria a propósito: Render pregunta cada pocos segundos y
        # no debe despertar la base de datos.
        # `signature_notices`: si Xaman avisa cuando alguien firma (docs/AVISOS_DE_XAMAN.md).
        return {"ok": True, "cursors": store.cursors(), "signature_notices": wallet_requests.notices}

    @app.get("/config")
    def config() -> dict:
        return {
            "project_account": settings.project_account,
            "cost_unit_drops": settings.cost_unit_drops,
            "move_cooldown_seconds": settings.move_cooldown_seconds,
            "chains": list(settings.chains),
            # El paradigma inicial de temporadas, espera y rondas. Provisional.
            "paradigm": paradigma.describe(settings.move_cooldown_seconds, settings.max_paid_votes,
                                           settings.price_scale),
        }

    @app.get("/topics")
    def topics(lang: str | None = None) -> list[dict]:
        return tr.localize(public(store.topics), lang)

    @app.get("/topics/{topic}")
    def ranking(topic: str, view: Literal["today", "alltime"] = "today",
                season: int | None = None, lang: str | None = None) -> list[dict]:
        """`view=today`: la temporada que corre. `view=alltime`: el histórico."""
        return tr.localize(found(public(store.ranking, topic, view, season)), lang)

    @app.get("/topics/{topic}/info")
    def info(topic: str, lang: str | None = None) -> dict:
        data = found(public(store.topic_info, topic))
        try:
            # Solo si ya hay algo que enseñar; los favoritos se piden aparte, al abrirlo.
            if asked := panel.ready(topic):
                data["ai_panel"] = asked
        except Exception:  # noqa: BLE001 - el panel nunca tira la página de un tema
            log.exception("No se pudo leer el panel de IA de %s", topic)
        return tr.localize(data, lang)

    @app.get("/topics/{topic}/ai-panel")
    def ai_panel(topic: str, lang: str | None = None) -> dict:
        """El favorito de cada modelo de IA (ai_panel.py). No son votos. `panel: null` si no hay."""
        return tr.localize({"panel": panel.of(topic)}, lang)

    @app.get("/topics/{topic}/history")
    def history(topic: str, season: int | None = None, lang: str | None = None) -> dict:
        return tr.localize(found(public(store.history, topic, season)), lang)

    @app.get("/topics/{topic}/wallet/{wallet}")
    def wallet(
        topic: str, wallet: str, chain: str = "xrpl-testnet"
    ) -> dict:
        """Cómo va una wallet en un ranking. Con el voto oculto solo dice `hidden`;
        su dueño lo ve completo en /jury-room/account/votes/{tema}."""
        return store.public_wallet_status(wallet, topic, chain)

    @app.get("/wallets/{wallet}/votes")
    def wallet_votes(wallet: str, chain: str = "xrpl-testnet") -> JSONResponse:
        """La lista de votos de una wallet ya no se le da a cualquiera: solo a su
        dueño, con sesión, en /jury-room/account/votes (docs/VOTO_OCULTO.md). La
        sanción sí es pública (docs/SANCIONES.md) y se sigue diciendo, salvo con Clean Count."""
        return JSONResponse(status_code=403, content={
            "error": "owner_only", "detail": "Only its owner can see this list. Sign in with that wallet.",
            "sanction": sanctions.public_status(wallet[:128]) if chain == forum.chain else None})

    @app.get("/votes/{chain}/{tx_hash}")
    def vote(chain: str, tx_hash: str) -> dict:
        """El veredicto de un pago de voto. `found: false` si el lector aún no lo ve.

        Entonces `read_until` dice hasta qué ledger lleva leído: si pasa del último
        en el que el pago podía entrar, ya no entra (docs/FIRMA_EN_XAMAN.md). Y se
        adelanta la siguiente lectura de la cadena (ingest.py, Bell).

        Con Clean Count, de un pago que ya se leyó solo dice eso (`private`): si
        contó lo lee su dueño, con sesión, en /jury-room/account/payments/{tx}.
        """
        # Primero hasta dónde se leyó y después el pago: al revés, un voto que
        # entra entre las dos preguntas se daría por perdido.
        read_until = store.last_block(chain)
        verdict = store.vote_verdict(tx_hash[:128], chain[:64])
        if verdict is not None:
            return {"found": True, "private": True} if store.only_owner else {"found": True, **verdict}
        if vote_awaited is not None and read_until is not None and TX_HASH.fullmatch(tx_hash):
            vote_awaited()
        return {"found": False} if read_until is None else {"found": False, "read_until": read_until}

    # El arte de un pago ya validado no cambia: se guarda en memoria, sin volver a leer la cadena.
    art_seen: OrderedDict[str, dict] = OrderedDict()

    @app.get("/votes/{chain}/{tx_hash}/art")
    def vote_art(chain: str, tx_hash: str) -> dict:
        """El arte que lleva escrito un pago de voto, leído de la cadena (arte.py).

        Solo de pagos que el lector ya contó o rechazó como votos: no lee para
        cualquiera cualquier transacción. `found: false` si el pago no lleva arte.
        Con `qr`, el pago trae además nuestro QR hacia la web, en letras o en bits
        (qr_del_voto.py); un QR que no es el nuestro no se devuelve."""
        key = tx_hash.upper().removeprefix("0X")
        if chain != forum.chain or not TX_HASH.fullmatch(tx_hash):
            return {"found": False}
        if key in art_seen:
            art_seen.move_to_end(key)
            return {"found": True, **art_seen[key]}
        if forum.fetch_tx is None or store.vote_verdict(tx_hash[:128], chain[:64]) is None:
            return {"found": False}
        try:
            result = store.own_transaction(chain, key) or forum.fetch_tx(key)  # nuestra copia; si no está, la red
        except Exception:
            raise HTTPException(status_code=503, detail="The chain couldn't be read; try again in a moment") from None
        tx = result.get("tx_json") or result.get("tx") or result
        read = read_art_and_qr(tx.get("Memos")) if result.get("validated") else None
        if read is None:
            return {"found": False}
        art_seen[key] = read
        while len(art_seen) > ART_KEPT:
            art_seen.popitem(last=False)
        return {"found": True, **read}

    @app.get("/topics/{topic}/radar")
    def radar(topic: str, view: Literal["today", "alltime"] = "today",
              lang: str | None = None) -> dict:
        """Cada candidato en el ranking general y en sus dimensiones."""
        return tr.localize(found(store.radar(topic, view, public)), lang)

    @app.get("/search")
    def search(q: str = "", limit: int = 20, lang: str | None = None, ids: str = "") -> dict:
        """Rankings, candidatos y nodos de la red que coinciden con `q`.

        `ids`, separados por comas, suma la ficha de lo que la web ya encontró
        (docs/BUSQUEDA.md); se leen como mucho 60.

        Con `lang`, también encuentra lo que coincide con la traducción (quien
        busca "monster" en inglés encuentra lo escrito en español)."""
        q, limit = q[:100], max(1, min(limit, 50))
        found_ = public(store.search, q, limit, tuple(ids[:2000].split(",")[:60]) if ids else ())
        for source in public(tr.search_sources, q, clean_lang(lang)):
            more = public(store.search, source, limit)
            for key in ("topics", "candidates", "nodes"):
                have = {repr(sorted(x.items())) for x in found_.get(key, [])}
                found_[key] = found_.get(key, []) + [x for x in more.get(key, []) if repr(sorted(x.items())) not in have]
                found_[key] = found_[key][:max(limit, 60 if ids else 0)]
        return tr.localize(found_, lang)

    @app.get("/trends")
    def trends(days: int = 7, limit: int = 6, lang: str | None = None) -> dict:
        """Lo más votado de los últimos días, con podio y quién sube."""
        return tr.localize(public(store.trends, max(1, min(days, 90)), max(1, min(limit, 24))), lang)

    @app.get("/home")
    def home(lang: str | None = None) -> dict:
        """La portada: el ranking general de temas y el pulso para la fiesta."""
        return tr.localize(public(store.home), lang)

    def closed_votes(*asked) -> dict:
        return past_votes(store.pool, *asked)

    @app.get("/past-votes")
    def past(period: str | None = None, galaxy: str | None = None, topic: str | None = None,
             limit: int = 30, offset: int = 0, lang: str | None = None) -> dict:
        """Las votaciones que ya terminaron, con su orden final (docs/HISTORICO.md)."""
        return tr.localize(public(closed_votes, period, (galaxy or "")[:64] or None,
                                  (topic or "")[:64] or None, limit, offset), lang)

    @app.get("/timeline")
    def timeline(limit: int = 200, lang: str | None = None) -> list[dict]:
        return tr.localize(public(store.timeline, max(1, min(limit, 1000))), lang)

    @app.get("/everyone")
    def everyone(lang: str | None = None) -> dict:
        """Todos los candidatos con sus votos de hoy, por ranking: para mirarlos juntos."""
        return tr.localize(public(store.everyone), lang)

    @app.get("/network")
    def network(lang: str | None = None) -> dict:
        return tr.localize(public(store.network), lang)

    # ================= Foro =================

    Auth = Header(default=None)
    # En qué dominio está la persona, según el puente (frontend/lib/puente.ts).
    Site = Header(default=None, alias="X-VR-Sitio")

    @app.post("/jury-room/sign-in/challenge")
    def challenge(body: Address, site: str | None = Site) -> dict:
        if body.wallet:
            signed_votes.welcome(body.address, body.wallet)
        return forum.challenge(body.address, host=site)

    @app.post("/jury-room/sign-in")
    def sign_in(body: SignedChallenge, site: str | None = Site) -> dict:
        return forum.verify(body.nonce, body.signed_blob, host=site)

    # La firma única: conecta la wallet y abre la sesión (receipts.py).
    @app.post("/jury-room/sign-in/receipt/challenge")
    def start_sign_in() -> dict:
        return forum.start_sign_in()

    @app.post("/jury-room/sign-in/receipt")
    def finish_sign_in(body: SignedOnce) -> dict:
        return forum.finish_sign_in(body.nonce, body.receipt)

    # Las firmas que este servidor le pide a Xaman (xaman.py). Todas son POST: así
    # pasan por el puente con el límite de cada visitante, y no con el de la web entera.
    @app.post("/jury-room/sign-in/wallet")
    def ask_sign_in(body: SignInAsk, site: str | None = Site) -> dict:
        return wallet_requests.start_sign_in(host=site, path=body.back, lang=body.lang)

    @app.post("/jury-room/sign-in/vote")
    def ask_vote_sign_in(body: VoteSignInAsk, site: str | None = Site) -> dict:
        return wallet_requests.start_vote_sign_in(body.topic, body.candidate, body.years, host=site, path=body.back, lang=body.lang)

    # Las dos entradas se miran y se cancelan igual.
    @app.post("/jury-room/sign-in/wallet/check")
    def check_sign_in(body: SignInRequest) -> dict:
        return wallet_requests.check_sign_in(body.nonce, body.uuid, look_only=body.look_only, moved=body.moved)

    @app.post("/jury-room/sign-in/wallet/cancel")
    def cancel_sign_in(body: SignInRequest) -> dict:
        return wallet_requests.cancel_sign_in(body.nonce, body.uuid)

    @app.post("/jury-room/wallet-requests")
    def ask_signature(body: SignatureAsk, authorization: str | None = Auth, site: str | None = Site) -> dict:
        return wallet_requests.create(viewer(authorization), body.kind, topic=body.topic, candidate=body.candidate,
                                      move=body.move, amount=body.amount, number=body.round, draw=body.draw,
                                      push=body.push, host=site, path=body.back, lang=body.lang)

    @app.post("/jury-room/wallet-requests/check")
    def check_signature(body: SignatureRequest, authorization: str | None = Auth) -> dict:
        return wallet_requests.check(viewer(authorization), body.uuid, moved=body.moved)

    @app.post("/jury-room/wallet-requests/cancel")
    def cancel_signature(body: SignatureRequest, authorization: str | None = Auth) -> dict:
        return wallet_requests.cancel(viewer(authorization), body.uuid)

    # Los votos que firma otra wallet: aquí se entregan armados y aquí vuelven firmados (signed_votes.py).
    @app.post("/jury-room/signed-votes")
    def ask_signed_vote(body: VoteToSign, authorization: str | None = Auth) -> dict:
        return signed_votes.ask(viewer(authorization), wallet=body.wallet, topic=body.topic, candidate=body.candidate, move=body.move, amount=body.amount)

    @app.post("/jury-room/signed-votes/send")
    def send_signed_vote(body: SignedVote, authorization: str | None = Auth) -> dict:
        return signed_votes.send(viewer(authorization), wallet=body.wallet, seal=body.seal, signed_blob=body.signed_blob)

    @app.post("/xaman/notice")
    async def xaman_notice(request: Request) -> JSONResponse:
        """Xaman avisa que alguien firmó o rechazó (docs/AVISOS_DE_XAMAN.md). Está abierto a
        cualquiera porque lo llama Xaman, y no la web: lo que no venga firmado con el secreto
        no hace nada. Y lo que sí, solo hace mirar antes."""
        body = bytearray()
        async for chunk in request.stream():
            body += chunk
            if len(body) > MAX_NOTICE:
                return JSONResponse({"error": "too_big"}, status_code=413)
        if not wallet_requests.enabled:
            return JSONResponse({"error": "single_off"}, status_code=404)
        ours = wallet_requests.notice(request.headers.get("x-xumm-request-timestamp", "")[:64],
                                      request.headers.get("x-xumm-request-signature", "")[:128], bytes(body))
        return JSONResponse({"ok": True}) if ours else JSONResponse({"error": "not_xaman"}, status_code=401)

    # ---- La cuenta: apodo, edad y permiso para pagar (account.py) ----

    @app.post("/jury-room/account/age")
    def set_age(body: Age, authorization: str | None = Auth) -> dict:
        member = forum.set_age(viewer(authorization), body.years, season=body.season)
        if member is None:  # la cuenta se cerró: sus imágenes se van con ella
            images.sweep()
        return {"member": member}

    @app.post("/jury-room/account/nickname")
    def set_nickname(body: Nickname, authorization: str | None = Auth) -> dict:
        return {"member": forum.set_nickname(viewer(authorization), body.nickname)}

    @app.delete("/jury-room/account/nickname")
    def delete_nickname(authorization: str | None = Auth) -> dict:
        return {"member": forum.delete_nickname(viewer(authorization))}

    # ---- Las imágenes de los fans (images.py, docs/IMAGENES.md) ----

    @app.post("/jury-room/account/photo")
    async def upload_photo(request: Request, declared: bool = False, authorization: str | None = Auth) -> dict:
        await upload(request, "avatar", authorization, declared=declared)
        return {"photo": await run_in_threadpool(lambda: images.photo(viewer(authorization)))}

    @app.delete("/jury-room/account/photo")
    def delete_photo(authorization: str | None = Auth) -> dict:
        member = viewer(authorization)
        images.withdraw(member, "avatar")
        return {"photo": images.photo(member)}

    @app.post("/jury-room/posts/{post_id}/image")
    async def upload_fan_art(post_id: int, request: Request, declared: bool = False, alt: str = "",
                             authorization: str | None = Auth) -> dict:
        return await upload(request, "fan_art", authorization, declared=declared, alt=alt[:1000], post_id=post_id)

    @app.delete("/jury-room/posts/{post_id}/image")
    def delete_fan_art(post_id: int, authorization: str | None = Auth) -> dict:
        images.withdraw(viewer(authorization), "fan_art", post_id)
        return {"ok": True}

    @app.get("/jury-room/images/{image_id}/file")
    def image_file(image_id: int, authorization: str | None = Auth) -> Response:
        """Una imagen en espera, para su autor o para quien revisa."""
        return Response(content=images.file(viewer(authorization), image_id), media_type="image/webp",
                        headers={"Cache-Control": "private, no-store"})

    @app.get("/jury-room/moderation/images")
    def image_tray(status: Literal["waiting", "published"] = "waiting", before: int | None = None, limit: int = 20,
                   authorization: str | None = Auth) -> dict:
        return images.tray(viewer(authorization), status, before, limit)

    @app.post("/jury-room/moderation/images/{image_id}")
    def decide_image(image_id: int, body: ImageDecision, authorization: str | None = Auth) -> dict:
        return images.decide(viewer(authorization), image_id, body.decision, body.reason)

    # ---- Gustos, idioma y borrar la cuenta (docs/CUENTA.md) ----

    @app.get("/jury-room/account/tastes")
    def taste_options(lang: str | None = None) -> dict:
        """Los temas del catálogo que se pueden elegir. Es la misma lista para todos."""
        return {"options": tr.localize(public(forum.taste_options), lang), "max": account.MAX_TASTES}

    @app.post("/jury-room/account/tastes")
    def set_tastes(body: Tastes, authorization: str | None = Auth) -> dict:
        return {"member": forum.set_tastes(viewer(authorization), body.tastes)}

    @app.post("/jury-room/account/language")
    def set_language(body: Language, authorization: str | None = Auth) -> dict:
        return {"member": forum.set_language(viewer(authorization), body.lang)}

    @app.delete("/jury-room/account")
    def delete_account(authorization: str | None = Auth) -> dict:
        forum.delete_account(viewer(authorization))
        images.sweep()  # sus imágenes se van con ella
        return {"member": None}

    # ---- Mis votos y el voto oculto (docs/VOTO_OCULTO.md) ----

    @app.get("/jury-room/account/replies")
    def answers(lang: str | None = None, authorization: str | None = Auth) -> dict:
        """Lo que le contestaron a quien pregunta, para el aviso dentro del sitio."""
        return {"answers": [with_topic(a, lang) for a in forum.answers_to(viewer(authorization))]}

    @app.get("/jury-room/account/votes")
    def own_votes(limit: int = MY_VOTES_MAX, lang: str | None = None, authorization: str | None = Auth) -> dict:
        """Los rankings donde quien pregunta tiene votos vigentes esta temporada."""
        member = viewer(authorization)
        address = forum._require(member)["address"]
        out = tr.localize(store.wallet_topics(address, forum.chain, limit), lang)
        missions.mark_reads(member, out["topics"])  # cuáles ya leyó en el ledger
        week = missions.follows.mark(member, out["topics"])  # en cuáles ya cuenta esta semana
        return {**out, "week": week, "sanction": sanctions.status_of(address)}

    @app.get("/jury-room/account/votes/{topic}")
    def own_status(topic: str, authorization: str | None = Auth) -> dict:
        """Cómo va quien pregunta en un ranking, esté oculto o no su voto."""
        return store.wallet_status(owner(authorization), topic, forum.chain)

    @app.get("/jury-room/account/payments/{tx_hash}")
    def own_payment(tx_hash: str, authorization: str | None = Auth) -> dict:
        """El veredicto de un pago de voto de quien pregunta. El de otra wallet no se dice."""
        verdict = store.own_verdict(owner(authorization), tx_hash[:128], forum.chain)
        if verdict is None:
            return {"found": False}
        return {"found": True, **(verdict or {"private": True})}

    # ---- Las misiones (missions.py, docs/MISIONES.md) ----

    @app.get("/missions")
    def mission_rules() -> dict:
        """Las piezas y cuánto pide cada etapa. No dice nada de nadie."""
        return missions.public_rules()

    @app.get("/jury-room/account/missions")
    def own_missions(lang: str | None = None, authorization: str | None = Auth) -> dict:
        """La estantería de quien pregunta. Solo la ve su dueño: con ella se
        podría saber en qué votó."""
        return tr.localize(missions.shelf(viewer(authorization)), lang)

    @app.get("/jury-room/account/ledger-reads")
    def ledger_choices(tx: str = Query(max_length=128), authorization: str | None = Auth) -> dict:
        """Entre qué números elige el fan el del ledger de un voto suyo."""
        return missions.ledger_choices(viewer(authorization), tx)

    @app.post("/jury-room/account/ledger-reads")
    def read_on_the_ledger(body: LedgerRead, authorization: str | None = Auth) -> dict:
        """El fan leyó un voto suyo en el explorador y elige su número de ledger."""
        return missions.read_vote(viewer(authorization), body.tx, body.ledger)

    # ---- El toque "Sigo con…" (follows.py, docs/SEGUIR_UN_TEMA.md): solo de su dueño ----

    @app.get("/jury-room/account/follows")
    def followed_topic(topic: str = Query(max_length=64), lang: str | None = None,
                       authorization: str | None = Auth) -> dict:
        """La tarjeta de un tema: su favorito, si la semana ya cuenta y qué cambió ahí."""
        return tr.localize(missions.follows.state(viewer(authorization), topic), lang)

    @app.post("/jury-room/account/follows")
    def follow_topic(body: FollowTopic, lang: str | None = None, authorization: str | None = Auth) -> dict:
        """El fan dice que sigue con su favorito. No se firma, no cuesta y no es un voto."""
        out = missions.follow(viewer(authorization), body.topic)
        if out["added"]:
            # Un toque guardado puede sumar una semana en el ranking de fans, que es público
            # (decisión del 28 de diciembre de 2026): su tabla guardada se descarta. Se guardan a
            # lo más tres por semana y fan; el toque que no guarda nada no descarta nada (hallazgo A3).
            written["version"] += 1
        return tr.localize(out, lang)

    # ---- El sorteo de piezas únicas (draws.py, docs/SORTEO.md) ----
    # Apagado, `/draws` dice `enabled: false` y nada más. Todo lo que se enseña aquí
    # ya es público en la red: qué wallet entró, con cuántas semanas y cuántos
    # boletos. Nunca en qué temas ni por quién votó.

    @app.get("/draws")
    def draw_overview(lang: str | None = None) -> dict:
        """Las reglas, los sorteos abiertos, los que esperan su ledger y los últimos."""
        return tr.localize(draws.overview(), lang)

    @app.get("/draws/{draw}")
    def draw_detail(draw: str, lang: str | None = None) -> dict:
        """Un sorteo con su lista, para que cualquiera repita la cuenta."""
        found = draws.detail(draw)
        if found is None:
            raise HTTPException(status_code=404, detail="That draw doesn't exist")
        return tr.localize(found, lang)

    @app.get("/jury-room/account/draws")
    def own_draws(lang: str | None = None, authorization: str | None = Auth) -> dict:
        """Lo de quien pregunta: sus semanas, sus boletos, a qué sorteos entró o
        puede entrar, y sus Treasures."""
        return tr.localize(draws.mine(viewer(authorization)), lang)

    # ---- El ranking de fans (fans.py, docs/RANKING_DE_FANS.md) ----

    @app.get("/fans")
    def fan_ranking(by: By = "overall", period: Period = "season") -> dict:
        """Quienes quisieron salir, con su apodo y sus puntos. Nadie con los votos ocultos."""
        return public(fan_board, by, period)

    def fan_board(by: By, period: Period) -> dict:
        board = fans.board(by, period)
        listed = [r["address"] for r in board["rows"]]
        photos, pages = images.avatars(listed), profiles.codes(listed)
        return {**board, "rows": [{**r, "photo": photos.get(r["address"]),
                                   # Su página pública, si la abrió.
                                   **({"profile": pages[r["address"]]} if r["address"] in pages else {})} for r in board["rows"]]}

    @app.get("/jury-room/account/fan-ranking")
    def own_fan_place(period: Period = "season", lang: str | None = None, authorization: str | None = Auth) -> dict:
        """Los puntos y el lugar de quien pregunta, haya entrado al ranking o no. Solo suyo."""
        return tr.localize(fans.mine(viewer(authorization), period), lang)

    @app.post("/jury-room/account/fan-ranking")
    def join_fan_ranking(body: FanRankingChoice, authorization: str | None = Auth) -> dict:
        return {"member": fans.show(viewer(authorization), body.show)}

    @app.post("/jury-room/account/votes-hidden")
    def hide_votes(body: HideVotes, authorization: str | None = Auth) -> dict:
        return {"member": forum.set_votes_hidden(viewer(authorization), body.hidden)}

    # ---- El perfil público y los retos (profiles.py, challenges.py, docs/RETOS_Y_PERFIL.md) ----
    # Apagado, todas dicen 404. Ninguna contesta con la dirección de nadie: solo el equipo la
    # ve, para poder atender un aviso.

    def faces(people: list[dict], member: dict | None = None) -> None:
        """Cambia la dirección por la foto. Va en el mismo objeto que se contesta."""
        photos = images.avatars([p["address"] for p in people])
        for p in people:
            address = p.pop("address")
            p["photo"] = photos.get(address)
            if member is not None and forum._is_mod(member):
                p["wallet"] = address

    @app.get("/jury-room/profiles/{code}")
    def fan_profile(code: str, lang: str | None = None, authorization: str | None = Auth) -> dict:
        """La página de un fan. Con sesión, la estantería enseña lo que quien mira ya alcanzó."""
        member = viewer(authorization)
        out = profiles.read(code, member)
        faces([out], member)
        return tr.localize(out, lang)

    @app.get("/jury-room/account/profile")
    def own_profile(authorization: str | None = Auth) -> dict:
        return profiles.mine(viewer(authorization))

    @app.post("/jury-room/account/profile")
    def choose_profile(body: ProfileChoice, authorization: str | None = Auth) -> dict:
        member = viewer(authorization)
        if body.part is not None:
            return profiles.show(member, body.part, body.on)
        if body.open is None:
            raise ForumError(422, "bad_data", "Say what you want to change")
        return profiles.open(member) if body.open else profiles.close(member)

    @app.get("/jury-room/account/challenges")
    def own_challenges(lang: str | None = None, authorization: str | None = Auth) -> dict:
        """Los retos de quien pregunta y lo que le contestaron. Solo suyo."""
        out = fan_challenges.mine(viewer(authorization))
        faces([a for c in out["challenges"] for a in c["answers"]])
        return tr.localize(out, lang)

    @app.post("/jury-room/account/challenges")
    def new_challenge(body: NewChallenge, lang: str | None = None, authorization: str | None = Auth) -> dict:
        return tr.localize(fan_challenges.create(viewer(authorization), body.topic, body.show_anyway), lang)

    @app.delete("/jury-room/account/challenges/{code}")
    def cancel_challenge(code: str, authorization: str | None = Auth) -> dict:
        fan_challenges.cancel(viewer(authorization), code)
        return {"ok": True}

    @app.get("/jury-room/challenges/{code}")
    def read_challenge(code: str, lang: str | None = None, authorization: str | None = Auth) -> dict:
        out = fan_challenges.read(code, viewer(authorization))
        faces([out])
        return tr.localize(out, lang)

    @app.post("/jury-room/challenges/{code}/answer")
    def answer_challenge(code: str, body: ChallengeAnswer, lang: str | None = None, authorization: str | None = Auth) -> dict:
        out = fan_challenges.answer(viewer(authorization), code, body.show_anyway)
        faces([out])
        return tr.localize(out, lang)

    @app.delete("/jury-room/challenges/{code}/answer")
    def take_answer_back(code: str, authorization: str | None = Auth) -> dict:
        fan_challenges.take_back(viewer(authorization), code)
        return {"ok": True}

    # ---- La cinta de cada fan (docs/CINTA.md): solo de su dueño, nunca un voto ----

    @app.get("/jury-room/account/ribbons/{topic}")
    def own_ribbon(topic: str, authorization: str | None = Auth) -> dict:
        return ribbons.get(viewer(authorization), topic)

    @app.post("/jury-room/account/ribbons/{topic}")
    def save_ribbon(topic: str, body: RibbonOrder, authorization: str | None = Auth) -> dict:
        return ribbons.save(viewer(authorization), topic, body.order)

    @app.delete("/jury-room/account/ribbons/{topic}")
    def delete_ribbon(topic: str, authorization: str | None = Auth) -> dict:
        return ribbons.delete(viewer(authorization), topic)

    # ---- Los votos de práctica (practice.py, docs/PRACTICA.md): solo de su dueño, nunca un voto ----

    @app.get("/jury-room/account/practice")
    def own_practice(lang: str | None = None, authorization: str | None = Auth) -> dict:
        return tr.localize(practice_votes.votes(viewer(authorization)), lang)

    @app.post("/jury-room/account/practice")
    def save_practice(body: PracticeVote, lang: str | None = None, authorization: str | None = Auth) -> dict:
        return tr.localize(practice_votes.save(viewer(authorization), body.topic, body.candidate), lang)

    @app.delete("/jury-room/account/practice/{topic}")
    def delete_practice(topic: str, lang: str | None = None, authorization: str | None = Auth) -> dict:
        return tr.localize(practice_votes.delete(viewer(authorization), topic), lang)

    @app.post("/jury-room/account/payment-permit")
    def payment_permit(body: Address, authorization: str | None = Auth) -> dict:
        return forum.payment_permit(viewer(authorization), body.address)

    @app.post("/jury-room/moderation/nickname")
    def reset_nickname(body: NicknameReset, authorization: str | None = Auth) -> dict:
        return forum.reset_nickname(viewer(authorization), body.address, body.reason)

    @app.get("/identities")
    def identities(wallets: str = "") -> dict:
        """El apodo de varias wallets, separadas por comas. Es público."""
        return {"identities": public(cards_of, tuple(dict.fromkeys(wallets[:3000].split(","))))}

    def cards_of(wallets: tuple[str, ...]) -> dict:
        people = forum.identities(list(wallets))
        for address, url in images.avatars(list(people)).items():
            people[address]["photo"] = url
        for address, code in profiles.codes(list(people)).items():
            people[address]["profile"] = code
        return people

    @app.post("/jury-room/sign-in/practice")
    def practice(body: Address) -> dict:
        return forum.practice_login(body.address)

    @app.get("/jury-room/config")
    def forum_config() -> dict:
        return {"practice_login": forum.practice_login_enabled, "rules": asdict(forum.rules),
                "translation": tr.enabled,
                "project_account": forum.project_account,
                "report_reasons": list(REPORT_REASONS)}

    @app.post("/jury-room/sign-out")
    def sign_out(authorization: str | None = Auth) -> dict:
        forum.logout(token(authorization))
        return {"ok": True}

    @app.get("/jury-room/me")
    def me(authorization: str | None = Auth) -> dict:
        member = viewer(authorization)
        # `account`: qué sabe hacer este servidor con las cuentas. La web lo usa
        # para seguir funcionando con un lector que todavía no lo trae.
        rules = {**forum.account_rules(), "images": images.offer(member), "server_requests": wallet_requests.enabled,
                 "vote_sign_in": wallet_requests.vote_sign_in, "vote_art": wallet_requests.has_art(member)}
        # Qué está encendido en este servidor.
        on = {"quick_report": quick_reports.enabled, "assistant": assistant.enabled, "draws": draws.enabled,
              # Con una lista de wallets, solo a ellas se les ofrece (docs/RETOS_Y_PERFIL.md).
              "social": profiles.social.wants(member and member["address"]),
              "practice_votes": practice_votes.wants(member and member["address"]),
              "clean_count": clean_cases.enabled, "league": league.enabled,
              # Si se puede entrar con otra wallet: se sabe antes de que nadie entre. Apagado no se dice nada.
              **({"other_wallets": signed_votes.offered} if signed_votes.offered else {})}
        if member is None:
            return {"member": None, "account": rules, **on}
        # Su advertencia (o expulsión) por fingir ser muchos, si la tiene.
        return {"member": {**forum.me(member), "sanction": sanctions.mine(member["address"]),
                           "photo": images.photo(member)}, "account": rules, **on}

    @app.get("/jury-room/threads")
    def threads(kind: str | None = None, galaxy: str | None = None, topic: str | None = None,
                before: int | None = None, limit: int = 30, lang: str | None = None,
                sort: str = "active", offset: int = 0, comments: bool = False, waiting: bool = False,
                authorization: str | None = Auth) -> list[dict]:
        return [with_topic(t, lang) for t in anyones(
            forum.threads, authorization=authorization, kind=kind, galaxy=galaxy, topic=topic, limit=limit,
            before_id=before, sort=sort, offset=offset, comments=comments, waiting=waiting)]

    @app.get("/jury-room/threads/{thread_id}/card")
    def shared_thread(thread_id: int, lang: str | None = None) -> dict:
        """Lo que enseña el enlace de un hilo al compartirlo. Lo pide el servidor de la web."""
        return with_topic(public(forum.shared_thread, thread_id), lang)

    @app.get("/jury-room/threads/{thread_id}")
    def thread(thread_id: int, lang: str | None = None, authorization: str | None = Auth) -> dict:
        found_ = anyones(forum.thread, thread_id, authorization=authorization)
        with_images(found_["posts"], authorization)
        duel = public(duels.of_thread, thread_id)
        return {**with_topic(found_, lang), **({"duel": duel_out(duel, lang)} if duel else {})}

    # ---- El duelo de la semana (duels.py; docs/FORO_Y_CICLO.md, sección 12) ----

    @app.get("/jury-room/duel")
    def duel(lang: str | None = None) -> dict:
        return {k: duel_out(v, lang) for k, v in public(duels.board).items()}

    @app.get("/jury-room/moderation/duels")
    def planned_duels(lang: str | None = None, authorization: str | None = Auth) -> list[dict]:
        return [duel_out(d, lang) for d in duels.planned(viewer(authorization))]

    @app.post("/jury-room/moderation/duels")
    def plan_duel(body: NewDuel, authorization: str | None = Auth) -> dict:
        return duels.plan(viewer(authorization), body.topic, body.left, body.right,
                          body.title, body.body, body.opens_at, body.lang)

    @app.post("/jury-room/moderation/duels/{duel_id}/cancel")
    def cancel_duel(duel_id: int, body: CallOff, authorization: str | None = Auth) -> dict:
        duels.cancel(viewer(authorization), duel_id, body.reason)
        return {"cancelled": True}

    @app.post("/jury-room/threads")
    def new_thread(body: NewThread, authorization: str | None = Auth) -> dict:
        member = viewer(authorization)
        proposal = body.kind == "topic_proposal"
        checked = assistant.before_publishing(member, "topic", body.title, body.body) if proposal else None
        out = forum.create_thread(member, body.kind, body.title, body.body,
                                  body.topic, lang=body.lang, backs=body.backs, written=body.written)
        assistant.published(checked, out["id"], body.title, body.body)
        return out

    @app.post("/jury-room/threads/{thread_id}/posts")
    def new_post(thread_id: int, body: NewPost, authorization: str | None = Auth) -> dict:
        return forum.reply(viewer(authorization), thread_id, body.body, lang=body.lang,
                           reply_to=body.reply_to, backs=body.backs, written=body.written)

    @app.delete("/jury-room/posts/{post_id}")
    def delete_post(post_id: int, authorization: str | None = Auth) -> dict:
        forum.delete_own_post(viewer(authorization), post_id)
        images.sweep()  # su imagen se borra con él
        return {"ok": True}

    @app.post("/jury-room/posts/{post_id}/reactions")
    def react(post_id: int, body: Reaction, authorization: str | None = Auth) -> dict:
        return forum.react(viewer(authorization), post_id, body.kind, body.on)

    @app.post("/jury-room/reports")
    def report(body: NewReport, authorization: str | None = Auth) -> dict:
        return forum.report(viewer(authorization), body.target_kind, body.target_id, body.reason, body.note)

    # ---- El reporte de un toque (docs/REPORTE_RAPIDO.md): una señal, no pide wallet ----

    @app.post("/jury-room/quick-reports")
    def quick_report(body: QuickReport, authorization: str | None = Auth,
                     x_vr_visitante: str | None = Header(default=None)) -> dict:
        # Como en el contacto: de la dirección solo queda una huella diaria, y
        # con la cuenta abierta ni eso.
        return quick_reports.send(viewer(authorization), body.kind, body.id, topic=body.topic, candidate=body.candidate,
                                  page=body.page, lang=body.lang,
                                  visitor=(x_vr_visitante or "")[:64] or None)

    @app.get("/jury-room/moderation/signals")
    def signals(authorization: str | None = Auth) -> dict:
        return quick_reports.overview(viewer(authorization))

    @app.post("/jury-room/moderation/signals/review")
    def review_signals(body: SignalReview, authorization: str | None = Auth) -> dict:
        return quick_reports.review(viewer(authorization), body.kind, body.id)

    # ---- El asistente de propuestas (docs/ASISTENTE.md): orienta, no decide ----

    @app.post("/jury-room/proposal-checks")
    def check_proposal(body: ProposalCheck, authorization: str | None = Auth) -> dict:
        return assistant.check(viewer(authorization), body.kind, body.title, body.text, body.topic,
                               lang=body.lang)

    @app.get("/jury-room/proposal-checks")
    def own_proposals(authorization: str | None = Auth) -> list[dict]:
        return assistant.mine(viewer(authorization))

    @app.post("/jury-room/proposal-checks/{check_id}/person")
    def ask_person(check_id: int, authorization: str | None = Auth) -> dict:
        return assistant.ask_person(viewer(authorization), check_id)

    @app.get("/jury-room/moderation/proposal-checks")
    def proposal_tray(authorization: str | None = Auth) -> dict:
        return assistant.tray(viewer(authorization))

    @app.post("/jury-room/moderation/proposal-checks/{check_id}")
    def decide_proposal(check_id: int, body: ProposalDecision, authorization: str | None = Auth) -> dict:
        return assistant.decide(viewer(authorization), check_id, body.decision, body.reason)

    @app.get("/jury-room/moderation/queue")
    def queue(authorization: str | None = Auth) -> list[dict]:
        return forum.queue(viewer(authorization))

    @app.post("/jury-room/moderation")
    def moderate(body: Moderation, authorization: str | None = Auth) -> dict:
        out = forum.moderate(viewer(authorization), body.target_kind, body.target_id, body.action, body.reason,
                             category=body.category)
        if body.action == "remove":
            images.sweep()  # y la imagen del mensaje retirado
        return out

    @app.get("/jury-room/moderation/log")
    def mod_log(before: int | None = None, limit: int = 50, authorization: str | None = Auth) -> list[dict]:
        return forum.log(limit, before, viewer(authorization))

    @app.get("/jury-room/team")
    def team() -> list[dict]:
        return forum.members(None)

    @app.post("/jury-room/team")
    def set_role(body: RoleChange, authorization: str | None = Auth) -> dict:
        return forum.set_role(viewer(authorization), body.address, body.role, body.reason)

    @app.post("/jury-room/timeouts")
    def mute(body: Mute, authorization: str | None = Auth) -> dict:
        return forum.mute(viewer(authorization), body.address, body.until, body.reason)

    # ---- Sanciones por fingir ser muchos (sanciones.py, docs/SANCIONES.md) ----

    @app.get("/jury-room/sanctions")
    def sanctions_overview(authorization: str | None = Auth) -> dict:
        return sanctions.overview(viewer(authorization))

    @app.post("/jury-room/sanctions")
    def sanction(body: SanctionAction, authorization: str | None = Auth) -> dict:
        actor = viewer(authorization)
        if body.action == "warn":
            return sanctions.warn(actor, body.addresses, body.reason, body.case)
        if body.action == "ban":
            return sanctions.ban(actor, body.addresses, body.reason, body.case, body.funder,
                                 require_warning=not body.skip_warning)
        if len(body.addresses) != 1 and not clean_cases.enabled:
            raise ForumError(422, "one_wallet", "Lift one wallet at a time")
        return sanctions.lift(actor, body.addresses, body.reason)

    @app.post("/jury-room/sanctions/funders")
    def refresh_funders(authorization: str | None = Auth) -> dict:
        return sanctions.refresh_funders(viewer(authorization))

    @app.post("/jury-room/sanctions/blacklist/remove")
    def unlist_funder(body: BlacklistChange, authorization: str | None = Auth) -> dict:
        return sanctions.unlist(viewer(authorization), body.funder, body.reason)

    # ---- Clean Count (clean_cases.py, clean_signals.py, docs/CLEAN_COUNT.md) ----

    @app.get("/clean-count")
    def clean_count(lang: str | None = None) -> dict:
        return tr.localize(clean_cases.board(), lang)

    @app.get("/clean-count/{case_id}")
    def clean_case(case_id: int, lang: str | None = None) -> dict:
        return tr.localize(clean_cases.case(case_id), lang)

    @app.post("/jury-room/sanctions/cases/{case_id}")
    def decide_case(case_id: int, body: CaseDecision, authorization: str | None = Auth) -> dict:
        return sanctions.decide(viewer(authorization), case_id, body.action, body.reason, body.trick)

    @app.get("/jury-room/account/standing")
    def own_standing(lang: str | None = None, authorization: str | None = Auth) -> dict:
        member = viewer(authorization)
        return tr.localize(clean_signals.standing(member, sanctions.mine(member["address"]) if member else None), lang)

    @app.post("/jury-room/clean-signals")
    def send_clean_signal(body: CleanSignal, authorization: str | None = Auth) -> dict:
        return clean_signals.send(viewer(authorization), body.topic, body.kind)

    @app.get("/jury-room/moderation/clean-signals")
    def clean_signal_tray(lang: str | None = None, authorization: str | None = Auth) -> dict:
        return tr.localize(clean_signals.overview(viewer(authorization)), lang)

    @app.post("/jury-room/moderation/clean-signals")
    def answer_clean_signals(body: CleanAnswer, authorization: str | None = Auth) -> dict:
        return clean_signals.not_proven(viewer(authorization), body.topic)

    # ---- La liga de agentes (league.py, docs/LIGA_DE_AGENTES.md) ----
    # Apagada, `/league` dice `enabled: false` y nada más. Antes del voto 25 de un tema,
    # ninguna de estas respuestas dice por quién votó un agente, salvo a su dueño.

    @app.get("/league")
    def league_board(lang: str | None = None) -> dict:
        return tr.localize(league.board(), lang)

    @app.get("/league/ballot")
    def league_ballot(lang: str | None = None) -> dict:
        """Los temas y sus candidatos con los nombres cortos que lleva la nota de un voto."""
        return tr.localize(league.ballot(), lang)

    @app.get("/league/topics/{topic}")
    def league_topic(topic: str, lang: str | None = None) -> dict:
        return tr.localize(league.topic(topic), lang)

    @app.get("/league/agents/{agent_id}")
    def league_agent(agent_id: int, lang: str | None = None) -> dict:
        return tr.localize(league.agent(agent_id), lang)

    @app.get("/jury-room/account/agent")
    def own_agent(lang: str | None = None, authorization: str | None = Auth) -> dict:
        return tr.localize(league.mine(viewer(authorization)), lang)

    @app.post("/jury-room/account/agent/challenge")
    def agent_challenge(body: Address, site: str | None = Site, authorization: str | None = Auth) -> dict:
        return league.challenge(viewer(authorization), body.address, host=site)

    @app.post("/jury-room/account/agent")
    def join_league(body: NewAgent, authorization: str | None = Auth) -> dict:
        return league.join(viewer(authorization), **body.model_dump())

    @app.post("/jury-room/account/agent/text")
    def edit_agent(body: AgentText, authorization: str | None = Auth) -> dict:
        return league.edit(viewer(authorization), **body.model_dump())

    @app.post("/jury-room/account/agent/withdraw")
    def withdraw_agent(authorization: str | None = Auth) -> dict:
        return league.withdraw(viewer(authorization))

    @app.post("/jury-room/league/agents/{agent_id}/report")
    def report_agent(agent_id: int, body: AgentReport, authorization: str | None = Auth) -> dict:
        return league.report(viewer(authorization), agent_id, body.reason)

    @app.get("/jury-room/league/team")
    def league_team(authorization: str | None = Auth) -> dict:
        return league.team(viewer(authorization))

    @app.post("/jury-room/league/team/open")
    def open_league(authorization: str | None = Auth) -> dict:
        return league.open(viewer(authorization))

    @app.post("/jury-room/league/team/invitations")
    def invite_owners(body: Invitations, authorization: str | None = Auth) -> dict:
        return league.invite(viewer(authorization), body.count)

    @app.post("/jury-room/league/team/invitations/{invitation_id}/revoke")
    def revoke_invitation(invitation_id: int, authorization: str | None = Auth) -> dict:
        return league.revoke(viewer(authorization), invitation_id)

    @app.post("/jury-room/league/team/agents/{agent_id}")
    def moderate_agent(agent_id: int, body: AgentAction, authorization: str | None = Auth) -> dict:
        return league.act(viewer(authorization), agent_id, body.action, body.reason)

    @app.post("/jury-room/league/team/origins")
    def read_origins(authorization: str | None = Auth) -> dict:
        return league.refresh_origins(viewer(authorization))

    # ---- Comentarios en cada ranking (docs/COMENTARIOS.md) ----

    @app.get("/jury-room/topics/{topic}/comments")
    def comments(topic: str, before: int | None = None, limit: int = 20, include: int | None = None,
                 lang: str | None = None, authorization: str | None = Auth) -> dict:
        page = anyones(forum.comments, topic, authorization=authorization, limit=limit, before_id=before, include=include)
        with_images(page["comments"], authorization)
        return with_topic(page, lang)

    @app.post("/jury-room/topics/{topic}/comments")
    def new_comment(topic: str, body: NewComment, authorization: str | None = Auth) -> dict:
        return forum.comment(viewer(authorization), topic, body.body, lang=body.lang,
                             reply_to=body.reply_to, backs=body.backs, written=body.written)

    @app.get("/jury-room/topics/{topic}/defenses")
    def best_defenses(topic: str) -> dict:
        """La mejor defensa de cada candidato, para ponerla junto a él."""
        return {"defenses": public(forum.best_defenses, topic)}

    @app.get("/jury-room/comments/{post_id}")
    def shared_comment(post_id: int, lang: str | None = None) -> dict:
        """Un comentario público, para su página de compartir y su imagen."""
        return with_topic(public(forum.shared_comment, post_id), lang)

    # ---- Ciclo de vida de un ranking ----

    @app.get("/jury-room/topics/{topic}/cycle")
    def cycle(topic: str, authorization: str | None = Auth) -> dict:
        return anyones(forum.cycle, topic, authorization=authorization)

    @app.post("/jury-room/topics")
    def new_topic(body: NewTopic, authorization: str | None = Auth) -> dict:
        return forum.create_topic(viewer(authorization), body.category, body.slug, body.title,
                                  body.description, body.category_name, body.galaxy, body.galaxy_name,
                                  body.opens_at, lang=body.lang)

    @app.post("/jury-room/topics/{topic}/rounds")
    def new_round(topic: str, body: NewRound, authorization: str | None = Auth) -> dict:
        return forum.open_round(viewer(authorization), topic, body.opens_at)

    @app.post("/jury-room/topics/{topic}/proposals")
    def propose(topic: str, body: NewProposal, authorization: str | None = Auth) -> dict:
        member = viewer(authorization)
        checked = assistant.before_publishing(member, "candidate", body.name, body.description, topic)
        out = forum.propose(member, topic, body.name, body.description, lang=body.lang, written=body.written)
        assistant.published(checked, out["thread_id"], body.name, body.description)
        return out

    @app.post("/jury-room/proposals/{proposal_id}/support")
    def support(proposal_id: int, body: Support, authorization: str | None = Auth) -> dict:
        return forum.support(viewer(authorization), proposal_id, body.on)

    @app.post("/jury-room/proposals/{proposal_id}/withdraw")
    def withdraw(proposal_id: int, authorization: str | None = Auth) -> dict:
        return forum.withdraw(viewer(authorization), proposal_id)

    @app.post("/jury-room/proposals/{proposal_id}/decision")
    def decide(proposal_id: int, body: Decision, authorization: str | None = Auth) -> dict:
        return forum.decide(viewer(authorization), proposal_id, body.decision, body.reason,
                            body.slug, body.merge_into)

    @app.post("/jury-room/topics/{topic}/rounds/close")
    def close_round(topic: str, authorization: str | None = Auth) -> dict:
        return forum.close_round(viewer(authorization), topic)

    @app.post("/jury-room/topics/{topic}/rounds/{number}/fingerprint")
    def anchor(topic: str, number: int, body: Anchor,
               authorization: str | None = Auth) -> dict:
        return forum.anchor(viewer(authorization), topic, number, body.tx_hash)

    # ================= Traducciones =================
    # Vive bajo /foro para llegar por el puente de la web, que pone el límite
    # por visitante. Traducir un mensaje no pide wallet; revisar el catálogo
    # es del staff.

    @app.post("/jury-room/translate")
    def translate(body: TranslateRequest, x_vr_visitante: str | None = Header(default=None)) -> dict:
        return tr.forum(body.target_kind, body.target_id, body.lang, visitor=(x_vr_visitante or "")[:64] or None)

    @app.get("/jury-room/translations")
    def review(lang: str, status: str | None = None, authorization: str | None = Auth) -> dict:
        return {**tr.review_list(viewer(authorization), lang, status), "usage": tr.usage(viewer(authorization))}

    @app.post("/jury-room/translations")
    def save_translation(body: CatalogTranslation, authorization: str | None = Auth) -> dict:
        return tr.save(viewer(authorization), body.source, body.lang, body.text, body.reviewed)

    # ================= Contacto =================
    # Vive bajo /foro para llegar por el mismo puente de la web, que solo
    # acepta escrituras desde el propio sitio. Enviar no pide wallet; la
    # bandeja es solo del admin.

    @app.get("/jury-room/contact/ticket")
    def contact_ticket() -> dict:
        return {**contact.ticket(), "reasons": list(CONTACT_REASONS)}

    @app.post("/jury-room/contact")
    def contact_send(body: NewContact, after: BackgroundTasks, authorization: str | None = Auth,
                     x_vr_visitante: str | None = Header(default=None)) -> dict:
        # Lo que manda quien administra es una prueba. Lo dice su sesión: el formulario no puede.
        member = viewer(authorization)
        # El puente de la web dice desde dónde escribe la persona; aquí solo
        # se guarda una huella diaria, nunca la dirección.
        sent = contact.send(
            ticket=body.ticket, reason=body.reason, name=body.name, email=body.email, body=body.body,
            confirmed=body.confirmed, content_ref=body.content_ref, lang=body.lang, trap=body.website,
            visitor=(x_vr_visitante or "")[:64] or None, test=member is not None and member["role"] == "admin",
        )
        if contact_notice is not None:
            # Con el mensaje ya guardado y después de contestar: la persona no espera al correo.
            after.add_task(contact_notice.send, **sent)
        return sent

    @app.get("/jury-room/contact/inbox")
    def contact_inbox(status: str | None = None, before: int | None = None, limit: int = 30,
                      authorization: str | None = Auth) -> dict:
        return contact.inbox(viewer(authorization), status, before, limit)

    @app.post("/jury-room/contact/inbox/{message_id}")
    def contact_status(message_id: int, body: ContactStatus, authorization: str | None = Auth) -> dict:
        return contact.set_status(viewer(authorization), message_id, body.status)

    # ================= Medición (docs/MEDICION.md) =================
    # La web solo envía después de que la persona dice que sí. Aquí no llega
    # la dirección de nadie: el puente la usa solo para el freno por visitante.

    @app.post("/jury-room/measure")
    def measure_record(body: MeasureBatch) -> dict:
        return measure.record(visitor=body.visitor, events=[e.model_dump() for e in body.events],
                              lang=body.lang, cohort=body.cohort)

    @app.post("/jury-room/measure/forget")
    def measure_forget(body: MeasureForget) -> dict:
        return measure.forget(visitor=body.visitor)

    @app.get("/jury-room/measure/summary")
    def measure_summary(days: int = 30, authorization: str | None = Auth) -> dict:
        return measure.summary(viewer(authorization), days)

    return app
