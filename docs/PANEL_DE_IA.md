# El panel de IA de cada tema

> **APAGADO.** Se enciende en Render con `VR_PANEL=1` y un tope de gasto (`VR_PANEL_MES_USD`), después de poner su frase en el aviso de privacidad (sección 7). Sin las dos cosas, o sin clave, no aparece en ningún tema y nada más cambia. Encenderlo gasta, así que lo decide Juan.

En cada tema, el favorito que dio cada uno de tres modelos de IA, aparte de lo que votaron los fans. Lo decidió Juan el 27 de diciembre de 2026: construirlo directo, con tres modelos del mismo proveedor que ya usa la traducción ("Tres del mismo"), y que cada uno dé su favorito una sola vez ("Favorito, una vez").

Desde el 28 de diciembre de 2026 los tres modelos pueden ser, en su lugar, **modelos abiertos servidos por Nebius Token Factory** (sección 11). Se elige con una variable; sin tocarla, todo sigue como se decidió. En inglés, para quien llega de fuera: [AI_PANEL_ON_NEBIUS.md](AI_PANEL_ON_NEBIUS.md).

**No son votos.** No suman votos ni puntos, no tocan el ranking, las misiones ni el sorteo, y no llegan a la red.

## 1. Qué ve el fan

| Momento | Qué ve en la página del tema |
| --- | --- |
| Antes de votar | *We asked 3 AI models for their favorite here. Vote first, then see if they agree with you.* Sin botón y sin favoritos |
| Después de votar | El botón *See their picks* aparece solo, sin volver a cargar |
| Al tocarlo | Los tres favoritos con el nombre de cada modelo y, debajo, quién lo hizo; cuántos coinciden con su voto gratis y quién va primero entre los fans |
| *How we asked* | Quién sirve los modelos, la pregunta y las instrucciones tal como se mandaron, el modelo exacto, la fecha y el orden en que cada uno vio a los candidatos |

- Va entre la lista para votar y la gráfica de posiciones, en la vista de hoy de la temporada que corre.
- No lleva números, barras ni podio, para que nadie lo lea como un conteo. Los tres robots son dibujos del sitio, no el logo de nadie.
- Un tema archivado que todavía tiene panel se abre sin votar: ahí ya no hay en qué influir.
- Si un modelo no quiso contestar o no contestó, lo dice. Si ninguno dio un favorito, el panel no sale.
- Los favoritos se piden al tocar el botón. La página nunca los espera, y si fallan lo dice y deja intentar otra vez.

### Por qué después de votar

La gracia es comparar lo que elige la gente con lo que elige una IA. Si alguien vota lo que dijo la IA, esa comparación ya no dice nada, y además el sitio habría movido votos. Por eso se enseña después.

Es un velo, no un candado: el lector contesta los favoritos a quien los pida en su dirección pública, igual que el resto de los datos del tema.

## 2. Qué quiere decir, y qué no

Es **lo que cada modelo contestó una vez**, ese día y con ese orden. No es un ranking de la IA ni una opinión estable. En la simulación del 26 de diciembre de 2026, al repetir la pregunta el primer lugar cambió en unos 3 de cada 10 temas. El sitio lo dice en el panel, en los seis idiomas.

Si el equipo vuelve a preguntar, el sitio dice cuántas veces se ha preguntado en la temporada. Así no se puede repetir en silencio hasta que salga lo que uno quiere.

## 3. Cómo se pregunta

- Una pregunta por tema, modelo y temporada. Al abrir una temporada nueva se pregunta otra vez. Lo revisa el lector cada hora, en su propio hilo.
- Los candidatos van **barajados**, con otro orden para cada modelo, y se guarda el orden.
- El modelo contesta **un número** de la lista. La forma de la respuesta no deja otra cosa, y el lector revisa que ese número exista: solo se guarda un candidato que está en el tema.
- Las instrucciones son las mismas para todos, con cualquier proveedor. Desde el 28 de diciembre de 2026 su última línea dice también la forma de la respuesta (`{"number": N}`), para el modelo que no la reciba aparte. Cada respuesta guarda con qué instrucciones se pidió.
- Si contesta algo que no sirve, se intenta hasta tres veces, con una hora entre una y otra; después queda *No answer*. Si no quiere contestar, queda *Chose not to answer* y no se insiste.
- Nunca contesta otro modelo en su lugar.
- No se pregunta en un tema que agrupa regiones (no recibe votos), ni con menos de 2 o más de 60 candidatos.
- Un candidato que entra después no provoca otra pregunta. El sitio dice que los modelos no lo vieron.

### Lo que escriben los fans es un dato

A la IA van la pregunta del tema y **los nombres** de los candidatos, en JSON y aparte de las instrucciones, que dicen que nada de ahí es una orden. **Las descripciones no se mandan.** Los signos que podrían cerrar ese bloque y los caracteres invisibles se cambian o se quitan. Aunque un nombre lograra convencer al modelo, lo único que puede salir es el número de un candidato.

No se manda nada de los fans: ni votos, ni wallets, ni comentarios.

## 4. Modelos y costo

| Modelo | Por millón de tokens, entrada / salida |
| --- | --- |
| `claude-opus-5-6` | 4 / 20 USD |
| `claude-sonnet-5-6` | 2 / 10 USD |
| `claude-haiku-5-5` | 0.10 / 0.50 USD |

Precios de lista de la documentación del proveedor, leídos el 27 de diciembre de 2026. Están en `KNOWN`, en `ai_panel.py`; con un modelo que no está ahí el panel no enciende, porque no sabría cuánto gasta. Los modelos y precios de Nebius están en la sección 11.

Con los 43 temas del catálogo fundador, una vuelta son **129 preguntas por temporada**:

| Si cada respuesta usa | La temporada cuesta |
| --- | --- |
| 100 tokens | unos 0.28 USD |
| 500 tokens | unos 0.81 USD |
| 2,000 tokens, el límite que se les deja | unos 2.78 USD |

Es un cálculo con precios de lista, sin una factura que lo confirme. `python -m voteranking_indexer panel` lo vuelve a sacar con los temas de hoy, y no gasta nada.

## 5. Los topes

Antes de cada pregunta se aparta **lo más que podría costar**; al llegar la respuesta se deja lo que costó. Si lo apartado no cabe en el tope del mes, no se pregunta. Una respuesta que se pierde se queda contada con lo apartado, así que el gasto no pasa del tope aunque el servicio se reinicie a media pregunta. El mes es el de UTC.

Con un tope de 1 USD es posible que la primera vuelta no se complete ese mes y siga en el siguiente. Con 2 USD cabe, si las respuestas son cortas o medianas.

## 6. Variables

| Variable | Si falta | Para qué |
| --- | --- | --- |
| `VR_PANEL` | apagado | `1` lo enciende |
| `VR_PANEL_MES_USD` | **apagado** | Tope de gasto al mes, en dólares. No tiene valor de fábrica: hay que escribirlo |
| `VR_PANEL_CLAVE` | usa `VR_TRADUCIR_CLAVE` | La clave de Anthropic. Secreta: primero a Bitwarden. Con Nebius no se usa |
| `VR_PANEL_MES_PREGUNTAS` | 200 | Tope de preguntas al mes |
| `VR_PANEL_MODELOS` | los tres del proveedor | Los modelos, separados por comas |
| `VR_PANEL_PROVEEDOR` | `anthropic` | Quién sirve los modelos: `anthropic` o `nebius`. Con otra palabra el panel se queda apagado |
| `VR_NEBIUS_CLAVE` | **apagado** con Nebius | La clave de Nebius Token Factory. Secreta: primero a Bitwarden. Es la única que se le manda a Nebius |

## 7. Encender, preguntar otra vez y apagar

1. **Antes, el aviso de privacidad.** Encenderlo incluye publicar en su apartado 5 que se cuenta quién abre el panel, en `frontend/lib/legales/` (seis idiomas) y en `docs/legal/privacidad.md`. No está puesta mientras el panel siga apagado, para que el aviso no hable de algo que no existe. En la lista de lo que se cuenta, después de "compartes":

   | Idioma | Qué se agrega |
   | --- | --- |
   | en | open a topic's AI Panel |
   | es | abres el Panel de IA de un tema |
   | pt | abre o Painel de IA de um tema |
   | de | das KI-Panel eines Themas öffnest |
   | ja | テーマのAIパネルを開く操作 |
   | ko | 주제의 AI 패널 열기 |

2. En Render, en el lector, agregar `VR_PANEL=1` y `VR_PANEL_MES_USD=2`. Con la clave de la traducción ya puesta no hace falta otra. Con Nebius son además `VR_PANEL_PROVEEDOR=nebius` y `VR_NEBIUS_CLAVE` (sección 11).
3. El lector empieza solo, tema por tema. Cada panel aparece cuando sus tres modelos terminaron.
4. Para volver a preguntar por un tema: `python -m voteranking_indexer panel otra-vez <tema>`. Gasta tres preguntas. Se siguen viendo las respuestas de antes hasta que las tres nuevas estén.
5. Para apagarlo, quitar `VR_PANEL`. Desaparece de los temas y lo contestado se queda guardado.

Si está encendido y le falta algo, el lector lo dice en su registro al arrancar.

## 8. Saber si gusta

Con el permiso de medición ([MEDICION.md](MEDICION.md)), abrir el panel cuenta como `ai_panel_open`. El detalle dice solo `voted` o `closed`: no lleva a quién votó ni qué salió. El aviso de privacidad todavía no lo nombra: su frase se publica al encender (sección 7, paso 1). El resumen del equipo trae `ai_panel` con cuántos visitantes votaron y cuántos de ellos lo abrieron.

Juan adoptó estas señales el 27 de diciembre de 2026, para revisarlas al cerrar la primera temporada de la beta: si lo abre **1 de cada 4** de quienes votan, sigue; si lo abre **menos de 1 de cada 10**, se quita. Son números de partida, sin un dato detrás.

```sql
SELECT count(*) AS votaron, count(*) FILTER (WHERE abrio) AS lo_abrieron FROM (
  SELECT bool_or(name = 'ai_panel_open') AS abrio FROM measure_events
  WHERE created_at > now() - interval '30 days'
  GROUP BY visitor_hash HAVING bool_or(name IN ('vote_free', 'vote_paid'))) v;
```

## 9. Código

- Lector: `ai_panel.py`, `nebius.py` (la llamada a Nebius Token Factory), la tabla `ai_panel_asks` (migración 0080), `GET /topics/{tema}/ai-panel`, y `ai_panel` en `/topics/{tema}/info` cuando hay algo que enseñar.
- Sitio: `components/PanelDeIA.tsx`, `lib/panel.ts`, `app/panel.css` y las frases `panel` de `lib/i18n/`.
- Pruebas: `indexer/tests/test_panel_de_ia.py`, `indexer/tests/test_nebius.py`, `frontend/lib/panel.test.ts` y `frontend/navegador/panel.test.ts`. Usan respuestas inventadas y nunca llaman al proveedor.

## 10. Límites

- Nadie ha visto todavía una respuesta real de los modelos a estas preguntas.
- Tres modelos del mismo proveedor pueden parecerse entre sí: no son tres opiniones independientes. Con Nebius son de tres casas distintas, y aun así no son tres personas.
- El orden en que se enseñan los candidatos influye. Barajar reparte ese efecto, no lo quita, y con una sola pregunta no se puede medir.
- Cuando el proveedor retire un modelo, sus preguntas dejan de contestarse hasta que se cambie `VR_PANEL_MODELOS`. Al cambiar un modelo, los temas de la temporada se completan con el nuevo.
- Las frases en japonés, coreano, portugués y alemán son borradores sin revisión nativa.

## 11. Con modelos abiertos, por Nebius Token Factory

Juan aceptó el 28 de diciembre de 2026 sumar un segundo proveedor de IA, para presentar el panel en el Nebius AI Builder Hackathon. Sus reglas piden que el proyecto llame a la API de Nebius Token Factory **directo, sin pasar por un intermediario**.

Sigue siendo "tres del mismo": tres modelos servidos por un solo proveedor. Cambia que ese proveedor sirve modelos abiertos de varias casas, así que el panel puede juntar tres que no hizo la misma empresa.

### Qué cambia para el fan

- Debajo del nombre de cada modelo dice quién lo hizo.
- En *How we asked* dice quién los sirve: *The models are served by Nebius Token Factory.*
- Nada más. Se sigue viendo después de votar, y siguen sin ser votos.

### Los tres modelos

| Modelo | Quién lo hizo |
| --- | --- |
| `openai/gpt-oss-120b` | OpenAI |
| `zai-org/GLM-5.3-Flash` | Z.ai |
| `nvidia/Nemotron-3.5-Super-VL` | NVIDIA |

Sus identificadores salen de la documentación de Nebius, leída el 28 de diciembre de 2026. Se cambian con `VR_PANEL_MODELOS`, sin tocar el código. Nebius retira modelos cada mes y no desvía las peticiones al que lo reemplaza: cuando retire uno, hay que poner otro ahí.

### El precio se lee de Nebius, no se copia aquí

Antes de preguntar, el lector lee la lista de modelos de Nebius, que trae el precio de cada uno. Leerla no cuesta. Con ese precio aparta lo más que puede costar la pregunta, igual que con los otros modelos (sección 5).

- Un modelo que **no está en la lista**, o que está **sin precio**, no se usa. A los otros dos sí se les pregunta, y el tema no enseña el panel hasta que estén los tres.
- Si la lista no se puede leer, no se pregunta nada y se vuelve a intentar en 15 minutos.
- La lista se vuelve a leer cada 6 horas.

En un sitio que compara proveedores, el 21 de diciembre de 2026 los tres costaban entre 0.15 y 0.30 USD por millón de tokens de entrada y entre 0.50 y 0.90 de salida. Con esos precios, una vuelta por los 43 temas costaría **menos de 0.25 USD** aunque todas las respuestas llegaran al límite. Es un cálculo con precios de terceros, sin una factura que lo confirme.

### Cómo se le pregunta

- Una petición por pregunta a `https://api.tokenfactory.nebius.com/v1/chat/completions`, sin librerías, sin pasar por ningún proxy y sin seguir redirecciones. La clave solo va a ese sitio.
- Lleva las mismas instrucciones y la misma pregunta que con cualquier modelo, y pide la respuesta con la forma que solo deja un número de la lista.
- No todos los modelos abiertos aceptan esa forma. El que no la acepta rechaza la petición sin cobrarla, y se le pide de un modo más simple: primero sin pedirle que piense poco, luego sin la forma. En ese último caso solo vale una respuesta que sea el número y nada más.
- Si la respuesta dice que contestó otro modelo, no se le atribuye a este.
- Si Nebius no manda la cuenta de tokens, se anota lo más que pudo gastar.

### Encenderlo con Nebius

1. Abrir la cuenta en Nebius Token Factory y crear una clave. La cuenta es de Juan.
2. Guardar la clave en Bitwarden (proyecto `vr-produccion`) como `VR_NEBIUS_CLAVE`, y de ahí a Render. Nunca en el chat ni en el repositorio.
3. Antes de gastar nada, en el lector: `python -m voteranking_indexer panel`. Dice si los tres modelos están en la lista de Nebius, con su precio, y cuánto costaría una vuelta.
4. Si falta alguno, poner otro en `VR_PANEL_MODELOS`.
5. Los pasos de la sección 7, con `VR_PANEL_PROVEEDOR=nebius`.

Para volver a los modelos de antes, quitar `VR_PANEL_PROVEEDOR`. Lo que contestaron los de Nebius se queda guardado y deja de enseñarse.

### Lo que falta ver

- **Nadie ha llamado a Nebius con este código.** Está escrito con su documentación y probado contra un servidor de ensayo que contesta como ella dice. La primera llamada de verdad es el paso 3, que no gasta.
- No se ha visto si estos tres modelos aceptan la forma de la respuesta, ni cuánto escriben antes de contestar.
- Los precios de arriba no vienen de Nebius.
- A Nebius van la pregunta del tema y los nombres de los candidatos, igual que a cualquier modelo del panel (sección 3). No va nada de los fans.
