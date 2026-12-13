"""API HTTP de solo lectura para la interfaz."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import Settings
from .cost import vote_cost_drops
from .store import Store


def create_app(store: Store | None = None) -> FastAPI:
    settings = Settings.from_env()
    store = store or Store(settings.db_path, settings.cost_unit_drops)
    app = FastAPI(title="voteRanking indexer")
    app.add_middleware(
        CORSMiddleware, allow_origins=["*"], allow_methods=["GET"], allow_headers=["*"]
    )

    @app.get("/health")
    def health() -> dict:
        return {"ok": True, "cursors": store.cursors()}

    @app.get("/config")
    def config() -> dict:
        return {
            "project_account": settings.project_account,
            "cost_unit_drops": settings.cost_unit_drops,
            "chains": list(settings.chains),
        }

    @app.get("/rankings")
    def rankings() -> list[dict]:
        return store.rankings()

    @app.get("/rankings/{community}/{ranking}")
    def ranking(community: str, ranking: str) -> list[dict]:
        return store.ranking(community, ranking)

    @app.get("/rankings/{community}/{ranking}/wallet/{wallet}")
    def wallet(
        community: str, ranking: str, wallet: str, chain: str = "xrpl-testnet"
    ) -> dict:
        done = store.wallet_votes(wallet, community, ranking, chain)
        return {
            "votes": done,
            "next_cost_drops": vote_cost_drops(done + 1, settings.cost_unit_drops),
        }

    @app.get("/timeline")
    def timeline(limit: int = 200) -> list[dict]:
        return store.timeline(min(limit, 1000))

    return app
