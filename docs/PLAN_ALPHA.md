# voteRanking: plan de la versión alpha

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

> Propuesta, 13 de diciembre de 2026. Cierra la etapa conceptual (tag `v0.1.0-concepto`) y abre la planeación de la alpha.
>
> Actualizado el mismo día con las decisiones del fundador (sección 3). Lo marcado **[Recomendación]** lo decide el fundador; las decisiones grandes de arquitectura no se construyen sin su visto bueno. Se apoya en `DISENO.md` (v0.6), `RECURSOS_Y_STACK.md` y `MULTICADENA.md`. Los temas de legalidad, derechos de autor y manejo de datos se documentan aparte, en un documento interno privado; aquí solo se nombran.

## 1. Conclusiones de la etapa conceptual

1. **Qué es:** unos "Óscar públicos y perpetuos". Las comunidades de fans postulan, discuten y votan rankings de lo que les importa; los rankings consolidados se siguen votando para siempre y guardan su historia.
2. **Cómo se siente:** la "fiesta de los gráficos coloridos". Gráficas animadas e interactivas, celebración con papel picado y fanfarrias al votar. La accesibilidad y la experiencia de votar van primero.
3. **Cómo se organiza:** una **red multidimensional** de clasificaciones, no un árbol fijo. El "bosque" (rubro, árboles, ramas, hojas, subcategorías como voz o baile) es solo un ejemplo; caben muchas formas de organizar y graficar.
4. **Ciclo de un ranking:** postulación en el foro web, curado y discusión, votación en la cadena, ranking consolidado votable para siempre.
5. **Cadena:** solo XRPL, Testnet y Xaman primero; núcleo listo para sumar cadenas después. **Sin token propio**: se vota con XRP.
6. **La web es el explorador:** se navega, busca y discute sin wallet; la wallet aparece solo al votar.
7. **Gobierno:** centralizado al inicio; moderación por el fandom y DAO quedan anotadas para después.
8. **Valor de la plataforma:** los votos son públicos en la cadena; el valor privado está fuera de la cadena (índice, análisis, estudios con IA). El uso de mercado, si llega, sería solo con datos agregados y anónimos y con consentimiento; sigue en discusión.
9. **Legalidad y privacidad desde el diseño:** se consideran en cada decisión desde hoy; los textos formales se escriben después con un abogado.

## 2. Stack recomendado, pieza por pieza

La regla es **pocas piezas, y cada una crece cambiando de plan, no de tecnología**. Se respeta el código que ya existe (`frontend/` en Next.js y `indexer/` en Python).

```
[Navegador] --(explora sin wallet)--> [Web: Next.js en Vercel] --(firma del voto)--> [Xaman] --> [XRPL Testnet]
                                           |                                                     |
                                           v                                                     v
                                 [PostgreSQL en Neon] <------- escribe votos -------- [Lector Python + API, siempre encendido]
                                           |
                                 [Imágenes en Cloudflare R2]
```

### 2.1 Web insignia: Next.js en Vercel
- **Qué hace:** el explorador (portada con tendencias, buscador, páginas de cada ranking), las gráficas, el flujo de voto con Xaman y el foro.
- **Por qué:** ya está escrita en Next.js, React y TypeScript con ECharts. Vercel es la casa natural de Next.js: cada cambio en GitHub sale publicado solo, con vista previa por rama.
- **Cómo escala:** las páginas de rankings se guardan en la CDN y se refrescan cada pocos segundos; más tráfico es más plan, no otra tecnología. Cada lectura se guarda 15 segundos; la primera visita después de eso espera la nueva en vez de ver la vieja, y si el lector no contesta ve la última que hubo (`lib/alDia.ts`).
- **Gráficas:** ECharts cubre barras, línea de tiempo, radar y **grafos de red** (para la red multidimensional). La celebración ya existe en `lib/celebrate.ts`.

### 2.2 Lector de la cadena y API: Python en un servidor pequeño siempre encendido
- **Qué hace:** lee los pagos con memo que llegan a la cuenta del proyecto en XRPL, valida cada voto, recalcula rankings y responde a la web con FastAPI.
- **Por qué:** ya existe (`indexer/`, con xrpl-py, FastAPI y pruebas). Debe estar siempre leyendo, por eso no va en funciones que se apagan.
- **Cómo escala:** primero se separa el lector de la API; luego un lector por cadena y varias copias de la API.

### 2.3 Base de datos: PostgreSQL administrado
- **Qué guarda:** votos indexados, rankings y su historia, fotos por temporada, tendencias, búsqueda, foro, roles y registro de moderación.
- **Por qué:** con foro, la web y el lector escriben a la vez, y eso pide una base de verdad. Desde el hito 1 el lector ya guarda todo en PostgreSQL; el modelo está explicado en [DATOS_EN_RED.md](DATOS_EN_RED.md).
- **Modelo de datos en red, no en árbol:** elementos (nodos) y relaciones (aristas con tipo: "pertenece a", "es subcategoría de", "compite en"). Así caben el bosque y cualquier otra forma de organizar sin rehacer tablas.
- **Cómo escala:** subir tamaño; réplicas de solo lectura para el explorador; buscador dedicado (Meilisearch o Typesense) cuando Postgres ya no alcance.

### 2.4 Imágenes: Cloudflare R2
- Arte donado y tarjetas para redes sociales. Se paga por espacio y la salida de datos no cuesta.

### 2.5 Wallet: Xaman en Testnet
- Ya conectada en `lib/wallets/xaman.ts`. Sirve para votar y para iniciar sesión en el foro firmando un mensaje, sin contraseñas.

### 2.6 Lo que no entra todavía
Caché dedicada (Redis), buscador dedicado, colas de trabajos, nodo propio de XRPL, contratos inteligentes y otras cadenas. Se suman cuando una medida lo pida.

## 3. Las seis decisiones: lo que decidió el fundador

| Decisión | Estado | Detalle |
|---|---|---|
| Neon o Supabase | **[Decidido] Neon** | El fundador preguntó por la cuenta clásica con correo para captar datos voluntarios. Se decidió: en la alpha, los datos voluntarios (edad, país, gustos) se ligan a la wallet con consentimiento, y la base queda lista para sumar cuentas con correo después. |
| Foro propio o Discourse | **[Decidido] Foro propio** | En palabras del fundador, "para mayor potencia y control". |
| Dónde vive el lector | **[Decidido] Render** | Le quita trabajo a un equipo pequeño. Servicio de $7 al mes en la alpha. |
| Escribir en el foro | **[Decidido] Solo con wallet hasta alcanzar madurez** | Leer y explorar siguen sin wallet. |
| Cuándo pasar a PostgreSQL | **[Decidido] Desde el inicio** | Facilita transiciones y costos después, y deja experiencia en su uso. En el hito 1 se retiró SQLite por completo: también las pruebas corren contra PostgreSQL. |
| Miembros nuevos en un ranking consolidado | **[Decidido] Sí, por rondas periódicas, entrando desde abajo** | Sin votos heredados; su historia empieza ese día. Cada cuánto hay rondas: [Abierto]. |

### 3.1 Modelo de voto aceptado

Al hablar de los miembros nuevos surgió si el fan puede mover su voto. Se aceptó este modelo: [Decidido]

- **Voto gratis movible.** Es una ficha que el fan puede cambiar de candidato. Al moverlo, el anterior baja exactamente lo que valía ese voto y el nuevo sube lo mismo.
- **Cómo funciona en XRPL:** un voto en la cadena no se borra nunca. Mover el voto es enviar un voto nuevo que el conteo toma como el vigente; el anterior queda en la historia. El lector solo tiene que quedarse con el último voto gratis de cada wallet por ranking y temporada.
- **Tiempo de espera** entre un cambio y otro, para evitar abusos (duración [Abierto]).
- **Votos pagados fijos por temporada.**
- **Dos vistas del ranking:** el **de hoy** (votos vigentes) y el **histórico de todos los tiempos** (todo lo que se votó).

Implicaciones para la alpha: el esquema guarda cada voto con su momento y marca cuál está vigente; el lector rechaza un cambio hecho antes de que pase el tiempo de espera; las páginas de ranking muestran las dos vistas y la línea de tiempo enseña cómo se mueven los votos.

## 4. Alcance de la alpha

**Objetivo:** probar con un grupo pequeño de fans el ciclo completo de un ranking y la experiencia de votar, en Testnet.

**Entra:**
- XRPL **Testnet** con **Xaman**; XRP de prueba del faucet, sin dinero real.
- Explorador sin wallet: portada con tendencias, buscador, páginas de ranking.
- Gráficas: barras, línea de tiempo, radar por candidato y una primera vista de **red** (grafo) para la organización multidimensional.
- Voto con Xaman y celebración en dos tiempos (al firmar y al confirmarse), con opción de quitar sonido y respeto a "reducir movimiento".
- Foro con inicio de sesión por wallet: postulaciones, curado por el equipo, discusión, botón de reportar, cola y registro de moderación, roles (fan, moderador, admin).
- Ciclo de vida completo: postulación, curado, huella de la lista final en XRPL, votación, ranking consolidado con historia y foto por temporada.
- Voto gratis movible con tiempo de espera, votos pagados fijos por temporada y las dos vistas del ranking (hoy e histórico).
- Unas pocas dimensiones fijas por ranking (sin votar cambios de dimensión todavía).
- Imagen para compartir en redes tras votar.
- Revisión de accesibilidad (pautas WCAG 2.1 AA) y diseño pensado primero para celular.
- Aviso de privacidad y términos en borrador visibles en el sitio, con aviso claro de prototipo.
- Medición básica y respetuosa de uso, con consentimiento, para aprender (sin vender ni compartir datos).
- Datos voluntarios del fan (edad, país, gustos) ligados a su wallet, solo con consentimiento; la base queda lista para sumar cuentas con correo después. **Cambió con la cuenta:** hoy se guarda solo un rango de edad y tres gustos, sin país ni edad exacta ([CUENTA.md](CUENTA.md)).

**No entra:**
- Red principal de XRPL ni dinero real; otras cadenas; contratos inteligentes.
- Token propio (descartado), DAO y moderación por el fandom.
- Ranking de fans completo (a lo sumo una vista simple de "visionario").
- Productos de datos de mercado y análisis con IA (solo se deja el modelo de datos preparado y el consentimiento en el diseño).
- Participación de titulares de derechos (IP), apps móviles nativas y publicidad pagada.

## 5. Plan de desarrollo por hitos

Cada hito termina con algo que se puede usar. No se fijan fechas: el ritmo depende del tiempo disponible del fundador.

| Hito | Entregables | Listo cuando |
|---|---|---|
| **0. Cimientos** | PR de `primera-version` a `main`; pruebas automáticas en GitHub; vista previa en Vercel; lector en Render; base en Neon | Cada cambio sale publicado solo y las pruebas pasan |
| **1. Datos en red** | Esquema en Postgres con nodos y relaciones, temporadas, fotos por temporada, historia de posiciones y voto vigente contra histórico; migración desde SQLite. **Construido en diciembre de 2026:** ver [DATOS_EN_RED.md](DATOS_EN_RED.md) | El lector guarda votos en Postgres y se puede reconstruir todo leyendo la Testnet |
| **2. Explorador** | Portada con tendencias, buscador, páginas de ranking con barras, línea de tiempo, radar y vista de red. **Construido en diciembre de 2026**, con el paradigma provisional de temporadas trimestrales y 7 días de espera (ver [DATOS_EN_RED.md](DATOS_EN_RED.md), 4.8) | Alguien sin wallet encuentra un ranking y entiende su historia |
| **3. Voto y fiesta** | Flujo de voto con Xaman pulido, mover el voto gratis con tiempo de espera, guía para crear wallet de prueba, celebración en dos tiempos, imagen para compartir. **Construido en diciembre de 2026.** Desde el 17 de diciembre se vota con Xaman en la Testnet en el sitio publicado ([ALPHA_CERRADA.md](ALPHA_CERRADA.md)). El "modo práctica" queda solo para cuando falta la clave de Xaman, como al trabajar en local (ver [VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md)). Subhito: identidad visual propia y sonidos con archivos sobre la base de [SONIDO_Y_ANIMACION.md](SONIDO_Y_ANIMACION.md) | Un fan nuevo vota en pocos toques desde el celular |
| **4. Foro y ciclo** | Inicio de sesión con wallet, postulación, curado, moderación, huella de la lista final en XRPL, rondas para miembros nuevos. **Construido en diciembre de 2026:** la huella va en un AccountSet sin cambios (un pago a sí misma no se puede en XRPL). Lo que falta verificar con Xaman de verdad está en [FORO_Y_CICLO.md](FORO_Y_CICLO.md), sección 7 | Un ranking recorre el ciclo completo de punta a punta |
| **5. Alpha cerrada** | Revisión de accesibilidad, avisos legales en borrador, medición con consentimiento, prueba con un grupo pequeño de fans. **Arrancado en diciembre de 2026:** qué está, qué falta y qué decide el fundador en [ALPHA_CERRADA.md](ALPHA_CERRADA.md) | Hay aprendizajes medidos para decidir la beta |

Después de la alpha: beta pública en Testnet o red principal, según lo aprendido, con revisión legal previa y las decisiones fiscales pendientes.

## 6. Costos asociados

Precios revisados el 13 de diciembre de 2026 en páginas oficiales (fuentes al final). En dólares, sin impuestos; cambian seguido, conviene revisarlos antes de contratar.

### 6.1 Infraestructura mensual por etapa

| Pieza | Alpha (Testnet, pocos fans) | Beta pública (miles de usuarios) | Red principal y crecimiento |
|---|---|---|---|
| Web (Vercel) | $0, plan Hobby | $20, plan Pro (incluye $20 de uso) | $20 + uso extra; cientos a gran escala |
| Lector + API (Render) | $7 (512 MB) | $7 a $25 | Varias máquinas, cientos |
| Base (Neon) | $0, plan Free (1 GB por proyecto) | Por uso: $0.106 por hora de cómputo y $0.35 por GB-mes; decenas de dólares | Cientos, con réplicas |
| Imágenes (R2) | $0 (10 GB gratis) | Centavos a pocos dólares | Decenas |
| Alertas de errores | Plan gratis de una herramienta como Sentry (no verificado hoy) | Igual o pocos dólares | Decenas |
| **Total aproximado** | **unos $7 al mes** | **$30 a $80 al mes** | **$150 en adelante, según tráfico** |

Notas:
- Con Hetzner en vez de Render, la alpha baja a unos €5.49 al mes.
- Vercel Hobby no permite comprar más uso y Vercel presenta Pro como el plan para negocios; conviene pasar a Pro antes de recibir dinero real.
- Si Neon Free se queda corto, su plan de pago no tiene mínimo mensual.

### 6.2 Costos únicos o anuales
- **Dominio:** `voteranking.app` se compró el 23 de diciembre de 2026 en Cloudflare ([DOMINIO.md](DOMINIO.md)). Cloudflare Registrar cobra el precio del registro sin margen; lo que se pagó no está anotado en las guías.
- **Revisión legal** (términos, privacidad, licencia, forma legal): por cotizar con un abogado; no hay precio de referencia confiable.
- **Registro de marca** del nombre, si se decide: por cotizar.

### 6.3 XRP: Testnet contra red principal
- **Testnet:** gratis. El XRP de prueba sale del faucet y no vale dinero.
- **Red principal (después de la alpha):** la cuenta del proyecto debe guardar la reserva de XRPL, hoy **1 XRP por cuenta más 0.2 XRP por objeto** que posea. Cada fan paga la reserva de su propia wallet.
- **Comisión de red:** el mínimo es **10 drops (0.00001 XRP)** por transacción y puede subir con la carga de la red. Si el proyecto paga la comisión del voto gratis o publica huellas de listas, el costo por transacción es muy bajo.

### 6.4 Desarrollo
El desarrollo se hace con **Claude Duet** mientras dure el crédito disponible, y después con **Claude Code**. Sus precios no se incluyen aquí.

### 6.5 Lo que no se pudo verificar
- **Xaman para desarrolladores:** su página y su documentación mencionan límites de uso de la API, pero no publican precios ni planes. Conviene revisarlo en la consola de desarrolladores de Xaman antes de la beta.
- Precio exacto del dominio y del plan gratis de alertas de errores.

## 7. Lo que decide el fundador

1. Cada cuánto hay rondas de miembros nuevos y cuánto dura el tiempo de espera para mover el voto.
2. El alcance de la alpha (sección 4): qué sumar o quitar.
3. Si se abre ya el PR de `primera-version` a `main` (hito 0). Hecho: se fusionó el 13 de diciembre de 2026 (PR 1).

## Fuentes (consultadas el 13 de diciembre de 2026)

- Vercel, precios: https://vercel.com/pricing
- Neon, precios: https://neon.com/pricing
- Supabase, precios: https://supabase.com/pricing
- Render, precios: https://render.com/pricing
- Hetzner Cloud, Regular Performance: https://www.hetzner.com/cloud/regular-performance/
- Cloudflare R2, precios: https://developers.cloudflare.com/r2/pricing/
- Cloudflare Registrar, `.com`: https://www.cloudflare.com/application-services/products/registrar/buy-com-domains
- XRPL, reservas: https://xrpl.org/docs/concepts/accounts/reserves
- XRPL, costo de transacción: https://xrpl.org/docs/concepts/transactions/transaction-cost
- Xaman, desarrolladores: https://xaman.app/developers y https://docs.xaman.dev/
