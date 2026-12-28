# Alpha cerrada (último hito del plan)

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

El plan de la alpha (docs/PLAN_ALPHA.md, sección 5) cierra con la **alpha cerrada**: revisión de accesibilidad, avisos legales en borrador, medición con consentimiento y una prueba con un grupo pequeño de fans. Está lista cuando "hay aprendizajes medidos para decidir la beta".

Este documento dice qué ya está, qué falta y qué decide el fundador. Revisado el 17 de diciembre de 2026 y puesto al día el 28 de diciembre con lo que cambió desde entonces.

## 1. Dónde estamos

El 17 de diciembre de 2026 se hizo en el sitio publicado el primer voto gratis y el primer voto pagado reales, con Xaman en la Testnet. El catálogo fundador (42 rankings en inglés y el ranking general) está cargado y en votación. La traducción de mensajes del foro funciona.

| Lo que pide el plan | Estado |
|---|---|
| Revisión de accesibilidad | **Automática en cada cambio:** axe sobre el HTML del servidor y axe en Chromium de verdad (contraste pintado, gráficas, hoja de voto, menú de idioma, celular y teclado). Ver docs/ACCESIBILIDAD.md. **Falta a mano:** lector de pantalla real y teléfono real. |
| Avisos legales en borrador | **Hecho:** términos, privacidad y ayuda en /en/terms, /en/privacy y /en/help (y en los otros idiomas), aviso de prototipo en Testnet en el sitio. Pendiente la revisión de un abogado antes de la beta. |
| Medición con consentimiento | **Hecho:** solo de quien acepta el aviso, sin wallet ni dirección IP, y se borra a los 90 días. Ver [MEDICION.md](MEDICION.md). |
| Datos voluntarios del fan | **Hecho en parte:** hasta tres gustos, idioma, apodo y avatar, todos opcionales. Del rango de edad se guarda solo el rango. País no se pide. Ver [CUENTA.md](CUENTA.md). |
| Prueba con un grupo pequeño de fans | **Lista para empezar:** el enlace de invitación lleva a la bienvenida de `/alpha` (`/en/alpha` o en su idioma). No cierra nada: cualquiera con el enlace entra y el sitio entero sigue abierto, como en la opción 1 de la decisión 1. A quién se invita y cuándo lo decide el fundador. |

## 2. Lo que decide el fundador

### Decisión 1. Quién entra y cómo se le invita

El sitio ya es público y está en la Testnet, sin dinero real.

1. **Enlace privado, sin candado.** Se invita a 10 a 20 personas por mensaje con el enlace del sitio y la guía de la wallet. Cualquiera que llegue puede votar. Es lo más simple y lo que menos estorba para medir la experiencia de votar.
2. **Lista de wallets.** Navegar sigue abierto a todos, pero votar y escribir en el foro solo con las wallets de una lista que guarda el lector (una variable en Render). Cada invitado manda antes su dirección de Testnet. Protege el foro del spam, pero agrega un paso.
3. **Códigos de invitación.** Cada invitado recibe un código que activa su wallet la primera vez. Es lo más cerrado y lo que más hay que construir.

Recomendación: la 1, porque es Testnet sin dinero y lo que se quiere aprender es si un fan nuevo vota en pocos toques. Si aparece spam, la 2 se puede agregar después sin cambiar nada más.

### Decisión 2. Cómo se mide el uso (decisión de arquitectura)

El plan pide "medición básica y respetuosa de uso, con consentimiento, para aprender (sin vender ni compartir datos)".

1. **Medición propia en la base.** Un aviso pide permiso la primera vez; solo si el fan acepta, el sitio manda al lector unos pocos eventos sin IP ni nombre (página vista por tipo, hoja de voto abierta, voto firmado, voto confirmado, voto fallido y en qué paso, compartir). Se guardan en Neon con fecha y se borran a los 90 días. No hay terceros. Hay que construirla y sumarla al aviso de privacidad.
2. **Vercel Web Analytics.** Viene con Vercel y no usa cookies, pero cuenta solo visitas por página (no el camino del voto) y los datos quedan en Vercel. El plan Hobby tiene un límite de eventos que no se revisó hoy.
3. **Sin medición automática.** Se aprende de la cadena (votos), del foro y de una encuesta corta a los invitados.

Recomendación: la 1, porque es la única que mide en qué paso del voto se queda la gente, que es justo lo que hay que decidir para la beta.

### Decisión 3. Datos voluntarios del fan

El plan dice que en la alpha los datos voluntarios (edad, país, gustos) se ligan a la wallet con consentimiento. Son datos personales. Cuando se escribió esta decisión, los términos provisionales permitían menores de 13 con permiso de sus padres; desde que hay cuenta, el sitio no la abre con menos de 13 y solo guarda un rango de edad, sin país ([CUENTA.md](CUENTA.md)).

1. **Dejarlo para después de la alpha**, cuando el abogado revise la privacidad.
2. **Lo mínimo ahora:** país y rango de edad (por ejemplo, 13 a 17, 18 a 24...), opcionales, borrables por el fan.
3. **Todo lo del plan ahora:** edad, país y gustos.

Recomendación: la 1, porque no hace falta para aprender del voto y toca la revisión legal que sigue pendiente.

### Decisión 4. Con qué se decide la beta

Propuesta de lo que se mira al final de la alpha (el fundador ajusta las cifras):

- De los invitados que entran, cuántos terminan su primer voto gratis.
- Cuánto tardan desde que abren el sitio hasta que el voto queda confirmado.
- En qué paso se quedan los que no terminan (crear wallet, faucet, firmar, confirmar).
- Cuántos votos fallan y por qué.
- Qué dicen en una encuesta corta: qué tan fácil fue, qué los confundió, si volverían.

### Otras decisiones pendientes que no frenan la alpha

Siguen abiertas y no hace falta resolverlas para empezar, porque en la Testnet no hay dinero real: valor de la unidad de precio, antispam entre wallets, curva de precios y el ranking de estreno por región. El dominio propio ya está: `voteranking.app` se compró el 23 de diciembre de 2026 ([DOMINIO.md](DOMINIO.md)).

## 3. Para los invitados

Lo que necesita cada invitado:

1. El enlace de invitación, `voteranking.app/en/alpha` (o en su idioma), y la guía de la wallet (/en/guide/wallet o en su idioma).
2. Xaman en su teléfono con una cuenta de Testnet y XRP de prueba del faucet.
3. Un lugar para contar lo que vio: por ahora, Contact con el motivo "Something isn't working" (en español, "Algo no funciona"), o la encuesta que se decida.

## 4. Lo que se revisa a mano durante la alpha

- Lector de pantalla real en el flujo completo de voto: NVDA en Windows, VoiceOver en iPhone, TalkBack en Android.
- Teléfono real: tamaño de los toques, zoom al 200 %, el botón de Xaman y la vuelta al sitio después de firmar.
- La imagen del podio al compartir en una red social de verdad.
- Los sonidos y la música, que todavía nadie escuchó en el sitio.
