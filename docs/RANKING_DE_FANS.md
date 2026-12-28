# El ranking de fans

Aquí quien sube es el fan. Vive en `/fans`, y la tarjeta con el lugar de cada quien sale también en Trove, con sus trofeos.

Es el punto 5 de la revisión de la alpha (21 de diciembre de 2026).

## Qué está decidido y qué no

| Punto | Estado |
| --- | --- |
| Es opcional para cada fan | Decidido por Juan |
| No cuenta el dinero gastado | Decidido por Juan |
| El lugar nunca da más peso al voto | Decidido por Juan |
| Quien oculta sus votos no queda expuesto | Sale de su decisión sobre el voto oculto |
| Las tres medidas y sus números | **Provisional**: de partida, sin medir |
| Los puntos se calculan fuera de la cadena, al preguntar | **Provisional**, igual que las misiones |
| El nombre "Fan Ranking" y los dibujos | **Provisional**, hasta el bloque de textos y diseño |

## Cómo se ganan los puntos

Cada cosa vale un punto. "All-around" es la suma de las tres.

| Medida | Un punto por | Qué la cuida |
| --- | --- | --- |
| **Visionary** | Cada voto propio que sigue puesto, si después llegaron por lo menos 3 personas más y el candidato quedó más arriba | Su lugar de antes y el de ahora se miran sin contar al fan: nadie sube a su favorito con su propio voto |
| **Steady** | Cada semana (lunes a domingo, UTC) con un voto propio o un mensaje a la vista | Muchas cosas en una semana cuentan una vez. Faltar no quita nada. El toque "Sigo con…" ([SEGUIR_UN_TEMA.md](SEGUIR_UN_TEMA.md)) **no suma aquí**: es privado y este ranking es público |
| **Good juror** | Cada mensaje que apoyaron 3 personas con voto contado, y cada recién llegado a quien le respondió | Cuentan a las 48 horas si el mensaje sigue a la vista, y hasta 3 al día |

- **Por temporada o desde siempre.** La temporada es la que comparten más rankings abiertos. Entre temporadas se ve la de siempre.
- **Empates:** el mismo lugar para todos (1, 1, 3), como en el resto del sitio. El podio nunca parte un empate.
- Quien no tiene puntos todavía no sale. Se publican los primeros 100.

Los números están en `FanRules`, en `indexer/voteranking_indexer/fans.py`. Como todo se calcula al preguntar, un cambio vale también para lo ya hecho. Los del Jury Room salen de `misiones.json`, para no tener dos reglas distintas.

## Sin dinero

Los Empujones no entran en ninguna cuenta, ni los propios ni los ajenos. Para saber si un candidato subió se vuelve a contar solo con el voto propio de cada persona. Desde el 27 de diciembre de 2026 el orden oficial hace lo mismo ([DATOS_EN_RED.md](DATOS_EN_RED.md), 4.2). La prueba `test_money_moves_nothing` paga diez Empujones y revisa que la tabla quede igual.

## Solo quien quiere

- Nadie sale hasta que lo pide, en `/fans` o en su cuenta. Antes de pedirlo ve sus puntos, el lugar que tendría y qué verían los demás.
- Se publica el apodo, el avatar, el lugar y los puntos. **No** se dice por quién votó: la lista "Where you got there first" es solo de su dueño.
- Salirse, ocultar los votos o borrar la cuenta lo quita al instante. La web no guarda la tabla en la CDN y el lector descarta la suya.
- **Voto oculto:** prenderlo saca del ranking, y apagarlo no regresa a nadie. La base no permite las dos cosas a la vez (migración `0029`). A quien los tiene ocultos la página le enseña sus puntos solo a él, y no dice cuántos fans faltan en la tabla.
- La página pide a los buscadores que no la guarden, para que quien se salga no se quede en sus resultados.
- Una wallet expulsada, o una cuenta fuera del Jury Room, no sale.

La respuesta pública lleva la dirección de cada fan que entró, como ya pasa en el Jury Room: con ella se dibuja el avatar.

## Una persona, una vez

Las wallets que fondeó la misma cuenta son una sola persona: no se dan puntos entre ellas. El faucet de la Testnet fondea a todos, así que su dirección debe estar en `VR_FONDEADORES_COMUNES` (Render). **Sin ella, después de leer los orígenes desde Moderación, casi nadie tendría puntos de Visionary ni de Good juror.**

Al construir esto se corrigieron dos cosas de antes:

- Los apoyos del Jury Room y la misión "Destilar" tampoco respetaban esa lista: con el origen leído, cinco fans del faucet contaban como uno. Los reportes siguen contando por origen, a propósito, para que nadie oculte mensajes en grupo.
- Contestar la conversación que abrió un recién llegado no contaba como ayudarlo, tampoco en la misión "Ayudar".

## Por confirmar

- **Abogado:** hoy puede entrar cualquier cuenta con edad contestada, también de 13 a 17 años. Se publica lo mismo que ya se ve en el Jury Room más sus puntos; el rango de edad nunca sale.
- Los textos en japonés, coreano, portugués y alemán son borradores sin revisión nativa.
- **Tamaño:** con 200 fans que votan en todo, el cálculo toma menos de un segundo, y con 500 cerca de tres. El caché del lector lo repite solo cuando algo cambia. Si crece más, conviene guardar los puntos una vez al día.

## Dónde está

- `indexer/voteranking_indexer/fans.py` y `tests/test_fans.py`. Rutas: `GET /fans?by=&period=` (pública) y `GET` y `POST /jury-room/account/fan-ranking` (solo su dueño).
- `frontend/lib/fans.ts`, `components/TablaDeFans.tsx`, `MiLugarDeFan.tsx`, `MarcaDeMedida.tsx` y `app/[lang]/fans`.
- `frontend/navegador/fans.test.ts`: la página en Chromium, con accesibilidad y celular.

Cuando un fan de la lista abrió su página pública, su nombre lleva a ella ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md), apagado).
