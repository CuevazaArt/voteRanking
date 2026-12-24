# Rankings hermanos por región

> Versión 1, 16 de diciembre de 2026. Construido en el lector y en la web; todavía no hay ninguna familia cargada en el catálogo real.

Un mismo ranking puede tener **un hermano por región** y **un ranking que los agrupa**. Cada región vota entre sus propios candidatos, y el que agrupa muestra la suma de todas. Todo sigue disponible para todos: la región solo decide qué se muestra primero.

La idea es de Juan (15 de diciembre de 2026): "ranking hermanos y uno que los agrupe". El 16 de diciembre aceptó las cinco elecciones de abajo ("Sí, con tus elecciones").

## 1. Las cinco elecciones

| # | Elección | Qué significa |
|---|---|---|
| 1 | El ranking que agrupa **suma** a sus hermanos | No recibe votos propios ni tiene temporadas. Su tabla es la suma de las tablas de sus hermanos. |
| 2 | Suma **voto por voto** | Cada voto pesa lo mismo, venga de la región que venga. Una región con más votos pesa más; no se promedia por región. |
| 3 | **Una región por idioma** del sitio | Las regiones son `region-en`, `region-es`, `region-ja`, `region-ko`, `region-pt` y `region-de`. El idioma de la dirección (`/es`, `/ja`…) decide cuál va primero. |
| 4 | Lo que ya existe **no cambia** | Los rankings y los votos de antes quedan igual. Una familia por región se crea nueva en el catálogo. |
| 5 | **Un voto gratis por región** | Cada hermano es un ranking completo, con sus temporadas y sus reglas. Una wallet tiene su voto gratis en cada uno, y todos suman en el que agrupa. |

## 2. Cómo funciona

**En la base (migraciones 0011 y 0036).** Un tema puede decir de qué región es (`region_id`) y cuál es el tema principal que lo agrupa (`main_topic_id`). La base cuida la forma:

- Un hermano tiene región, su catálogo es el de la misma galaxia que el que agrupa y solo hay uno por región.
- El que agrupa no tiene región, no es hermano de otro y no es una dimensión. Las regiones y las dimensiones no se mezclan.
- El que agrupa **no tiene temporadas**: la base rechaza abrirle una. Y un ranking que ya tiene temporadas no puede volverse el que agrupa, así que ningún ranking de antes cambia de papel por accidente.

**En el lector.**

- Un pago de voto dirigido al que agrupa no cuenta. Queda en la bitácora con el veredicto *rechazado* y el motivo `grouping_ranking`, y la web le dice al fan que se vota en el ranking de cada región.
- La tabla de hoy del que agrupa suma la temporada que corre de cada hermano que no está archivado. La tabla histórica suma el histórico de todos, también el de los archivados.
- Un candidato que está en varias regiones sale una sola vez, con la suma y con el desglose por región.
- Los fans se cuentan una sola vez: una wallet que votó por el mismo candidato en dos regiones es un fan, no dos.
- Un empate se decide igual que en cada hermano: quien entró antes al ranking y luego quien recibió antes su primer voto.
- En la lista de rankings, los votos del que agrupa son la suma de sus hermanos. La búsqueda dice de qué región es cada ranking y cuál agrupa. En las tendencias el que agrupa no sale (ahí salen sus hermanos, que es donde se vota).
- En el foro no se le pueden abrir rondas de candidatos nuevos: se abren en cada hermano.

**En la web.**

- En la página de cualquier ranking de la familia hay fichas para saltar entre regiones: primero tu región (marcada "tu región"), después "Todas las regiones" y al final las demás.
- La página del que agrupa no tiene botón de voto. En su lugar invita a votar en cada región, la tuya primero. Su gráfica parte cada barra por región, con un color fijo por región y una leyenda; la tabla de datos trae una columna por región.
- La página de un hermano es un ranking normal, con una línea que dice de qué región es y enlaza al que agrupa. Después de votar, "Sigue votando" propone el mismo ranking en otras regiones, donde la wallet tiene otro voto gratis.
- La búsqueda pone primero los rankings de tu región, después los que son para todos y al final los de las demás regiones. Junto a cada uno dice su región.

## 3. Cómo se escribe en un catálogo

El que agrupa va primero y no lleva candidatos ni temporadas. Cada hermano dice su región y a quién pertenece:

```json
{
  "rankings": [
    { "community": "frutas", "slug": "mejor-fruta", "title": "¿Cuál es la mejor fruta?" },
    { "community": "frutas", "slug": "mejor-fruta-es", "title": "¿Cuál es la mejor fruta?",
      "region": "region-es", "group": "mejor-fruta", "candidates": ["mango", "fresa", "guayaba"] },
    { "community": "frutas", "slug": "mejor-fruta-ja", "title": "いちばんの果物は?",
      "region": "region-ja", "group": "mejor-fruta", "candidates": ["mango", "kaki", "yuzu"] }
  ]
}
```

`python -m voteranking_indexer check archivo.json` avisa si falta la región, si la región no existe, si dos hermanos comparten región, si el que agrupa lleva candidatos o temporadas, o si se mezclan regiones con dimensiones.

## 4. Lo que falta y lo que le toca decidir a Juan

- **Cargar la primera familia en el catálogo real.** Hoy no hay ninguna, así que las pantallas de una familia solo se pueden ver con los datos de ejemplo (la familia "postres" de `frontend/lib/demo.ts`, que aparece cuando el lector no responde). Qué ranking estrena la familia y qué candidatos lleva cada región es decisión de Juan.
- **La portada no se tocó.** Sigue en espera por decisión de Juan. Cuando exista una familia, la lista "Todos los rankings" de la portada mostrará a los hermanos y al que agrupa como rankings sueltos, sin el orden "primero tu región", y la cuenta de rankings de su tema subirá. Ordenar la portada por región queda para cuando Juan cierre la discusión de la portada.
- **Elegir la región a mano.** Hoy la decide el idioma de la dirección. Si se quiere un selector propio de región, solo cambia `regionDeIdioma` en `frontend/lib/regiones.ts`.
- **Los nombres de las regiones** son los de los idiomas (English, Español, 日本語, 한국어, Português, Deutsch). Las traducciones de los textos nuevos son borradores, como las demás.

## 5. Pruebas

- Lector: `indexer/tests/test_regiones.py` (la forma en la base, la suma voto por voto, el candidato repetido, el voto rechazado en el que agrupa, el hermano archivado, las listas y el revisor de catálogos). Corren en GitHub contra un PostgreSQL real.
- Web, lógica: `frontend/lib/regiones.test.ts` y `frontend/lib/familia.test.ts` (el orden de las fichas, las series de la gráfica y la suma).
- Web, sitio compilado: `frontend/compilado/regiones.test.ts` levanta el sitio ya compilado y revisa las páginas de la familia de ejemplo en español, japonés y portugués.
