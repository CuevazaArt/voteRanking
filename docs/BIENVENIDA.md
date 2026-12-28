# La bienvenida: por qué votar, cómo se entra y los dos dibujos

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Puntos 1, 2, 21, 30, 31 y 34 de la revisión de la alpha (21 de diciembre de 2026). Construido el 22 de diciembre de 2026. Lo que dice "provisional" espera la confirmación de Juan en su segunda revisión.

## 1. Qué hay en la portada

Entre el teatro y el gran ranking va la sección de bienvenida (`components/Bienvenida.tsx`):

| Parte | Qué dice |
|---|---|
| Titular | "Your vote moves the list. Everyone sees it move." |
| El dibujo | Alguien vota por el ajolote en su celular; su barra crece y queda a un voto de la cima |
| Tres pasos | Pick, Vote, Watch |
| Dónde vive | En una página web, y cada voto en un cuaderno público |
| Por qué participar | Cuenta, se puede comprobar, te llevas algo, es una fiesta |
| Botones | "Pick your favorite" lleva a los temas del frente; "Set up a wallet" abre la guía |

- La tercera razón ("You keep something") habla de la estantería de las misiones ([MISIONES.md](MISIONES.md)), que ya existe.
- La segunda dice "Today, on its test network": mientras el sitio viva en la Testnet, hay que decirlo.
- Se puede plegar con "Hide the welcome". El navegador lo recuerda (`lib/bienvenida.ts`, clave `vr-bienvenida`) y quien vuelve la encuentra plegada, con el título y el botón "How voteRanking works".
- Provisional: el titular, las cuatro razones, los tres candidatos del ejemplo (ajolote, pulpo y jaguar, dibujos propios) y que la sección vaya abierta para todos la primera vez.

## 2. La diversión primero, la wallet después (provisional)

Antes, para sentir algo había que instalar Xaman, crear la cuenta de prueba y conseguir XRP de prueba. Ahora:

1. **Elige.** Sin wallet, tocar Vote guarda la elección en el navegador. La hoja la celebra en chico: un sello, cuatro notas si el sonido está encendido y una vibración corta.
2. **La verdad.** La hoja dice "Not counted yet. One signature in Xaman makes it count." La fila queda marcada con "Your pick · not counted yet", en otro color y con borde punteado, distinta de un voto que sí cuenta.
3. **Vota y conecta.** Con una sola firma en Xaman el voto cuenta y la cuenta queda abierta ([CUENTA.md](CUENTA.md), sección 2). La guía de la wallet está a un toque. La elección espera: la portada, la guía y el propio ranking la recuerdan, con el botón "Make it count".
4. **Vuelve.** Al confirmarse el voto en ese ranking, la elección se olvida sola y nace la primera pieza de la estantería.

Reglas:

- La elección **nunca entra al conteo**: no va al lector ni a la cadena, y no cambia la tabla. Vive en `localStorage` (clave `vr-eleccion`), como mucho 12 elecciones, y se olvida a los 90 días o al cambiar la temporada.
- Con una wallet conectada no se guarda ninguna elección nueva.
- Se quita con "Remove my pick".
- Celebrar algo que todavía no cuenta es decisión de Juan. Se apaga con `ELECCION_SIN_WALLET = false` en `lib/eleccion.ts`: el sitio vuelve a pedir la wallet como antes.
- Medición: no hay evento nuevo. `vote_open` ya cuenta cada vez que se abre la hoja, con wallet o sin ella ([MEDICION.md](MEDICION.md)). Un evento propio pediría cambiar la lista permitida en la base.

## 3. "Your vote" y "Boost" en lugar de "free"

Decisión de Juan del 21 de diciembre de 2026 (punto 21): la palabra "gratis" deja de nombrar al voto.

| | Inglés | Español | Japonés | Coreano | Portugués | Alemán |
|---|---|---|---|---|---|---|
| El voto de cada wallet | Your vote | Tu voto | あなたの1票 | 내 한 표 | Seu voto | Deine Stimme |
| Los votos extra, pagados | Boost | Empujón | ひと押し | 밀어주기 | Empurrão | Schub |
| En tablas | Fan votes / Boosts | Votos de fans / Empujones | ファンの票 / ひと押し | 팬 투표 / 밀어주기 | Votos de fãs / Empurrões | Fan-Stimmen / Schübe |

- Donde importa el costo se dice entero: "Your vote has no price. Just the network's tiny fee."
- Desde el 27 de diciembre de 2026 un Empujón ya no se presenta como "un voto extra": es apoyo pagado, no cambia el ranking y se dice donde se compra ([VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md)). La tabla de votos dice solo "Votos".
- También cambió el apartado 4 de los términos, en los seis idiomas y en `docs/legal/terminos-de-uso.md`. Sigue siendo un borrador para el abogado.
- Se quedan los "free" que hablan del precio de otra cosa: la app de Xaman, el XRP de prueba, firmar para entrar, postular y el sitio mismo.
- Los nombres internos no cambian (`free_vote`, `kind: "free"`, `paid_votes`): son del lector y de la cadena.
- Las traducciones son borradores sin revisión nativa ([IDIOMAS.md](IDIOMAS.md)).

## 4. Los dos dibujos

`components/Diagramas.tsx`. No son imágenes fijas: las palabras son texto del diccionario de cada idioma y las formas son HTML y SVG propios, con los colores del sitio. Así se traducen solos, siguen el estilo de la temporada y un lector de pantalla oye una descripción de cada uno.

| Dibujo | Dónde | Idea |
|---|---|---|
| `EscenaDelVoto` | Portada, dentro de la bienvenida | Qué pasa cuando votas |
| `DiagramaDeWallet` | Inicio de la guía de la wallet | "Your wallet writes. The blockchain remembers." La clave secreta se dibuja fuera del camino del voto: nunca viaja |

- Las ocho palabras de la guía siguen escritas como texto; ahora cada una lleva un dibujo pequeño.
- Bajo el dibujo de la guía va el aviso: "If anyone asks for your secret key, it's a trap."
- Los bocetos de los que salieron están en la carpeta compartida del proyecto (`revision-alpha/muestras/`); no van al sitio.

## 5. La nota de que la wallet sirve para más (punto 34)

Ya estaba en la guía, junto a los seis pasos (`guia.mas`, "Good to know"). El sitio no anuncia más wallets: en la alpha y la beta solo funciona Xaman (decisión del 21 de diciembre de 2026).

## 6. Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Sección de la portada | `frontend/components/Bienvenida.tsx`, `BienvenidaViva.tsx` |
| Dibujos | `frontend/components/Diagramas.tsx` |
| Estilos | `frontend/app/bienvenida.css` (aparte de `globals.css`) |
| Elección sin wallet | `frontend/lib/eleccion.ts` y su prueba; `VoteSheet.tsx`, `VoteArena.tsx` |
| Plegar y recordar | `frontend/lib/bienvenida.ts` |
| Textos | `portada.bienvenida`, `voto.mesa`, `voto.hoja.conectar` y `guia.diagrama` en cada diccionario |
| Pruebas en navegador | `frontend/navegador/bienvenida.test.ts` |

## 7. Pendiente

- Que Juan confirme lo provisional de las secciones 1 y 2.
- Revisión nativa de los textos nuevos en japonés, coreano, portugués y alemán.
- Verlo en un celular de verdad y con Xaman real.
