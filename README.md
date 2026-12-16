# voteRanking

> Nombre provisional.

> ⚠️ **Prototipo experimental, solo en la Testnet de XRPL.** No usa dinero real ni XRP con valor. Se ofrece **tal cual, sin garantías** de ningún tipo. No es una oferta, una apuesta ni una inversión. El código no tiene habilitada la red principal.

**El Polymarket del rankeo:** una plataforma de clasificación y ordenación colectiva donde las comunidades de fans votan el orden de las cosas que les importan. Nadie gana dinero por acertar: el premio es posicionar tu elemento por encima de otro y ganar tu propia posición como fan.

## Ideas clave

- **Votos en XRPL:** cada voto es un pago con memo desde tu wallet. Un voto gratis por wallet, ranking y temporada; revotar cuesta drops de forma cuadrática.
- **Se celebra votar:** fanfarria y papel picado volando por la pantalla.
- **Clasificación multidimensional:** taxonomía (categoría, clase, tipo) y dimensiones que la comunidad hace evolucionar, con un ranking general.
- **El fan también se rankea:** visionario, constante, influyente.
- **Comunidad:** foro general, redes sin fines de lucro y donación voluntaria de arte oficial y fan art.

## Contenido del repositorio

| Carpeta | Qué hay |
|---|---|
| [docs/DISENO.md](docs/DISENO.md) | Documento de diseño: decisiones, propuestas y puntos abiertos. |
| [docs/legal/](docs/legal/) | Borradores legales (términos, donaciones, contenido, privacidad) para revisión de un abogado. |
| [docs/LICENCIA-CODIGO.md](docs/LICENCIA-CODIGO.md) | Por qué AGPL-3.0 y qué falta revisar. |
| [docs/COMPARACION-CADENAS.md](docs/COMPARACION-CADENAS.md) | XRPL frente a Ethereum, Base y XRPL EVM. |
| [docs/MULTICADENA.md](docs/MULTICADENA.md) | Núcleo listo para varias cadenas, lanzando solo en XRPL. |
| [docs/RECURSOS_Y_STACK.md](docs/RECURSOS_Y_STACK.md) | Propuesta de recursos, tecnologías y costos por etapa para crecer. |
| [docs/PLAN_ALPHA.md](docs/PLAN_ALPHA.md) | Plan de la versión alpha: stack, hitos y costos. |
| [docs/DATOS_EN_RED.md](docs/DATOS_EN_RED.md) | El modelo de datos: la red, las reglas del voto con ejemplos, temporadas e historia. |
| [docs/VOTO_Y_FIESTA.md](docs/VOTO_Y_FIESTA.md) | Cómo se vota en la web, el modo práctica y la celebración del voto. |
| [docs/PORTADA.md](docs/PORTADA.md) | La portada: el ranking general de temas, el reposo, la fiesta y el carrusel de tendencias. |
| [docs/APOYO.md](docs/APOYO.md) | El botón Apoyar: aporte voluntario en XRP de prueba, por qué no cuenta como voto y cómo sumar otras formas. |
| [docs/COMPARTIR.md](docs/COMPARTIR.md) | Los botones para compartir en redes: cuáles funcionan, cuáles esperan, reglas de marca y la imagen de vista previa. |
| [docs/IDIOMAS.md](docs/IDIOMAS.md) | Los seis idiomas de la web, el botón de idioma y cómo sumar otro. |
| [docs/REGIONES.md](docs/REGIONES.md) | Rankings hermanos por región y el que los agrupa: las cinco elecciones, cómo suma y qué falta. |
| [docs/GUIA_CUENTAS.md](docs/GUIA_CUENTAS.md) | Paso a paso para abrir Vercel, Render y Neon y publicar. |
| [docs/FORO_Y_CICLO.md](docs/FORO_Y_CICLO.md) | El foro propio y el ciclo de cada ranking, de la postulación a la lista final con su huella en XRPL. |
| [docs/CATALOGOS.md](docs/CATALOGOS.md) | Los catálogos fundadores, con sus títulos y textos. |
| [docs/POSTULADO_TIPO.md](docs/POSTULADO_TIPO.md) | Qué es un postulado (un candidato con su etiqueta completa). |
| [docs/REGLAMENTO_POSTULACION.md](docs/REGLAMENTO_POSTULACION.md) | Primer reglamento para postular, pendiente de abogado. |
| [docs/IDENTIDAD.md](docs/IDENTIDAD.md) | La identidad visual y sonora "Verbena". |
| [docs/SONIDO_Y_ANIMACION.md](docs/SONIDO_Y_ANIMACION.md) | Gráficas, animación y sonido sintetizado de la fiesta. |
| [docs/PERMANENCIA.md](docs/PERMANENCIA.md) | Lo que invita a quedarse tras votar: rivalidad, siguiente ranking, foro y Mis votos. |
| [docs/INDICATIVOS.md](docs/INDICATIVOS.md) | La franja "Dónde vive voteRanking": cadena y wallet. |
| [docs/SECRETOS.md](docs/SECRETOS.md) | Los secretos en Bitwarden y cómo llegan a Render y Vercel. |
| [docs/SEGURIDAD_LECTOR.md](docs/SEGURIDAD_LECTOR.md) | Escrituras del lector solo por la web, límite por visitante y cómo activar la llave del puente. |
| [frontend/](frontend/) | Interfaz: Next.js, ECharts, wallet Xaman y celebración del voto. |
| [indexer/](indexer/) | Lector en Python con un adaptador por cadena (hoy XRPL con xrpl-py), FastAPI y PostgreSQL. |

## Arrancar en local

```bash
# 1. Lector y API (puerto 8000). Necesita un PostgreSQL: ver indexer/README.md
cd indexer && python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env   # pon tu cuenta de Testnet y DATABASE_URL
set -a && . ./.env && set +a
python -m voteranking_indexer serve   # lee la Testnet y sirve la API en un solo proceso

# 2. Interfaz (puerto 3000). Necesita Node 24 (ver frontend/package.json)
cd frontend && npm install
cp .env.example .env.local   # pon tu clave de API de Xaman; sin ella se vota en modo práctica
npm run dev
```

Sin el lector corriendo, la interfaz muestra datos de ejemplo. Sin clave de Xaman, la interfaz vota en modo práctica: una wallet de mentira cuyos votos se quedan en el navegador.

## Pruebas y publicación

- **Pruebas automáticas:** en cada push y PR, GitHub Actions corre las pruebas unitarias de la web, revisa sus tipos y la compila; corre `pytest` del lector contra un PostgreSQL de verdad; y prueba las herramientas de secretos e imágenes ([.github/workflows/ci.yml](.github/workflows/ci.yml)).
- **Publicación:** la web va en Vercel (carpeta `frontend/`) y el lector en Render con [render.yaml](render.yaml). El lector guarda todo en la base PostgreSQL de Neon, conectada por `DATABASE_URL`. Guía: [docs/GUIA_CUENTAS.md](docs/GUIA_CUENTAS.md).

## Estado

Versión alpha en construcción. El modelo de datos ya tiene red, dimensiones, temporadas e historia ([docs/DATOS_EN_RED.md](docs/DATOS_EN_RED.md)); la interfaz ya los muestra y ya se puede votar, por ahora en modo práctica ([docs/VOTO_Y_FIESTA.md](docs/VOTO_Y_FIESTA.md)). El foro y el ciclo de los rankings ya están construidos ([docs/FORO_Y_CICLO.md](docs/FORO_Y_CICLO.md)). Falta probar con Xaman y la Testnet de verdad el voto y la entrada al foro, y falta el ranking de fans. La economía se decide más adelante.

## Aviso

voteRanking no tiene relación con los dueños de los personajes, obras o marcas que aparecen en los rankings. Los candidatos se nombran solo en texto; las imágenes oficiales se usan únicamente con licencia y el fan art se muestra siempre como fan art.

## Licencia

El código se publica bajo la [GNU AGPL-3.0](LICENSE). **Es una elección provisional, pendiente de revisión con un abogado.** Los textos legales de `docs/legal/` son borradores y no forman parte de esta licencia.
