"""Uso:
    python -m voteranking_indexer serve    # lee la cadena y sirve la API (Render); una base vacía
                                           # se llena sola con el catálogo fundador (carpeta fundacion/)
    python -m voteranking_indexer sync     # solo lee la cadena, sin parar
    python -m voteranking_indexer api      # solo sirve la API
    python -m voteranking_indexer migrate  # crea o actualiza las tablas
    python -m voteranking_indexer seed     # carga el catálogo de ejemplo
    python -m voteranking_indexer seed catalogo.json   # carga otro catálogo
    python -m voteranking_indexer check catalogo.json [otro.json]   # revisa catálogos, sin base
    python -m voteranking_indexer rebuild  # recalcula todo desde la bitácora
    python -m voteranking_indexer resync   # archiva los votos leídos y relee la cadena desde el inicio
                                           # (tras un reinicio de la Testnet, el lector lo hace solo)
    python -m voteranking_indexer traducciones cargar archivo.json   # borradores del catálogo
                                           # (sin archivo: los de muestra, traducciones_muestra.json)
    python -m voteranking_indexer traducciones borrador en   # la máquina traduce lo que falta
                                           # (necesita VR_TRADUCIR_CLAVE; cuenta para el tope del mes)
    python -m voteranking_indexer asistente probar   # mide al asistente de propuestas con el modelo
                                           # de verdad (necesita clave; cuesta centavos; docs/ASISTENTE.md)

    python -m voteranking_indexer panel    # cómo va el panel de IA y cuánto costaría; no gasta nada
    python -m voteranking_indexer panel otra-vez tema   # le pregunta de nuevo por un tema (gasta; docs/PANEL_DE_IA.md)

Todos, menos check y asistente, necesitan DATABASE_URL (PostgreSQL). La API escucha en el puerto de la
variable PORT (8000 si no existe).
"""

import json
import logging
import os
import sys
import threading

from .config import Settings

log = logging.getLogger(__name__)


def port() -> int:
    return int(os.environ.get("PORT", "8000"))


def open_store(settings: Settings, seed: dict | None = None, found: bool = False):
    """Abre la base, deja las tablas al día y devuelve el almacén.

    Con `found`, una base vacía se llena sola con el catálogo fundador."""
    from . import catalog, db
    from .store import Store

    pool = db.open_pool(settings.database_url)
    db.migrate(pool)
    if seed is None and settings.seed_example:
        seed = catalog.example()
    if seed is not None:
        with pool.connection() as conn:
            log.info("Catálogo cargado: %s", catalog.load(conn, seed))
    elif found:
        with pool.connection() as conn:
            loaded = catalog.found(conn)
        if loaded is not None:
            log.info("Base vacía: entró el catálogo fundador: %s", loaded)
    return Store(pool, settings.rules(), settings.cursor_save_seconds)


def check_catalogs(paths: list[str]) -> dict[str, dict]:
    """Lee y revisa catálogos (juntos, para que no choquen sus slugs). Sale si hay problemas."""
    from . import postulado

    loaded, known, problems = {}, {}, []
    topics: dict[str, str] = {}
    for path in paths:
        with open(path, encoding="utf-8") as handle:
            data = json.load(handle)
        problems += [f"{path}: {p}" for p in postulado.check(data, known)]
        known.update(postulado.node_kinds(data))
        for topic in (r.get("slug", "") for r in data.get("topics", [])):
            if topic in topics:
                problems.append(f"{path}: el tema {topic} ya está en {topics[topic]}")
            topics[topic] = path
        loaded[path] = data
    if problems:
        raise SystemExit("El catálogo tiene problemas:\n- " + "\n- ".join(problems))
    return loaded


def sorteo_sin_api(settings: Settings, store):
    """El sorteo, para el lector que corre sin la API (`sync`)."""
    from .draws import Draws
    from .forum import Forum

    forum = Forum(store.pool, chain=settings.chains[0], project_account=settings.project_account,
                  vote_rules=store.rules, common_funders=settings.common_funders)
    return Draws(store.pool, forum, enabled=True, rules=settings.draw_rules(),
                 cursor=lambda: store.last_block(forum.chain), fetch_ledger=settings.fetch_ledger(),
                 fetch_account_tx=settings.fetch_account_tx(), common_funders=settings.common_funders,
                 signer=settings.record_signer(), secret=settings.contact_key())


def start_draws(draws) -> None:
    """Echa a andar la vuelta del sorteo de piezas únicas (draws.py), si está encendido."""
    if draws is None or not draws.enabled:
        return
    from .draws import run_forever as run_draws

    log.info("Sorteo de piezas únicas: encendido. Actas: %s",
             f"firmadas por {draws.signer.address}" if draws.signer is not None else "sin firmar (falta la wallet de actas)")
    threading.Thread(target=run_draws, args=(draws,), name="sorteo", daemon=True).start()


def start_keeper(keeper) -> None:
    """Echa a andar a quien mantiene lo público en memoria (public_memory.py), si está encendida."""
    if not keeper.memory.on:
        return
    log.info("Lo público sale de la memoria. Tope: %d segundos", keeper.memory.seconds)
    threading.Thread(target=keeper.run, name="memoria", daemon=True).start()


def start_panel(panel) -> None:
    """Echa a andar la vuelta del panel de IA (ai_panel.py), si está encendido."""
    if panel is None or not panel.enabled:
        return
    from .ai_panel import run_forever as run_panel

    log.info("Panel de IA: encendido con %s, por %s. Tope del mes: %s USD y %s preguntas",
             ", ".join(panel.models), getattr(panel.asker, "served_by", "") or "su proveedor",
             panel.limits.month_usd, panel.limits.month_asks)
    threading.Thread(target=run_panel, args=(panel,), name="panel", daemon=True).start()


def panel_command(settings: Settings, args: list[str]) -> None:
    """`panel` cuenta cómo va y cuánto costaría; `panel otra-vez tema` pregunta de nuevo."""
    from .ai_panel import AiPanel, NotAsked, OverBudget

    if args and (len(args) != 2 or args[0] != "otra-vez"):
        raise SystemExit(__doc__)
    panel = AiPanel(open_store(settings).pool, settings.panel_asker(), settings.panel_models, settings.panel_limits(),
                    prices=settings.panel_prices())
    if args:
        try:
            print(f"{args[1]}: {panel.ask_again(args[1])}")
        except NotAsked as exc:
            raise SystemExit(f"El proveedor no atendió: {exc}") from None
        except OverBudget:
            raise SystemExit("Ya no cabe otra pregunta en el tope del mes (VR_PANEL_MES_USD, VR_PANEL_MES_PREGUNTAS)") from None
        except ValueError as exc:
            raise SystemExit(str(exc)) from None
        return
    r = panel.report()
    missing = ([] if settings.panel else ["VR_PANEL=1"]) + settings.panel_missing()
    print(f"Panel de IA: {'encendido' if r['enabled'] else 'apagado. Falta: ' + ', '.join(missing)}")
    print(f"Los sirve: {settings.panel_served_by}")
    for line in panel_prices_lines(r):
        print(line)
    print(f"Temas que se votan hoy: {r['topics']}. Una vuelta son {r['asks']} preguntas; faltan {r['pending']}.")
    if r["season_usd"]:
        low, middle, high = r["season_usd"]
        print(f"Una vuelta costaría unos {middle} USD (de {low} con respuestas muy cortas a {high} si todas llegan al límite).")
    else:
        print("Sin el precio de los tres no se puede calcular cuánto costaría una vuelta, y a un modelo sin precio no se le pregunta.")
    print(f"Este mes: {r['month_asks']} preguntas y {r['month_usd']:.4f} USD.")


def panel_prices_lines(report: dict) -> list[str]:
    """Un renglón por modelo, con su precio o con lo que le falta."""
    lines = []
    for model in report["models"]:
        if model not in report["prices"]:
            lines.append(f"  {model}: sin revisar")
        elif report["prices"][model] is None:
            lines.append(f"  {model}: SIN PRECIO. No está en la lista del proveedor, o está sin precio: no se le preguntaría")
        else:
            paid_in, paid_out = report["prices"][model]
            lines.append(f"  {model}: {paid_in:g} / {paid_out:g} USD por millón de tokens, entrada / salida")
    if report["no_list"]:
        lines.append(f"  No se pudo leer la lista de precios del proveedor ({report['no_list']}).")
    return lines


def try_assistant(settings: Settings) -> None:
    """Pasa los ejemplos por el modelo de verdad. No toca la base ni enciende nada."""
    from dataclasses import replace

    from .proposal_rules import measure, sample_cases

    reviewer = replace(settings, assistant=True).proposal_reviewer()
    if reviewer is None:
        raise SystemExit("Falta VR_ASISTENTE_CLAVE (o VR_TRADUCIR_CLAVE): sin ella no se revisa nada")
    results = measure(reviewer, sample_cases())
    for r in results:
        v = r["verdict"]
        mark = "bien" if r["reason_ok"] else "luz bien" if r["light_ok"] else "MAL"
        print(f"{mark:9} {r['error'] or v.light + ' ' + v.reason:28} {r['proposal'].title}")
        if v and v.title:
            print(f"{'':9} {'corrige a':28} {v.title}")
    print(f"\n{reviewer.model}: motivo {sum(r['reason_ok'] for r in results)} de {len(results)}, "
          f"luz {sum(r['light_ok'] for r in results)} de {len(results)}")


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    command = sys.argv[1] if len(sys.argv) > 1 else "serve"
    args = sys.argv[2:]
    if command == "check" and args:
        for path in check_catalogs(args):
            log.info("%s: sin problemas", path)
        return
    settings = Settings.from_env()
    if command == "asistente" and args == ["probar"]:
        try_assistant(settings)
        return

    if command == "panel":
        panel_command(settings, args)
        return

    if command in ("serve", "sync", "api"):
        import uvicorn

        from .api import create_app
        from .ingest import Bell, run_forever

        if command != "api":
            settings.adapters()  # falla aquí, antes de abrir nada, si falta configuración
        store = open_store(settings, found=True)
        if command == "sync":
            if settings.draws:
                # Sin la API, el lector mismo lleva la vuelta del sorteo.
                start_draws(sorteo_sin_api(settings, store))
            run_forever(settings, store)
            return
        bell = None
        if command == "serve":
            # Quien espera su voto en la web adelanta la siguiente lectura.
            bell = Bell()
        # Solo con el lector en este proceso se sabe aquí que llegó un voto (public_memory.py).
        app = create_app(store, settings, vote_awaited=bell.ring if bell else None, remember=command == "serve")
        if bell:
            threading.Thread(
                target=run_forever, args=(settings, store, bell, app.state.settle_votes), name="lector", daemon=True
            ).start()
        if command == "serve":
            # La vuelta del sorteo va donde va el lector. Apagado, no arranca.
            start_draws(app.state.draws)
            start_panel(app.state.panel)
            start_keeper(app.state.keeper)
        uvicorn.run(app, host="0.0.0.0", port=port())
    elif command == "migrate":
        open_store(settings)
    elif command == "seed":
        from . import catalog

        if args:
            data = check_catalogs(args[:1])[args[0]]
        else:
            data = catalog.example()
        store = open_store(settings, seed=data)
        # Un catálogo nuevo puede cambiar qué votos cuentan: se recalcula.
        log.info("Recalculado: %s", store.rebuild())
    elif command == "rebuild":
        log.info("Recalculado: %s", open_store(settings).rebuild())
    elif command == "resync":
        archived = open_store(settings).forget_chain()
        log.info("Votos archivados: %d.", archived)
        log.info("Listo. El lector releerá la cadena desde el inicio al arrancar.")
    elif command == "traducciones" and args and args[0] in ("cargar", "borrador"):
        from .traduccion import Translations

        store = open_store(settings)
        tr = Translations(store.pool, settings.translator(), settings.translate_limits())
        if args[0] == "cargar":
            from .traduccion import sample_entries

            path = args[1] if len(args) > 1 else None
            entries, model = sample_entries(path)
            log.info("Traducciones: %s", tr.load(entries, model=model))
        elif len(args) > 1:
            log.info("Traducciones: %s", tr.draft_catalog(args[1]))
        else:
            raise SystemExit(__doc__)
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
