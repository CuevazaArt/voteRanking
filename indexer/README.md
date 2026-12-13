# Lector de la cadena (indexer)

Servicio en Python que lee los pagos con memo que llegan a la cuenta del proyecto en XRPL, los convierte en votos y sirve los rankings por HTTP.

```bash
cd indexer
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env   # pon la dirección de tu cuenta de Testnet
set -a && . ./.env && set +a

python -m voteranking_indexer serve  # lee la cadena y sirve la API en http://localhost:8000
# o por separado: "sync" (solo lee) y "api" (solo responde)
pytest
```

Para una cuenta de prueba con XRP de Testnet usa el faucet oficial de XRPL.
