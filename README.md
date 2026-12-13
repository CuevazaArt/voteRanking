# voteRanking

> Nombre provisional.

Una web para votar por el orden de las cosas en un ranking, pensada para los fans de esas cosas. Las comunidades postulan candidatos y los fans votan con wallets de **XRPL**; el primer voto es gratis y revotar cuesta drops de forma cuadrática.

- Diseño: [docs/DISENO.md](docs/DISENO.md)
- Interfaz (Next.js + ECharts + Xaman): [frontend/](frontend/)
- Lector de la cadena en Python (xrpl-py + FastAPI): [indexer/](indexer/)

## Arrancar en local

```bash
# 1. Lector y API (puerto 8000)
cd indexer && python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env && set -a && . ./.env && set +a
python -m voteranking_indexer sync &   # lee los votos de la Testnet
python -m voteranking_indexer api

# 2. Interfaz (puerto 3000)
cd frontend && npm install
cp .env.example .env.local
npm run dev
```

Sin el lector corriendo, la interfaz muestra datos de ejemplo.

## Estado

Primera versión de prueba sobre la **Testnet** de XRPL. La economía se diseña poco a poco.
