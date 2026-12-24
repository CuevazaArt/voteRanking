# El postulado tipo

> Versión 0, 14 de diciembre de 2026. Lo marcado **[Decide Juan]** espera su respuesta.

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que este documento llama "postulado" es hoy un **candidato**, y su etiqueta, la **ficha**. Un postulado es ahora una propuesta que todavía no se vota.

Un **postulado** es lo que compite en un ranking (un candidato) con su etiqueta completa. Juan lo definió así el 14 de diciembre de 2026: contiene o puede contener un título, un texto poético muy escogido que es parte de su etiqueta principal, una imagen representativa, y la animación y los sonidos que lo acompañan. Todo postulado empieza en 0 votos.

"Animación", dicho de forma genérica, quiere decir **enriquecer las gráficas y la celebración** del voto, a menos que se especifique otra cosa (palabras de Juan).

## 1. Sus partes

| Parte | Qué es | Dónde vive hoy | Límite | ¿Obligatoria? |
|---|---|---|---|---|
| Slug | El nombre corto que viaja en el memo de cada voto (`python`, `ajolote`) | `nodes.slug` | minúsculas, números y guiones, hasta 64 | Sí. **Permanente** desde el primer voto |
| Título oficial | Lo que se lee primero ("Ajolote", "La función hash") | `candidate_labels.title` (y `nodes.name` lo sigue) | 48 caracteres, para que quepa en una tarjeta de celular | Sí |
| Lema | El texto poético que define al postulado y forma parte de su etiqueta | `candidate_labels.motto` | 140 caracteres | Sí, para mostrarse |
| Lugar en el glosario | Dónde cae dentro de la organización (sección 2) | relaciones de la red y rankings | — | Sí |
| Imagen | Una sola imagen representativa, por ahora. Puede ser animada, pero no tiene que serlo | `candidate_labels.image` | — | Su descripción sí; el archivo llega después |
| Animación | Su acento de color en las gráficas y en la fiesta; puede pedir una animación propia | `candidate_labels.animation` | — | No: hereda la del ranking |
| Sonido | Su motivo: unas notas propias que suenan en la fiesta | `candidate_labels.sound` | de 1 a 8 notas | No: hereda el timbre del ranking |
| Avisos | Lo que el staff debe revisar antes de mostrarlo (marcas, cultura viva, imágenes con reglas propias) | `candidate_labels.notices` | lista cerrada | No |
| Estado | `borrador` (draft) mientras falten textos o haya avisos; `listo` (ready) cuando se puede mostrar | `candidate_labels.status` | — | Sí |
| Votos | No se guardan en el postulado: salen de la cadena. Empiezan en 0 | lo calculado | — | — |

### La imagen

```json
"imagen": {
  "describe": "Lo que debe mostrar la imagen, para quien la dibuje",
  "alt": "Texto alternativo para lectores de pantalla",
  "fuente": "propia | dominio-publico | licencia",
  "archivo": "dirección del archivo, cuando exista",
  "estado": "por-hacer | lista"
}
```

- Ningún logotipo, mascota, póster o foto oficial (ver [contenido y retiro](legal/contenido-y-retiro.md)).
- Sin texto alternativo no se muestra: es parte de la prioridad número uno, la accesibilidad.
- Mientras no haya archivo, la web muestra el nombre con un diseño genérico de voteRanking, como ya dice la política de contenido.

### La animación y el sonido

- **Del ranking** viene la base: un *preset* de animación (la forma de la fiesta: `codigo-que-cae`, `constelacion`, `vapor`…) y un timbre de sonido (`sine`, `triangle`, `square`, `sawtooth`, los cuatro de Web Audio).
- **Del postulado** viene su acento: un color (`#RRGGBB`) para sus barras, su confeti y su sello, y un motivo de 1 a 8 notas, escrito como grados (del 1 al 8) de la misma escala mayor de do que ya usa la fanfarria en `frontend/lib/sound.ts`. Así cada postulado suena distinto sin un solo archivo de audio que licenciar.
- Un postulado puede pedir su propio preset en `animacion.preset`; si no, usa el del ranking.
- Las reglas de siempre siguen: el sonido empieza encendido (por ahora) y se apaga con el botón de la cabecera, la pausa de animaciones (o "reducir movimiento") quita la animación, y el color nunca es la única señal.
- El acento y el motivo iniciales se generaron a partir del slug, para que cada uno tenga los suyos desde el principio; el staff los puede cambiar.

## 2. Su lugar en el glosario

El título no se clasifica a mano en un campo: cae en su lugar por sus relaciones en la red ([DATOS_EN_RED.md](DATOS_EN_RED.md)), y eso le da matices en las votaciones.

1. **Taxonomía:** el postulado *pertenece a* una categoría, una clase o un tipo, y esa a su vez a una comunidad. Puede colgar de varios padres. Ejemplo: Lisp pertenece a "Lenguajes funcionales" y también a "Lenguajes veteranos".
2. **Rankings donde compite:** el ranking general y sus **dimensiones hermanas**. Python compite en "¿Cuál es el mejor lenguaje?" y también en "más elegante", "más veloz", "más legible" y "más temido"; cada dimensión es un ranking completo con sus propios votos, y de ahí sale su radar.
3. **Vínculos libres:** *se relaciona con*, sin jerarquía. Mercurio (el elemento) se relaciona con Mercurio (el planeta); la función hash, con la tabla hash. Así la red cruza comunidades.

Los niveles del glosario de Juan que todavía no tienen uso en los catálogos (grado, nivel) quedan para cuando se definan los subvalores del voto.

## 3. Ejemplo

```json
{
  "kind": "candidato", "slug": "ajolote", "name": "Ajolote",
  "description": "Sonrisa de agua dulce. Se niega a crecer y sabe volver a hacerse a sí mismo.",
  "attrs": {"postulado": {
    "v": 0, "estado": "borrador", "textos": "listos",
    "imagen": {"describe": "Ilustración de Ajolote en su hábitat", "alt": "Un ajolote rosado, con branquias como plumas, en un canal de Xochimilco.", "fuente": "propia", "estado": "por-hacer"},
    "animacion": {"acento": "#13A3C9"},
    "sonido": {"motivo": [3, 5, 8]}
  }}
}
```

El lema (`description`) y el texto alternativo ya están escritos (`"textos": "listos"`); el postulado sigue en `borrador` hasta que el staff lo apruebe. Los criterios de redacción están en [CATALOGOS.md](CATALOGOS.md), sección 6.

## 4. Revisión automática

`indexer/voteranking_indexer/postulado.py` revisa un catálogo antes de cargarlo: slugs, clases, relaciones sin ciclos, dimensiones bien atadas a su general, al menos 2 candidatos por ranking, límites de título y lema, y que un postulado `listo` tenga lema, texto alternativo y ningún aviso pendiente.

```
python -m voteranking_indexer check voteranking_indexer/fundacion/cripto-y-codigo.json voteranking_indexer/fundacion/opinion-general.json
```

`check` no necesita base. `seed` corre la misma revisión y no carga nada si encuentra problemas.

## 5. Dónde se guarda: con historia

Juan eligió la etiqueta **con historia** el 14 de diciembre de 2026 ("la etiqueta con historia como todo por ahora"). La migración `0006_etiquetas_con_historia.sql` agrega:

- **`candidate_labels`:** una fila por versión de la etiqueta de cada postulado (título, lema, imagen, animación, sonido, avisos, estado), con de dónde salió (catálogo, foro o staff), quién la propuso, quién la decidió, el motivo y sus fechas `valid_from` y `valid_to`. Solo una versión vigente por postulado.
- **`ranking_presentations`:** lo mismo para la presentación de cada ranking (preset de animación, timbre e imagen).
- Las versiones no se editan ni se borran: solo se cierran, una vez. Una etiqueta `ready` no puede tener avisos ni lema vacío.
- La vista `current_candidate_labels` da la etiqueta vigente de cada postulado.

En los catálogos el postulado sigue escrito en `attrs.postulado`, porque es cómodo de editar. Al cargarlo, `catalog.load` lo pasa a `candidate_labels` y no lo deja en el nodo; si nada cambió, no crea otra versión. Las funciones son `set_label`, `current_label`, `retire_label` y `set_presentation`, en `catalog.py`.

## 6. Otras decisiones que esperan [Decide Juan]

- **Ronda fundadora del catálogo.** Hoy `catalog.load` no anota rondas. Propongo que, cuando un ranking llega con `ronda_fundadora`, el cargador anote la ronda 1 ya cerrada por el staff y guarde el texto y la huella de su lista, igual que el foro al cerrar una lista. Así la huella del catálogo precurado también se puede publicar en XRPL. Es código, no migración: la tabla `ranking_rounds` ya existe.
- **Mostrar la etiqueta en la web.** La API todavía no entrega el lema, la imagen ni el sonido de cada candidato. Es el siguiente paso, ya sobre `candidate_labels`.
