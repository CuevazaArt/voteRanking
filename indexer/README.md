# Lector de la cadena (indexer)

Servicio en Python que lee los pagos con memo que llegan a la cuenta del proyecto en XRPL, decide cuáles cuentan como votos y sirve los rankings por HTTP. Guarda todo en PostgreSQL. El modelo y las reglas están explicados en [docs/DATOS_EN_RED.md](../docs/DATOS_EN_RED.md).

## Arrancar en tu equipo

Necesitas un PostgreSQL. Dos formas sencillas:

- **Con Docker:** `docker run -d --name vr-postgres -e POSTGRES_PASSWORD=pruebas -e POSTGRES_DB=voteranking -p 5432:5432 postgres:18` y usa `postgresql://postgres:pruebas@localhost:5432/voteranking`.
- **Con Neon:** crea una rama (*branch*) de tu base para desarrollo y copia su cadena de conexión. No uses la rama principal para probar.

```bash
cd indexer
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env   # pon tu cuenta de Testnet y DATABASE_URL
set -a && . ./.env && set +a

python -m voteranking_indexer serve  # crea las tablas, lee la cadena y sirve la API en http://localhost:8000
```

Las versiones van fijadas: `requirements.txt` y `requirements-dev.txt` dicen qué se usa, y `requirements-constraints.txt` da la versión exacta de cada paquete, también de los que llegan de la mano de otros. Así lo que se publica es lo mismo que pasó las pruebas.

Otros comandos: `sync` (solo lee), `api` (solo responde), `migrate`, `seed`, `check` (revisa catálogos sin base, ver [docs/CATALOGOS.md](../docs/CATALOGOS.md)), `rebuild` y `resync` (ver [docs/DATOS_EN_RED.md](../docs/DATOS_EN_RED.md), sección 7).

Para una cuenta de prueba con XRP de Testnet usa el faucet oficial de XRPL.

## Pruebas

Las pruebas corren contra un PostgreSQL de verdad. Pon en `TEST_DATABASE_URL` una base vacía y aparte (con Docker puede ser la misma de arriba; con Neon, otra rama). Cada prueba crea su propio esquema y lo borra al terminar.

```bash
TEST_DATABASE_URL=postgresql://postgres:pruebas@localhost:5432/voteranking pytest
```

Sin `TEST_DATABASE_URL`, las pruebas que necesitan base se saltan. En GitHub corren todas.

**Dos atajos que conviene conocer** (`tests/conftest.py`). Casi todas las pruebas dan por abierta la cuenta de cada wallet y por contestada su edad (18 o más), para probar lo demás sin abrirlas una por una. La regla de que solo cuentan los votos de wallets con cuenta se prueba con cuentas de verdad en `tests/test_solo_con_cuenta.py`, con la marca `real_accounts`.

## Dónde está cada cosa

| Archivo | Qué hace |
|---|---|
| `voteranking_indexer/migrations/` | Las tablas, en SQL simple. Se aplican solas al arrancar. |
| `voteranking_indexer/engine.py` | Las reglas: qué voto cuenta, mover el gratis, posiciones, historia y fotos. |
| `voteranking_indexer/catalog.py` | La red, los rankings, sus miembros y temporadas. |
| `voteranking_indexer/store.py` | Guarda lo leído y responde las consultas de la API. |
| `voteranking_indexer/xaman_watch.py` | Los avisos de Xaman y cuándo mirar cada solicitud de firma ([docs/AVISOS_DE_XAMAN.md](../docs/AVISOS_DE_XAMAN.md)). |
| `voteranking_indexer/chains/` | Un adaptador por cadena; hoy XRPL. |
