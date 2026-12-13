"""Uso:
    python -m voteranking_indexer sync   # lee la cadena sin parar
    python -m voteranking_indexer api    # sirve la API en el puerto 8000
"""

import logging
import sys

from .config import Settings


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    command = sys.argv[1] if len(sys.argv) > 1 else "sync"
    if command == "sync":
        from .ingest import run_forever

        run_forever(Settings.from_env())
    elif command == "api":
        import uvicorn

        from .api import create_app

        uvicorn.run(create_app(), host="0.0.0.0", port=8000)
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
