"""API HTTP de solo lectura para la interfaz."""

from __future__ import annotations

from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from . import paradigma
from .config import Settings
from .store import Store


def create_app(store: Store | None = None, settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_env()
    if store is None:
        from .db import open_pool

        store = Store(open_pool(settings.database_url), settings.rules(), settings.cursor_save_seconds)
    app = FastAPI(title="voteRanking indexer")
    app.add_middleware(
        CORSMiddleware, allow_origins=["*"], allow_methods=["GET"], allow_headers=["*"]
    )

    def found(value):
        if value is None:
            raise HTTPException(404, "Ese ranking no existe")
        return value

    @app.get("/health")
    def health() -> dict:
        # Sale de memoria a propósito: Render pregunta cada pocos segundos y
        # no debe despertar la base de datos.
        return {"ok": True, "cursors": store.cursors()}

    @app.get("/config")
    def config() -> dict:
        return {
            "project_account": settings.project_account,
            "cost_unit_drops": settings.cost_unit_drops,
            "move_cooldown_seconds": settings.move_cooldown_seconds,
            "chains": list(settings.chains),
            # El paradigma inicial de temporadas, espera y rondas. Provisional.
            "paradigm": paradigma.describe(settings.move_cooldown_seconds, settings.max_paid_votes),
        }

    @app.get("/rankings")
    def rankings() -> list[dict]:
        return store.rankings()

    @app.get("/rankings/{community}/{ranking}")
    def ranking(community: str, ranking: str, view: Literal["today", "alltime"] = "today",
                season: int | None = None) -> list[dict]:
        """`view=today`: la temporada que corre. `view=alltime`: el histórico."""
        return found(store.ranking(community, ranking, view, season))

    @app.get("/rankings/{community}/{ranking}/info")
    def info(community: str, ranking: str) -> dict:
        return found(store.ranking_info(community, ranking))

    @app.get("/rankings/{community}/{ranking}/history")
    def history(community: str, ranking: str, season: int | None = None) -> dict:
        return found(store.history(community, ranking, season))

    @app.get("/rankings/{community}/{ranking}/wallet/{wallet}")
    def wallet(
        community: str, ranking: str, wallet: str, chain: str = "xrpl-testnet"
    ) -> dict:
        return store.wallet_status(wallet, community, ranking, chain)

    @app.get("/votes/{chain}/{tx_hash}")
    def vote(chain: str, tx_hash: str) -> dict:
        """El veredicto de un pago de voto. `found: false` si el lector aún no lo lee."""
        verdict = store.vote_verdict(tx_hash[:128], chain[:64])
        return {"found": False} if verdict is None else {"found": True, **verdict}

    @app.get("/rankings/{community}/{ranking}/radar")
    def radar(community: str, ranking: str, view: Literal["today", "alltime"] = "today") -> dict:
        """Cada candidato en el ranking general y en sus dimensiones."""
        return found(store.radar(community, ranking, view))

    @app.get("/search")
    def search(q: str = "", limit: int = 20) -> dict:
        """Rankings, candidatos y nodos de la red que coinciden con `q`."""
        return store.search(q[:100], max(1, min(limit, 50)))

    @app.get("/trends")
    def trends(days: int = 7, limit: int = 6) -> dict:
        """Lo más votado de los últimos días, con podio y quién sube."""
        return store.trends(max(1, min(days, 90)), max(1, min(limit, 24)))

    @app.get("/timeline")
    def timeline(limit: int = 200) -> list[dict]:
        return store.timeline(max(1, min(limit, 1000)))

    @app.get("/network")
    def network() -> dict:
        return store.network()

    return app
