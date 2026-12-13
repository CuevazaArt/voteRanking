# voteRanking: documento de diseño

> Versión 0.4, diciembre 2026. Nombre provisional del proyecto.
>
> Convención: **[Decidido]** lo acordó el fundador; **[Propuesta]** está sugerido y falta confirmarlo; **[Abierto]** está por decidir.

## 1. Visión

voteRanking quiere ser **"el Polymarket del rankeo"**: una plataforma de **clasificación y ordenación colectiva**. [Decidido]

- Las **comunidades de fans** crean rankings sobre lo que les importa. El tema puede ser trivial ("¿qué mago de la memorabilia es más poderoso?"): la relevancia la pone el fan.
- Cualquiera puede **postular** candidatos y los fans **votan**.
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

## 3. Cómo funciona un voto

1. El fan conecta su wallet (primero **Xaman**; después GemWallet, Crossmark u otras).
2. Elige un candidato (y, cuando existan, la dimensión que vota; sección 5).
3. Firma un **pago de XRPL** a la cuenta del proyecto con un **memo** que identifica el voto.
4. El **lector de la cadena** (Python) ve el pago, lo valida y recalcula los rankings.

### Formato del memo (v0)

`MemoType` = `voteRanking/v0` (en hexadecimal) y `MemoData` = JSON:

```json
{"c": "magos", "r": "mas-poderoso", "k": "merlin"}
```

`c` comunidad, `r` ranking, `k` candidato. Una versión futura añadirá la dimensión votada.

### Costo y reglas del voto

- **Un voto gratis por wallet, por ranking y por temporada.** [Decidido] Sin requisito de antigüedad de la wallet por ahora, porque todavía hay pocas wallets. [Decidido]
- **Revotar cuesta de forma cuadrática** en drops, lo que frena el spam. [Decidido] En el código de prueba el voto *n* cuesta `UNIDAD × (n-1)²` drops; la fórmula real está [Abierto].
- **Contra las multicarteras** no ponemos barreras propias. Las desincentivan tres cosas que ya existen: la **reserva de XRP** que XRPL bloquea al activar cada cuenta, el **costo cuadrático** y el **peso ganado** del fan (sección 6). [Decidido]
  - Nota técnica: el voto cuadrático por sí solo premia repartir votos entre varias wallets; el contrapeso real es la reserva de cada cuenta. Conviene medirlo cuando haya datos.
- Quién paga la comisión de red del voto gratis: [Abierto].
- Duración de una temporada: [Abierto].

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

- Se premia a quien **apoyó temprano** a candidatos que después subieron. [Propuesta]
- Dimensiones del fan: **visionario** (apoya antes), **constante** (vota cada temporada), **influyente** (otros le siguen). [Propuesta]
- Ese peso ganado puede dar más alcance a sus votos futuros, sin cobrarle más. [Propuesta]

## 7. Interfaz

- Interactiva, **colorida y llena de gráficas**.
- Pantalla principal: **línea de tiempo** con todos los participantes votados y su ranking mundial.
- Por ranking: barras con el orden actual, evolución de votos y radar por candidato.
- Celebración con papel picado al votar (sección 4).

## 8. Comunidad y difusión

- **Foro de discusión general**, financiado con los mismos recursos del proyecto. [Decidido]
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
  - Cada donación se registra en la cadena con el crédito del autor. [Propuesta]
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

## 11. Arquitectura

```
[Navegador: Next.js + React + ECharts]
        |  conecta wallet (Xaman) y firma el pago
        v
[XRP Ledger (Testnet al inicio); otras cadenas después]
        |  pagos con memo a la cuenta del proyecto
        v
[Lector en Python: un adaptador por cadena]  -->  [SQLite, cada voto con su cadena]
        |  API HTTP (FastAPI)
        v
[Navegador: rankings, línea de tiempo, celebración]
```

| Pieza | Tecnología | Carpeta |
|---|---|---|
| Interfaz | Next.js, React, TypeScript, ECharts | `frontend/` |
| Wallet | Un conector por familia de cadenas; hoy Xaman | `frontend/lib/wallets/` |
| Adaptadores de cadena | Python; hoy XRPL | `indexer/voteranking_indexer/chains/` |
| Lector y ranking | Python, xrpl-py, FastAPI, SQLite | `indexer/` |
| Diseño y legal | Markdown | `docs/` |

Las dimensiones, temporadas, el ranking de fans y el foro **todavía no están en el código**; son el siguiente paso y cambian el modelo de datos, así que se decidirán antes de construirlos.

## 12. Puntos abiertos

- Fórmula cuadrática exacta y su unidad en drops.
- Duración de la temporada y quién paga la comisión del voto gratis.
- Cómo se agregan las dimensiones en el ranking general.
- Si las dimensiones se crean y dividen por votación.
- Cómo se calcula el ranking de fans.
- Moderación de postulaciones y del foro.
- Revisión legal de la licencia AGPL-3.0 y de si el contenido lleva otra licencia (por ejemplo Creative Commons).
- Jurisdicción y forma legal del proyecto.
- Cuándo entran los contratos inteligentes.
- **Antispam entre cadenas** antes de sumar otra cadena: cómo evitar que una persona vote gratis con wallets de varias cadenas. Ver `MULTICADENA.md` §4.
- Qué cadena se suma primero después de XRPL, si se suma alguna (comparación en `COMPARACION-CADENAS.md`).
