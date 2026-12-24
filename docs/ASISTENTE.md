# El asistente de propuestas

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

> **APAGADO y PROVISIONAL.** Se enciende con `VR_ASISTENTE=1` y una clave en Render. Los motivos, las frases, los topes y el modelo son valores para empezar: los decide Juan (sección 8). Las frases en los seis idiomas son borradores y no son consejo legal.

Aprobado por Juan el 22 de diciembre de 2026 como etapa 1: orientar a quien propone algo, sin que tenga que saber de leyes. Corre en el lector, con el mismo proveedor de IA que la traducción (`TRADUCCION.md`). **No decide nada:** lo verde sigue pasando por la curación de siempre y lo rojo siempre puede verlo una persona.

## 1. Qué ve el fan

Escribe su propuesta (un ranking nuevo en la Jury Room, o un candidato en un ranking) y la manda como siempre. Antes de publicarse, el asistente la lee:

| Luz | Qué le dice | Qué puede hacer |
| --- | --- | --- |
| Verde | *You're all set, your proposal is in!* | Nada más: ya se publicó |
| Amarilla, con versión corregida | *This version works*, y la versión | Usarla, publicar la suya como está, o cambiar su texto |
| Amarilla, sin versión | *The team will look at this one* | Publicarla, o cambiar su texto |
| Roja | *This one can't go in*, una línea de por qué y otra de cómo sí | Pedir que la vea una persona, usar la alternativa si la hay, o cambiar su texto |

- Lo amarillo se publica por el camino de siempre y el equipo recibe una nota. Nunca se queda atorado.
- Lo que el fan pidió que viera una persona aparece debajo del formulario con su respuesta. El sitio no manda avisos: hay que volver a mirar.
- Si el asistente está apagado, sin cupo o no contesta, la propuesta **se publica como antes** y se le dice.
- El enlace *Why?* no aparece hasta que exista la página pública de reglas (`PAGINA_DE_REGLAS` en `frontend/lib/asistente.ts`).

## 2. Qué ve el equipo

En **Moderación → Asistente de propuestas**, solo moderadores y admin:

- **Esperan a una persona:** lo rojo que un fan pidió revisar. *Dejar entrar* lo publica **a nombre de quien lo escribió**; *No entra* no. Los dos piden un motivo, que lee esa persona y queda en el registro público. El registro no dice qué se proponía.
- **Notas sobre lo publicado:** lo amarillo que ya está en el foro, con la nota del asistente, lo que la persona había escrito si aceptó la corrección, y la marca sugerida *Sensitive*. La marca es una sugerencia escrita; no cambia nada por sí sola.
- Cuántas revisiones van en el mes.

## 3. Los motivos

La IA solo elige un motivo de esta lista. **La luz la pone la tabla, no la IA** (`indexer/voteranking_indexer/proposal_rules.py`), y las frases salen de los diccionarios del sitio. Así nunca escribe explicaciones legales por su cuenta.

| Luz | Motivos |
| --- | --- |
| Verde | `idea` (ideas, hechos, naturaleza, cosas de todos), `public_domain` (obras de dominio público y cuentos populares) |
| Amarilla | `owned_work` (obra, personaje, equipo o marca con dueño), `brand_name` (nombre que también es marca), `fan_work`, `living_culture`, `historical_person`, `sensitive_topic`, `off_topic`, `unclear`, `unsure` (no lo reconoce; también alcohol, tabaco y apuestas) |
| Roja | `copied_work`, `fake_official`, `living_person`, `private_person`, `investment`, `party_politics`, `living_religion`, `people_group`, `ongoing_tragedy`, `health_advice`, `self_harm`, `prohibited` |

Para cambiar una luz o un motivo: la tabla `REASONS`, la lista `MOTIVOS` de la web y las frases en `frontend/lib/i18n/`. Una prueba falla si dejan de coincidir. Al cambiar las reglas se sube `RULES_VERSION`, para que no se reusen respuestas viejas.

`self_harm` no se trata como una falta: la frase le habla a la persona y la invita a buscar ayuda hoy.

## 4. Seguridad

- El texto del fan es un dato: va aparte de las instrucciones, y la respuesta tiene una forma fija. Dos de los casos de prueba intentan darle órdenes.
- El navegador no manda la luz. Al publicar, el lector busca la revisión por la huella del texto y detiene lo rojo aunque alguien salte la página. Lo que nunca se revisó pasa: el asistente orienta, no es una puerta.
- Una corrección se descarta si no cumple los largos del foro.

## 5. Qué se manda y qué se guarda

A la IA va el título, el texto, el idioma y, si es un candidato, la pregunta de su ranking. **Nunca la wallet:** si el texto trae direcciones, llaves o correos, se borran antes.

| Qué se guarda | Plazo provisional |
| --- | --- |
| Lo revisado que nunca se publicó | 30 días |
| Lo publicado y lo que decidió el equipo | 180 días |
| La cuenta de revisiones, para los topes | 62 días |

Lo que espera a una persona no vence. Quien borra su cuenta borra también sus revisiones.

**Aviso de privacidad.** Hoy no lo menciona. Antes de encender hace falta una línea; esta es una propuesta para Juan y el abogado, **no aplicada**: *"When you propose something, an AI provider (Anthropic) reads the text to tell you whether it fits. It doesn't receive your wallet. We keep the result for up to 180 days."*

## 6. Variables

| Variable | Provisional | Para qué |
| --- | --- | --- |
| `VR_ASISTENTE` | vacía | `1` lo enciende |
| `VR_ASISTENTE_CLAVE` | vacía | La clave; vacía, usa `VR_TRADUCIR_CLAVE` |
| `VR_ASISTENTE_MODELO` | `claude-haiku-5-5` | El modelo |
| `VR_ASISTENTE_POR_DIA` | 10 | Revisiones por wallet cada 24 horas |
| `VR_ASISTENTE_MES` | 3000 | Revisiones entre todos al mes |

Una revisión cuesta unos 0.0004 USD con ese modelo: 3,000 son alrededor de 1 USD al mes. Una misma propuesta no se paga dos veces. Es un cálculo con precios de lista, todavía sin una factura que lo confirme.

## 7. Encender, medir y apagar

1. **Medir primero.** Con la clave puesta: `python -m voteranking_indexer asistente probar`. Pasa los 38 casos de `asistente_casos.json` por el modelo de verdad, dice en cuáles se equivocó y cuesta un par de centavos.
2. Publicar la línea del aviso de privacidad.
3. Poner `VR_ASISTENTE=1` en Render. La web se entera sola.
4. Para apagarlo, quitar la variable. Lo que espera a una persona sigue en Moderación.

Las pruebas (`indexer/tests/test_asistente.py`, `frontend/lib/asistente.test.ts`, `frontend/navegador/asistente.test.ts`) usan un revisor de mentira y nunca llaman al proveedor.

## 8. Lo que decide Juan

El modelo y la clave; los topes; la lista de motivos y sus frases; cuándo se enciende y para quién; los plazos de la sección 5; la página pública de reglas y la línea del aviso de privacidad.

## 9. Límites

- Se equivoca en los dos sentidos: deja pasar cosas con dueño que no conoce y frena cosas libres.
- Reconoce lo famoso; no consulta registros de marcas.
- Solo lee el texto de la propuesta. No ve imágenes, ni comentarios, ni lo que se edita después de publicar.
- Si el equipo deja entrar una propuesta que llevaba una imagen, se publica sin ella.
- Un filtro automático es una forma de revisión previa: qué efecto tiene en la responsabilidad del sitio es pregunta para el abogado.
- El supervisor periódico no está aquí. El clasificador (`review()` en `proposal_rules.py`) no depende del foro, para poder reusarlo.
