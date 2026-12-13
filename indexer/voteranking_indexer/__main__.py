"""Uso:
    python -m voteranking_indexer sync    # lee la cadena sin parar
    python -m voteranking_indexer api     # sirve la API
    python -m voteranking_indexer serve   # las dos cosas en un solo proceso (Render)

La API escucha en el puerto de la variable PORT (8000 si no existe).
"""

import logging
import os
import sys
import threading

from .config import Settings

log = logging.getLogger(__name__)


def port() -> int:
    return int(os.environ.get("PORT", "8000"))


def serve_api() -> None:
    import uvicorn

    from .api import create_app

    uvicorn.run(create_app(), host="0.0.0.0", port=port())


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    command = sys.argv[1] if len(sys.argv) > 1 else "sync"
    if command == "sync":
        from .ingest import run_forever

        run_forever(Settings.from_env())
    elif command == "api":
        serve_api()
    elif command == "serve":
        from .ingest import run_forever

        settings = Settings.from_env()
        settings.adapters()  # falla aquí, antes de abrir la API, si falta configuración
        if settings.database_url:
            log.info(
                "DATABASE_URL está puesta, pero el lector sigue usando SQLite "
                "hasta el hito 1 (ver docs/PLAN_ALPHA.md)."
            )
        threading.Thread(
            target=run_forever, args=(settings,), name="lector", daemon=True
        ).start()
        serve_api()
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
