# La cinta de todos los candidatos, y la cinta como mapa

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

> **PROVISIONAL.** Juan la aprobó el 23 de diciembre de 2026, primero para verla y luego para publicarla en la alpha. Lo de la sección 4 sigue abierto.

## 1. Qué pidió Juan

- El 21 de diciembre: "Elementos todos los que hay en la plataforma (posicion general)", y ver la cinta "de cerca … y luego alejarlo para ver su ubucacion en el contexto general".
- El 23, entre tres opciones (la cinta de todos, la de campeones y un solo ranking votable): "eventualmente los 3 opciones pero primero solo "la de todos"". Las otras dos quedan para después.
- El mismo día: "que pasa cuando haya cientos incluso miles de miembros discretos en la cinta?". A la propuesta del mapa contestó: "si crealo y muestrame como se ve".

## 2. La cinta de todos (`/grand-ribbon`)

Todos los candidatos en una sola cinta, lo mejor a la izquierda. **Solo se mira:** no es un voto, no se acomoda y no cambia el conteo.

**La regla.** Los votos de dos rankings no se comparan entre sí: uno puede tener diez veces más gente. Cada candidato va según **la parte de los votos de su propio ranking** que tiene. Con 9 de 12 votos (75 %) va antes que uno con 60 de 100 (60 %).

- La misma parte comparte lugar. Se compara cruzando, sin dividir (`lib/todos.ts`).
- Van los rankings principales. Quedan fuera las dimensiones, el ranking general de temas y los archivados. Los hermanos por región van sumados, en el ranking que los agrupa.
- Quien compite en dos rankings sale dos veces, una por cada uno.
- **Mínimo de 10 votos** (`MINIMO`, en `lib/todos.ts`; Juan lo aprobó el 23 de diciembre). Mientras un ranking no los junta, sus candidatos no toman lugar: van en un tramo aparte, "Few votes yet", con su parte y sus votos a la vista. Así el único voto de un ranking no pone a su candidato en 100 %, arriba de todos. El 10 cuenta los votos del ranking, no los del candidato.
- Si nadie tiene lugar todavía, en vez del podio salen sus tres escalones libres y la frase que dice qué falta.
- Quienes no tienen votos van al final, sin lugar.

Los datos salen de `GET /everyone` del lector: los mismos votos vigentes de cada tabla. Si el lector es anterior a esta página, no responde, o no hay ningún voto, sale una **muestra con votos inventados** y la página lo dice. Solo enlaza a rankings que existen.

## 3. La cinta como mapa (`components/CintaMapa.tsx`)

Con más de 24 piezas (`CABEN`, en `lib/mapaDeCinta.ts`) la cinta se vuelve un mapa. La usan `/grand-ribbon` y la cinta del teatro.

| | Qué se ve |
| --- | --- |
| **De lejos** | El podio y tramos: del 4 al 10, del 11 al 100, del 101 al 1,000… Con mil o con cien mil piezas son unas cuantas paradas |
| **De cerca** | Un tramo abierto en piezas. Solo existen en la página las que están a la vista y unas pocas más a cada lado |
| **Tus votos** | Botones que llevan a cada candidato que la persona votó. Los ve solo ella |
| **Empates** | Quienes comparten lugar van en un montón. Al tocarlo se ven de 24 en 24 |
| **Para llegar** | Buscar por nombre, o escribir un lugar |
| **Para mover** (solo en el teatro) | Se elige la pieza y se escribe el lugar. La cuenta de votos dice lo mismo que en la cinta corta |

- Con el teclado, el tramo es una sola parada: flechas, Inicio, Fin y Página recorren las piezas. El lector de pantalla sabe cuántas son.
- Con ratón también se arrastra para recorrer. Nada obliga a arrastrar.
- Con el mapa no hay vuelo de los rivales: en el teatro, el mapa aparece ya puesto.
- La cinta propia de la página del ranking (`Cinta.tsx`) no cambió: sus rankings tienen de 4 a 18 candidatos.

**Para probarla con muchos** (candidatos inventados; la página lo dice y no se ofrece a los buscadores): `/grand-ribbon?sample=368`, `/grand-ribbon?sample=1000` y `/theater?pieces=1000`. Tope: 5,000.

## 4. Abierto, para discutir con Juan

- **Rankings chicos.** Con cuatro candidatos es más fácil tener una parte grande que con dieciocho.
- **El nombre.** "Everyone's ribbon" es provisional.
- **Desde cuántas piezas** la cinta se vuelve mapa, y dónde se cortan los tramos.
- Las otras dos opciones: la cinta de campeones y un solo ranking votable.

## 5. Lo que falta

- Probarla en teléfonos de verdad.
- Los textos en japonés, coreano, portugués y alemán son borradores sin revisión nativa.
- El lector ya tiene `/everyone`: con votos, la cinta sale con los datos de verdad. Si el lector no contesta o todavía no hay votos, se ve la muestra, con su nota.
- Con miles de candidatos de verdad convendrá que el lector mande la lista por partes: hoy va entera en la página (unos 200 KB con 1,000).
