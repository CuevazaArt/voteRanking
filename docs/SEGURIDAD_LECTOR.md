# Seguridad del lector: escrituras solo por la web y límite por visitante

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Decidido por el fundador el 15 de diciembre de 2026, en la revisión general del proyecto: el lector en Render solo acepta escrituras del foro y del formulario de contacto que llegan por el puente de la web, y limita cuántas acepta de cada visitante. Las lecturas (rankings, gráficas, foro público) siguen abiertas para todos.

## Por qué

El lector tiene una dirección pública. Sin este freno, cualquiera podía llamarlo directo, saltándose la web, y así:

- llenar el tope global de 5000 retos de entrada y dejar a todos sin poder entrar al foro;
- inventar la cabecera de visitante del formulario de contacto y agotar los mensajes del día.

## Cómo funciona

1. **Llave del puente.** La web (servidor de Vercel) y el lector comparten un secreto, `VR_BRIDGE_KEY`. El puente del foro (`frontend/app/api/forum/[...path]/route.ts`) lo manda en la cabecera `X-VR-Puente` en cada escritura. Con la llave puesta, el lector responde `403 bridge_only` a cualquier escritura en `/jury-room/...` que no la traiga. La llave nunca llega al navegador.
2. **Visitante.** El puente le dice al lector desde dónde escribe la persona (`X-VR-Visitante`, la dirección que Vercel ve). Con llave, el lector puede fiarse de ese dato.
3. **Límite por visitante** (`indexer/voteranking_indexer/limits.py`), provisional:
   - 20 retos de entrada cada 10 minutos;
   - 60 escrituras del foro o del contacto cada 10 minutos.
   Al pasarlo, el lector responde `429 slow_down` con `Retry-After` (`rate_limited` queda para los topes del día). Vive en memoria: si el lector se reinicia, las cuentas empiezan de cero.
4. **Lo único que se escribe sin la llave: los avisos de Xaman** (`POST /xaman/notice`). Los manda Xaman y no la web. Sin la firma hecha con el "API Secret" no hacen nada, y con ella solo hacen mirar antes una solicitud ([AVISOS_DE_XAMAN.md](AVISOS_DE_XAMAN.md)).
5. **Documentación de la API oculta.** `/docs`, `/redoc` y `/openapi.json` solo existen si `VR_API_DOCS=1`. En producción van apagadas.
6. **Cuerpo grande.** El puente rechaza antes de leerla una escritura que anuncia más de 64 KB.

## Cómo activarlo (pasos tuyos)

El cambio no rompe nada mientras la llave no esté puesta: sin `VR_BRIDGE_KEY`, el lector acepta escrituras como antes (y deja un aviso en su log). Para activarlo:

1. Genera una llave larga y aleatoria (por ejemplo, con el generador de Bitwarden, 40 caracteres) y guárdala en Bitwarden.
2. **Primero Vercel:** proyecto `voteranking` → Settings → Environment Variables → `VR_BRIDGE_KEY` con ese valor, para Production y Preview. Sin `NEXT_PUBLIC_`. Vuelve a publicar.
3. **Después Render:** servicio `voteranking-lector` → Environment → `VR_BRIDGE_KEY` con el mismo valor.

En ese orden, porque si el lector exige la llave antes de que la web la mande, el foro y el contacto dejan de poder escribir. Si algún día hay que rotarla: pon la nueva en Vercel, publica, y luego cámbiala en Render.

## Fase 1 de la revisión de ataques (19 de diciembre de 2026)

Endurecimiento acordado con Juan ("endureceremos durante la alpha activa y beta"); los números son provisionales.

- **Límite de lecturas por visitante** (hallazgo A3): 300 lecturas por minuto y 40 búsquedas por minuto (`VR_LECTURAS_POR_MINUTO`, `VR_BUSQUEDAS_POR_MINUTO`; 0 lo apaga). El visitante es la primera dirección de `X-Forwarded-For`, que pone Render; vive solo en memoria, nunca en la base. El servidor de la web lee con la llave del puente (`VR_BRIDGE_KEY`). Cuando arma una página no tiene límite, porque lee por todos. Cuando pasa la lectura de una persona (`/api/forum/…`) manda también su huella de visitante, y el límite es el de esa persona.
- **Caché corto** (A3): las lecturas públicas (rankings, portada, tendencias, línea de tiempo, red, búsqueda, configuración) se contestan de memoria hasta 60 segundos (`VR_CACHE_SEGUNDOS`; 0 lo apaga). Se vacía solo con un voto nuevo, un recálculo o una escritura aceptada que cambie algo público, así que nadie ve la tabla vieja después de votar. La medición, el contacto y los reportes de un toque no lo vacían: si lo hicieran, bastaría con mandarlos sin parar para anular el caché. Nunca guarda la wallet de nadie, el veredicto de un voto ni el foro. La cabecera `X-VR-Cache` dice `hit` o `miss`.
- **Aviso de cuota de Neon** (A3): el flujo `.github/workflows/neon-cuota.yml` lee cada día las horas de cómputo del mes y abre un issue si pasan la mitad de la cuota gratis o si al ritmo actual se acabarían. Necesita los secretos de GitHub `NEON_API_KEY` y `NEON_PROJECT_ID` (primero en Bitwarden).
- **Respaldo diario cifrado** (M1): `.github/workflows/respaldo.yml` guarda cada día un `pg_dump` cifrado con AES-256 en un almacén privado, por 14 días. Desde el 28 de diciembre de 2026 ya no queda como artefacto de GitHub: en un repositorio público lo bajaba cualquiera con cuenta, y solo lo cuidaba la frase. Necesita `RESPALDO_DATABASE_URL` (mejor un rol de solo lectura), `RESPALDO_FRASE` y los cuatro secretos del almacén. Cómo se prepara y cómo se restaura: [RESPALDO.md](RESPALDO.md).
- **Sesión de equipo de 12 horas** (A4): moderadores y admin vuelven a firmar cada 12 horas; los fans siguen con 30 días.
- **Cupo aparte para avisos legales** (M2): los mensajes de retiro y privacidad tienen su propio tope diario (100), así que llenar el formulario con otros motivos no los bloquea.
- **Texto invisible** (27 de diciembre de 2026): lo que escriben los fans se guarda sin los caracteres que no se ven y sirven para esconder órdenes a un asistente de IA o para voltear el texto (`limpio.py`). Ver [AGENTES.md](AGENTES.md), sección 5.

## La cuenta del fan (21 de diciembre de 2026)

Entrar con una sola firma, el comprobante de Xaman y el permiso para pagar tienen su propio documento, con la tabla de qué se revisa y qué ataque frena: [CUENTA.md](CUENTA.md).
