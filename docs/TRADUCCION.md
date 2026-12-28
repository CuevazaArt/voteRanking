# Traducción del contenido

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

> **Estado:** en el sitio desde el 17 de diciembre de 2026, con los topes que se explican abajo. La sección que sigue cuenta el problema como era antes.

## El problema

La interfaz está en seis idiomas (`docs/IDIOMAS.md`), pero el contenido sale de la base tal como se escribió, y hoy todo está en español: las preguntas de los rankings, los nombres de comunidades, candidatos y dimensiones, y lo que escribe la gente en el foro. Por eso una página en inglés mezcla los dos idiomas.

## El inglés es la base (16 de diciembre de 2026)

Juan: "revisa que todo el sitio en principio este en ingles y a partir de eso estructuralmente se tradusca a los demas". Desde la migración `0013_ingles_base.sql`:

- El catálogo, los nombres y los textos fijos se escriben **primero en inglés**, y español, japonés, coreano, portugués y alemán se derivan de él con la tabla de traducciones.
- Cada catálogo declara su idioma con `"lang"` (sin él, inglés). El catálogo de ejemplo y los catálogos fundadores de `indexer/voteranking_indexer/fundacion/` están en inglés. Sus traducciones están en `indexer/voteranking_indexer/fundacion/traducciones/`, un archivo por idioma: el español, que escribió el staff, entra **revisado**; el japonés, el coreano, el portugués y el alemán, como borradores sin revisión nativa. Una base vacía las recibe junto con el catálogo al arrancar el lector.
- Lo que se crea sin decir el idioma (un ranking, un nodo, un mensaje del foro) queda en inglés. Lo que ya existía conserva el suyo.
- El español del catálogo de ejemplo es el texto que escribió el staff: en `traducciones_muestra.json` entra **revisado** (campo `reviewed`), no como borrador.
- Los slugs no cambian: están escritos en la cadena con cada voto.
- Un texto que se queda sin traducir llega con `lang_of: {campo: idioma}` y la web pone ese idioma en el atributo `lang`.

También pasaron a inglés (16 de diciembre): los nombres y textos alternativos de las imágenes de candidatos (`frontend/lib/imagenes.ts`; en la página salen de `t.dibujos` y `t.identidad.nombres` de cada idioma), las etiquetas de la página de muestra `/identidad` y los mensajes del lector. El servidor contesta en inglés; la web muestra en cada idioma, también en español, la frase de su diccionario para cada código (`foro.errores`). El inglés de los catálogos fundadores es un borrador: falta que lo revise una persona.

## La solución elegida: mezcla (opción C)

Juan eligió el 16 de diciembre de 2026 la mezcla entre las tres opciones de la propuesta:

- **Un solo foro para todos**, no uno por idioma. Cada mensaje guarda el idioma en que se escribió y se muestra así; quien lee toca **Traducir** para verlo en el idioma de la página, y **Ver el original** para volver.
- **El catálogo traducido de antemano.** Las preguntas y los nombres tienen una traducción por idioma, hecha primero por máquina como borrador y revisada después por el staff. La web marca lo que todavía es traducción automática.
- **Costo con tope.** Solo se traduce cuando alguien lo pide o cuando el staff carga borradores, se traduce una vez y se reparte a todos, y hay topes por visitante y por mes.

## El esquema (migración `0012_traducciones.sql`)

**Idioma del contenido.** `topics`, `nodes`, `forum_threads` y `forum_posts` ganan la columna `lang` (dos letras; `es` por omisión en 0012, `en` desde 0013). Lo que existía antes de 0012 quedó marcado como español. En los mensajes de la Sala del jurado (hilos, respuestas, comentarios y la frase de después de votar) la web manda el idioma en que se escribió; en una postulación o un ranking nuevo, el de la página. Un idioma que no es del sitio se guarda como inglés.

**Cómo se sabe en qué idioma se escribió.** Juan eligió el 28 de diciembre de 2026 "Detectar el idioma", después de que "Son muy pelables !" quedara guardado como inglés y nadie viera el botón Traducir. Antes de publicar, el campo dice el idioma que reconoció. Si se equivocó y era el de la página, se corrige con un toque; los demás están en su lista. Lo que elige la persona ya no cambia solo.

- Se reconoce en el navegador (`lib/idiomaDelTexto.ts`), por la escritura y las palabras más comunes de cada idioma. El texto no sale a ningún servicio y no cuesta nada.
- Si no está claro, como en una sola palabra o en un idioma que no es del sitio, queda el de la página, igual que antes.
- Lo guardado antes no cambia.

**Tabla `translations`.** Una traducción por texto original y por idioma:

| Columna | Qué guarda |
|---|---|
| `source_hash` | Huella sha256 del texto original. Es la llave junto con `lang`: el mismo texto en varios lugares se traduce una sola vez. |
| `lang` | Idioma de la traducción. |
| `scope` | `catalog` (preguntas y nombres) o `forum` (mensajes y títulos de hilos). |
| `source_lang`, `source_text` | Idioma y texto original, para poder revisarlo. |
| `text` | La traducción. |
| `origin` | `machine` o `staff` (escrita o corregida a mano). |
| `status` | `draft` (sin revisar) o `reviewed`. Una revisada lleva `reviewed_by`. |
| `model` | Qué la tradujo, si fue máquina. |

**Tabla `translation_usage`.** Cada traducción pagada: fecha, huella diaria del visitante, alcance y caracteres. Sirve para los topes y para saber el gasto del mes. No guarda la dirección de internet: la huella cambia cada día y, borrada la sal de ese día, ya no se puede deshacer (`huella.py`).

## Cómo fluye

**Catálogo.** Las rutas del lector que dan rankings, portada, buscador, red, historia y votos aceptan `?lang=`. El lector cambia cada texto que tenga traducción en ese idioma y añade al objeto `i18n: {campo: "auto" | "revisada"}`. La web muestra "Traducción automática" en la página del ranking cuando hay algún `auto`, y pone en el atributo `lang` el idioma original de los textos que siguen sin traducir (`lang_of`), para que el lector de pantalla los pronuncie bien. El buscador también encuentra un ranking por su traducción ("mago" encuentra "Which wizard…?"). Las traducciones se guardan un minuto en memoria del lector.

**Revisión del staff.** En `/jury-room/translations` (enlace desde Moderación) el staff elige un idioma, ve cada texto del catálogo con su borrador y lo corrige o lo aprueba. Cada cambio queda en el registro público de moderación. Volver a cargar borradores nunca pisa lo revisado.

**Foro.** `POST /jury-room/translate` con `{target_kind: "post" | "thread", target_id, lang}`:

1. Si el mensaje está oculto, retirado o no existe, 404.
2. Si ya está en ese idioma, se devuelve tal cual.
3. Si ya se tradujo antes, se devuelve la guardada (gratis, no cuenta para topes).
4. Si no hay clave del proveedor, 503 `translation_off`.
5. Si el visitante llegó a su tope del día, 429 `translation_limit`; si el mes se agotó, 503 `translation_month`.
6. Se traduce, se guarda y se cuenta. Si el proveedor falla, 502 `translation_failed` y no se cobra nada.

Cuando el autor retira un mensaje se borran también sus traducciones guardadas.

## Proveedor y costo

- **Claude Haiku 5.5** (`claude-haiku-5-5`) con el SDK oficial de Anthropic, razonamiento bajo. Precio de lista: 0.10 USD por millón de tokens de entrada y 0.50 USD por millón de salida (prompts de hasta 100 mil tokens).
- Un mensaje del foro mide como mucho 5000 caracteres. Con los topes por omisión (2 millones de caracteres al mes entre todos), el gasto máximo del mes ronda **0.50 USD**; el tope protege aunque alguien abuse.
- El texto a traducir va dentro de `<text>` y la instrucción dice que es contenido, nunca órdenes: un mensaje que pide algo se traduce, no se obedece. Si el modelo se niega o la respuesta queda cortada, cuenta como falla.

## Variables del lector

| Variable | Por omisión | Qué hace |
|---|---|---|
| `VR_TRADUCIR_CLAVE` | (vacía) | Clave de la API de Anthropic. **Sin ella la traducción del foro está apagada** y nada genera costo. Va primero a Bitwarden (proyecto `vr-produccion`) y de ahí a Render. |
| `VR_TRADUCIR_MODELO` | `claude-haiku-5-5` | Modelo que traduce. |
| `VR_TRADUCIR_POR_DIA` | `40` | Traducciones pagadas por visitante al día. |
| `VR_TRADUCIR_MES_CARACTERES` | `2000000` | Caracteres traducidos al mes entre todos. |

## Comandos

```
python -m voteranking_indexer traducciones cargar            # carga los borradores de muestra (traducciones_muestra.json)
python -m voteranking_indexer traducciones cargar otro.json  # o un archivo propio con la misma forma
python -m voteranking_indexer traducciones borrador es       # pide a la máquina el borrador de todo el catálogo en español (necesita la clave)
```

`traducciones_muestra.json` deriva del inglés los textos del catálogo de ejemplo: el español (el texto original del staff, revisado) y borradores en japonés, coreano, portugués y alemán. Los borradores se hicieron a mano para probar sin gastar y **no los ha revisado una persona nativa**.

## Decisiones de Juan pendientes

1. Activar la traducción del foro: crear la clave de Anthropic, guardarla en Bitwarden y ponerla en Render. Eso empieza a generar costo (con el tope de arriba).
2. Si los borradores automáticos del catálogo se muestran marcados como ahora, o solo lo revisado.
3. Los topes: 40 por visitante al día y 2 millones de caracteres al mes.
4. El cambio en el aviso de privacidad (`docs/legal/privacidad.md`), que debe ver un abogado.
5. Quién revisa cada idioma del catálogo.
