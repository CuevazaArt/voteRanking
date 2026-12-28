# voteRanking: documento de diseño

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**. Un "postulado" que ya compite es un **candidato**, y su "etiqueta", la **ficha**.

> Versión 0.7, 13 de diciembre de 2026. Nombre provisional del proyecto.
>
> Convención: **[Decidido]** lo acordó el fundador; **[Propuesta]** está sugerido y falta confirmarlo; **[Abierto]** está por decidir.

## 1. Visión

voteRanking es una plataforma de **clasificación y ordenación colectiva**: los fans votan el orden de las cosas y cada voto es una transacción pública en el XRP Ledger. [Decidido] Su frase de entrada es "Vote on the order of things. Open every vote on the XRP Ledger.", elegida el 28 de diciembre de 2026. Ese día se retiró la comparación con un mercado de predicciones que abría este documento: aquí nadie gana dinero por acertar.

- Las **comunidades de fans** crean rankings sobre lo que les importa. El tema puede ser trivial ("¿qué mago de la memorabilia es más poderoso?"): la relevancia la pone el fan.
- Los fans **postulan** candidatos en el foro de la web durante un periodo, se **curan y discuten**, y después se **votan** en la cadena (sección 3 bis). [Decidido el 13 de diciembre de 2026; reemplaza la regla anterior de "cualquiera postula en cualquier momento"]
- A diferencia de un mercado de predicción, **no se paga dinero a nadie por acertar**. El único premio es **posicionar tu elemento por encima de otro** y, para el fan, **ganar su propia posición en otro ranking** (sección 6).

## 1 bis. Prioridades

El éxito del proyecto depende, en este orden: [Decidido]

1. **La accesibilidad y la experiencia de votar.** Es lo primero. Ideas para lograrlo [Propuesta]: votar en pocos toques, diseño pensado primero para celular, guía para crear una wallet, el primer voto gratis bien visible y accesibilidad según las pautas WCAG (contraste, teclado, lectores de pantalla).
2. **Adornos y recompensas** (celebración, papel picado, respuesta háptica): secundarios, pero también importantes.
3. **La integración de cada ranking al ecosistema** y la **publicidad** alrededor del proyecto (sección 8).

## 2. Por qué XRPL

Se construye sobre el **XRP Ledger** para impulsar el uso de su ecosistema. [Decidido]

**Varias cadenas:** el núcleo queda listo para sumar otras cadenas después, pero se lanza solo en XRPL. [Decidido el 13 de diciembre de 2026; detalle y riesgos en `MULTICADENA.md`]

- Se participa con **wallets** de XRPL. No ponemos barreras de entrada: queremos **fomentar la creación de wallets**.
- Los votos se pagan en **drops** de XRP (1 XRP = 1 000 000 drops).
- Arrancamos en la **Testnet** para que nadie gaste XRP real mientras se construye. El código **solo acepta Testnet o Devnet**; no hay camino a la red principal habilitado. [Decidido]
- Los contratos inteligentes pueden llegar más adelante; la primera versión no los necesita.

**Sin token propio.** [Decidido el 13 de diciembre de 2026] En palabras del fundador: *"no token propio, usamos el de xrp, incluso el de su sidechain en vez de crear uno"*. Los votos se pagan en XRP; si algún día se usa la XRPL EVM Sidechain, también con su XRP. Las recompensas al fan siguen siendo cosas no negociables (posición en el ranking de fans, insignias), no un token.

## 3. Cómo funciona un voto

1. El fan conecta su wallet (primero **Xaman**; después GemWallet, Crossmark u otras).
2. Elige un candidato (y, cuando existan, la dimensión que vota; sección 5).
3. Firma un **pago de XRPL** a la cuenta del proyecto con un **memo** que identifica el voto.
4. El **lector de la cadena** (Python) ve el pago, lo valida y recalcula los rankings.

**Qué se escribe en la cadena y cuándo** lo dicen las [tres reglas de uso del ledger](DATOS_EN_RED.md#1-bis-las-tres-reglas-de-uso-del-ledger). [Decidido el 26 de diciembre de 2026]

### Formato del memo

`MemoType` = `voteRanking/v2` (en hexadecimal) y `MemoData` = JSON:

```json
{"t": "most-fascinating-planet", "c": "saturn"}
```

`t` tema, `c` candidato. **La nota no nombra la galaxia ni la categoría** [Decidido el 24 de diciembre de 2026: "Solo tema y candidato"]: así un tema puede cambiar de categoría, y una categoría de galaxia, sin tocar un voto. Por eso el nombre corto de un tema es único en todo el sitio, y es permanente desde su primer voto (migración 0035).

**Mover el voto gratis.** [Decidido el 13 de diciembre de 2026] Para cambiar de candidato el voto gratis, la nota lo pide de forma explícita: lleva además `"a": "m"`. Sin esa marca, un segundo voto siempre es un voto pagado.

```json
{"t": "most-fascinating-planet", "c": "mars", "a": "m"}
```

**Las notas anteriores ya no cuentan.** [Decidido el 24 de diciembre de 2026: "Formato nuevo del voto"] `voteRanking/v0` y `v1` nombraban también la comunidad. Siguen en la cadena, donde nadie puede borrarlas, y el lector las ignora.

**Las dimensiones no cambian el memo.** [Decidido el 13 de diciembre de 2026] Cada dimensión (voz, baile) es un ranking hermano del general, con su propio nombre; se vota igual que cualquier ranking. Detalle y ejemplos en `DATOS_EN_RED.md`.

### Costo y reglas del voto

- **Un voto gratis por wallet, por ranking y por temporada.** [Decidido] Sin requisito de antigüedad de la wallet por ahora, porque todavía hay pocas wallets. [Decidido]
- **Revotar cuesta de forma cuadrática** en drops, lo que frena el spam. [Decidido] En el código de prueba el voto *n* cuesta `UNIDAD × (n-1)²` drops; la fórmula real está [Abierto].
- **Contra las multicarteras** no ponemos barreras propias. Las desincentivan tres cosas que ya existen: la **reserva de XRP** que XRPL bloquea al activar cada cuenta, el **costo cuadrático** y el **peso ganado** del fan (sección 6). [Decidido]
  - Nota técnica: el voto cuadrático por sí solo premia repartir votos entre varias wallets; el contrapeso real es la reserva de cada cuenta. Conviene medirlo cuando haya datos.
  - Actualización (19 de diciembre de 2026, revisión de ataques): Juan aprobó el **freno por candidato** (el precio sube también con los votos pagados que el candidato ya tiene, de cualquier wallet) y la línea pública: prohibido fingir ser muchos (granjas, bots, cuentas falsas), permitido gastar mucho desde la propia wallet a precio creciente. Pena: una advertencia y luego expulsión con lista negra. Ver DATOS_EN_RED.md y SANCIONES.md.
- **El voto gratis es movible.** [Decidido el 13 de diciembre de 2026] Es como una ficha que el fan puede cambiar de candidato. Al moverlo, el candidato anterior baja exactamente lo que valía ese voto y el nuevo sube lo mismo. En XRPL un voto nunca se borra: moverlo es un voto nuevo que el conteo toma como el vigente, y el anterior queda en la historia. Entre un cambio y otro hay un **tiempo de espera** para evitar abusos (duración [Abierto]).
- **Los votos pagados (revotos) son fijos por temporada.** [Decidido el 13 de diciembre de 2026]
- **El orden oficial sale solo de los votos gratis, uno por fan; los pagados van en una tabla al lado.** [Decidido el 27 de diciembre de 2026] Ver DATOS_EN_RED.md, 4.2.
- **Dos vistas de cada ranking:** el **de hoy** (votos vigentes) y el **histórico de todos los tiempos**. [Decidido el 13 de diciembre de 2026]
- Quién paga la comisión de red del voto gratis: [Abierto].
- Duración de una temporada: [Abierto].

## 3 bis. Ciclo de vida de un ranking

[Decidido el 13 de diciembre de 2026] La discusión fluye gratis en la web y en la cadena queda solo lo que vale la pena pagar.

1. **Postulación:** en el foro de la web convencional (fuera de la cadena), abierta por un periodo de tiempo.
2. **Curado y discusión:** también en el foro; se juntan duplicados, se filtra el spam y se discute cada propuesta.
3. **Votación de apertura:** en su momento, ya en la cadena, con las wallets.
4. **Ranking consolidado:** en palabras del fundador, *"el ranking ya consolidado se podrá votar eternamente según las reglas (los miembros del ranking pueden subir o bajar de posiciones a lo largo de la historia y quedaría su historia también registrada)"*.

Propuestas de Claude, sin decidir todavía: [Propuesta]
- **Huella de la lista final:** guardar en XRPL un hash de la lista final de postulados antes de votar, para que nadie pueda decir que se cambió.
- **Fotos por temporada:** cada voto ya queda en la cadena; además, guardar una foto del ranking al cierre de cada temporada, que se lee y se grafica más fácil.

**Miembros nuevos en rankings consolidados:** [Decidido el 13 de diciembre de 2026] sí, por **rondas periódicas de postulación**. El nuevo miembro **entra desde abajo** del ranking, sin votos heredados; su historia empieza ese día y la de los demás no se toca. Puede subir con votos nuevos o con votos gratis que los fans muevan hacia él (sección 3).

Abierto: [Abierto]
- Cada cuánto hay rondas de miembros nuevos.
- Quién cura al inicio (se asume el equipo del proyecto, ver sección 10 bis) y duración de cada fase.

## 4. Retroalimentación del voto: se celebra votar

Además del FOMO, la recompensa inmediata es **celebrar el acto de votar**: fanfarrias y explosiones de **papel picado** volando por la pantalla. [Decidido]

- **Dos tiempos:** una celebración al firmar y otra mayor cuando el voto queda confirmado en el ledger. [Propuesta]
- **Más grande cuanto más pesa el voto** (revotos más caros, rachas). [Propuesta]
- Debe poder desactivarse el sonido y respetar la preferencia de "reducir movimiento" del sistema.

## 5. Clasificación multidimensional

Basada en el glosario de organización del fundador (orden, categoría, clase, tipo, grado, nivel, ranking).

### 5.1 Dónde vive un candidato (taxonomía)

`Comunidad → Categoría → Clase → Tipo → Candidato (individuo)`

Ejemplo: Fantasía → Personajes → Magos → Magos de memorabilia → Merlín.

### 5.2 Qué se vota (dimensiones)

- **Modelo híbrido que la comunidad va llevando.** [Decidido]
- Cada ranking arranca con **unas pocas dimensiones mínimas fijas** propuestas (por ejemplo: poder, carisma, impacto cultural).
- Las dimensiones pueden **mutar o evolucionar** y **subdividirse**, aumentando los matices de cada participante.
- De todas las dimensiones se saca un **ranking general**.
- Cada candidato muestra un **gráfico de radar** con sus dimensiones.
- Crear, renombrar o dividir una dimensión se decide **también por votación** de la comunidad. [Propuesta]
- Cómo se agregan las dimensiones en el ranking general (promedio, pesos votados, etc.): [Abierto].

### 5.3 Vocabulario

| Término | Significado en voteRanking |
|---|---|
| Orden | Disposición según una regla: el resultado de un ranking. |
| Categoría, clase, tipo | Niveles de agrupación de la taxonomía. |
| Grado | Intensidad de un candidato en una dimensión. |
| Nivel | Escalón dentro de un ranking (top 10, top 100). |
| Ranking | Ordenamiento producido por los votos. |
| Temporada | Periodo tras el cual se renueva el voto gratis. |

## 6. El fan también se rankea

Lo que gana el fan es **su propia posición en un ranking de fans**. [Decidido]

- Es **opcional** para cada fan, **no cuenta el dinero** y **nunca da más peso al voto**: un fan sigue siendo un voto. [Decidido, 21 de diciembre de 2026. Cierra la idea anterior de que el lugar ganado diera más alcance a los votos futuros]
- Dimensiones del fan: **visionario** (apoyó antes a quien después subió), **constante** (vuelve semana tras semana) y **buen jurado** (sus mensajes ayudaron). "Buen jurado" reemplaza a "influyente", porque medir a quién sigue la gente obligaría a rastrearla. [Construido con números de partida: [RANKING_DE_FANS.md](RANKING_DE_FANS.md)]

## 7. Interfaz

**La web es la página insignia y el explorador de voteRanking.** [Decidido el 13 de diciembre de 2026] En palabras del fundador: *"la web misma sería un explorador del voteranking de forma más accesible, ahí se podría interactuar principalmente, y hacer comunidad y sería la página insignia del proyecto con una especie de buscador y tendencias de lo más popular"*.

- **Se navega sin wallet:** buscar, leer y discutir no pide conectar nada; la wallet aparece solo al momento de votar. Cuida la prioridad de accesibilidad (sección 1 bis). [Decidido]
- **Buscador y tendencias** de lo más popular. [Decidido]
- **Índice fuera de la cadena:** el buscador y las tendencias necesitan una base de datos rápida, alimentada por el lector en Python leyendo XRPL; cualquiera podría comprobar los datos contra la cadena. [Propuesta; detalle en `RECURSOS_Y_STACK.md`]
- Interactiva, **colorida y llena de gráficas**.
- **Paradigma visual: "Verbena"**, una noche de feria con papel picado, banderines y marimba. [Decidido por Juan el 15 de diciembre de 2026, entre tres direcciones; reemplaza a la paleta tipo Darcula del 14 de diciembre] Fondo de noche morada; texto color papel; cempasúchil, turquesa y rosa para los tres primeros lugares. Todo texto cumple contraste AA. El detalle está en `IDENTIDAD.md`.
- Pantalla principal: **línea de tiempo** con todos los participantes votados y su ranking mundial.
- Por ranking: barras con el orden actual, evolución de votos y radar por candidato.
- Celebración con papel picado al votar (sección 4).

## 8. Comunidad y difusión

- **Foro de discusión general**, financiado con los mismos recursos del proyecto. [Decidido] Vive en la web convencional, fuera de la cadena, y ahí ocurren las postulaciones, el curado y la discusión (sección 3 bis). [Decidido el 13 de diciembre de 2026]
- **Redes sociales de difusión sin fines de lucro**, creadas y mantenidas con los recursos que se consigan. [Decidido]
- **Publicidad en dos etapas** [Decidido]:
  1. Al principio, redes sociales con enfoque gratuito.
  2. Después, si es viable, campañas más sofisticadas y dirigidas a la comunidad de cada ranking.
- **Cada ranking se comparte solo** [Propuesta]:
  - Enlace propio por ranking, con imagen para redes sociales que muestre el orden actual.
  - Después de votar, una imagen lista para publicar con la posición y un "voté por X".
  - Rankings que se puedan insertar en otros sitios del ecosistema XRPL.
- **Iniciativa de donación voluntaria y gratuita de material** [Decidido]:
  - **Material oficial donado:** por ejemplo, una imagen que el titular de los derechos dona al proyecto con fines de desarrollo o beneficencia, con permiso por escrito.
  - **Fan art donado:** siempre con crédito al autor y **nunca presentado como oficial**.
  - Cada donación se registra con el crédito del autor. [Propuesta; la idea era hacerlo en la cadena, pero la regla 2 de uso del ledger no deja escribir ahí nombres ni alias ([DATOS_EN_RED.md](DATOS_EN_RED.md))]
  - Términos en `docs/legal/licencia-donaciones.md`.

## 9. Economía (se diseña poco a poco)

Notas, no código. Los drops llegan a una cuenta del proyecto y se destinan, en este orden:

1. Mantener y desarrollar el proyecto y pagar un sueldo modesto al equipo.
2. Si hay excedentes: publicidad, redes sociales sin fines de lucro, el foro y pequeñas licencias de propiedad intelectual para mostrar arte oficial.
3. Si aún sobra: beneficencia o desarrollo de nuevas tecnologías.

## 10. Andamiaje legal

Debe ser **autoprotector pero a la vez permisivo**. [Decidido] Los textos en `docs/legal/` son **borradores** para revisión de un abogado:

- `terminos-de-uso.md`: votar no es apostar; el premio es solo la posición.
- `licencia-donaciones.md`: cómo se dona material oficial y fan art.
- `contenido-y-retiro.md`: qué contenido se permite y cómo pedir que se retire.
- `privacidad.md`: qué datos se tratan (las wallets y los votos son públicos en XRPL).

**Licencia del código:** GNU AGPL-3.0, de forma **provisional y pendiente de revisión con un abogado**; ver `docs/LICENCIA-CODIGO.md`. [Decidido, provisional]

## 10 bis. Gobernanza: descentralización progresiva (idea anotada)

[Idea anotada el 13 de diciembre de 2026, sin implementar] En palabras del fundador: *"registra esta iniciativa para que emerja en su momento, por ahora solo anota la idea"*.

- **Al inicio todo es centralizado**, *"hasta entender los efectos de segundo y tercer orden del proyecto y el comportamiento común de la comunidad"*. Cada voto es una transacción pública que cualquiera puede abrir en la cadena desde el primer día; el conteo lo hace el servidor ([DATOS_EN_RED.md](DATOS_EN_RED.md), 4.1).
- **Eventualmente**, *"dejar en manos del fandom la moderación y vigilancia de la discusión civilizada de los tópicos y propuestas"*.
- **El modelo de recompensas para esos moderadores queda pendiente.** [Abierto]
- Ideas de la conversación, para cuando se retome: el primer poder de la comunidad podría ser proponer y aprobar rankings nuevos; la tesorería y las decisiones del proyecto siguen con el fundador hasta madurar. Riesgos a revisar entonces: forma legal en México, que un token de gobernanza cuente como valor, captura por grandes tenedores, lentitud, accesibilidad, y que XRPL no tiene contratos inteligentes como Ethereum.

## 11. Arquitectura

```
[Navegador: Next.js + React + ECharts]
        |  conecta wallet (Xaman) y firma el pago
        v
[XRP Ledger (Testnet al inicio); otras cadenas después]
        |  pagos con memo a la cuenta del proyecto
        v
[Lector en Python: un adaptador por cadena]  -->  [PostgreSQL: bitácora de la cadena, red y rankings]
        |  API HTTP (FastAPI)
        v
[Navegador: rankings, línea de tiempo, celebración]
```

| Pieza | Tecnología | Carpeta |
|---|---|---|
| Interfaz | Next.js, React, TypeScript, ECharts | `frontend/` |
| Wallet | Un conector por familia de cadenas; hoy Xaman | `frontend/lib/wallets/` |
| Adaptadores de cadena | Python; hoy XRPL | `indexer/voteranking_indexer/chains/` |
| Lector y ranking | Python, xrpl-py, FastAPI, PostgreSQL | `indexer/` |
| Diseño y legal | Markdown | `docs/` |

Recursos y tecnologías para crecer: `RECURSOS_Y_STACK.md`. Stack de la alpha y decisiones del 13 de diciembre de 2026 (foro propio, lector en Render, PostgreSQL desde el inicio, foro solo con wallet hasta madurar): `PLAN_ALPHA.md`. Base de datos: Neon; datos voluntarios ligados a la wallet con consentimiento, correo después. [Decidido]

El modelo de datos (red de nodos y relaciones, dimensiones como rankings hermanos, temporadas, voto vigente contra histórico, historia de posiciones y fotos por temporada) **ya está en el código** y se explica en `DATOS_EN_RED.md`. Es un punto de partida: las reglas se pueden ajustar con la experiencia y todo se recalcula desde la cadena. El ranking de fans (`RANKING_DE_FANS.md`) y la Sala del jurado (`FORO_Y_CICLO.md`) también están en el código.

## 12. Puntos abiertos

- Fórmula cuadrática exacta y su unidad en drops.
- Duración de la temporada y quién paga la comisión del voto gratis.
- Cómo se agregan las dimensiones en el ranking general.
- Si las dimensiones se crean y dividen por votación.
- Moderación de postulaciones y del foro: centralizada al inicio; cuándo y cómo pasa al fandom, y cómo se recompensa a sus moderadores (sección 10 bis).
- Cada cuánto hay rondas de miembros nuevos y cuánto dura el tiempo de espera para mover el voto gratis (secciones 3 y 3 bis).
- La huella en XRPL de la lista final de postulados (sección 3 bis) ya está en el código ([FORO_Y_CICLO.md](FORO_Y_CICLO.md)). Las fotos por temporada ya se toman en la base, con una huella que cualquiera puede recalcular; publicar esa en XRPL sigue abierto.
- Revisión legal de la licencia AGPL-3.0 y de si el contenido lleva otra licencia (por ejemplo Creative Commons).
- Jurisdicción y forma legal del proyecto.
- Cuándo entran los contratos inteligentes.
- **Antispam entre cadenas** antes de sumar otra cadena: cómo evitar que una persona vote gratis con wallets de varias cadenas. Ver `MULTICADENA.md` §4.
- Qué cadena se suma primero después de XRPL, si se suma alguna (comparación en `COMPARACION-CADENAS.md`).
