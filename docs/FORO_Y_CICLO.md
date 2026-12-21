# Foro y ciclo

El foro propio de voteRanking y el ciclo de vida de cada ranking, de la postulación a la lista final con su huella en XRPL. Construido en diciembre de 2026, sin cuentas todavía: lo que depende de Xaman y de la Testnet está escrito pero **falta probarlo de verdad** (ver "Lo que falta verificar").

## 1. Lo que decidió Juan (13 de diciembre de 2026, "Construye con las cuatro")

1. **Dónde vive.** El foro está en el mismo servicio de Python (Render) y la misma base PostgreSQL. La web habla con él a través de un puente en `/api/foro/...`, así la sesión es una cookie del propio sitio (HttpOnly) y nunca queda en JavaScript.
2. **Inicio de sesión con wallet.** El servidor da un reto de un solo uso; la wallet lo firma sin enviarlo ni pagar; el servidor revisa la firma y abre una sesión de 30 días. No hay secretos de Xaman en el servidor. **Desde el 21 de diciembre de 2026, con Xaman basta la firma que conecta la wallet:** ver [CUENTA.md](CUENTA.md).
3. **Moderación.** Roles fan, moderación y admin. El admin se define por wallet (`VR_ADMIN_WALLETS`) y nombra a moderación. Se publica primero y se modera después: con 3 reportes (de wallets con algo de antigüedad, ver la sección 3) un mensaje se oculta hasta que alguien lo revise; nada se borra, solo se oculta, y todo queda en un registro público. Hay límite diario por wallet.
4. **Qué va a la cadena.** Solo la huella SHA-256 de la lista final de cada ronda, firmada por Juan desde Xaman con la cuenta del proyecto. El contenido del foro nunca va a la cadena.

**Corrección importante:** se habló de publicar la huella con "un pago de 1 drop a sí misma", pero XRPL rechaza un pago a la misma cuenta. Se publica con un **AccountSet sin cambios** que lleva la huella en el memo. Solo cuesta la comisión de red (unos 0.00001 XRP en la Testnet) y no cambia nada de la cuenta; el lector rechaza un AccountSet que cambie algo.

## 2. Decisiones menores (provisionales, se ajustan con la experiencia)

- **Curación:** 7 días después de los 14 de postulación.
- **Límites diarios por wallet:** 5 hilos, 40 mensajes, 5 postulaciones, 20 reportes.
- **Lista fundadora:** necesita al menos 2 candidatos aprobados.
- **Rondas de miembros nuevos:** se abren solas al empezar cada temporada (desde la 2), cuando alguien visita el foro o el ranking, no desde el lector de la cadena, para que la base pueda dormir.
- **Entrada de práctica:** solo con `VR_FORUM_PRACTICE=1`. Apagada por defecto y nunca en Render. Sin firma nadie tiene poderes de equipo: el admin no puede entrar así, quien entra así es fan en esa sesión, y al apagar la práctica esas sesiones dejan de valer.
- Solo se aceptan firmas con la **llave maestra** de la wallet (no llaves regulares todavía). Al entrar, el lector consulta la cuenta en XRPL: debe existir y no tener la llave maestra desactivada.
- **Retos de entrada:** uno vivo por wallet (pedir otro reemplaza al anterior) y un tope total, para que nadie llene la base pidiendo retos.

## 3. Moderación más firme (15 de diciembre de 2026)

Decisiones del dueño para que la moderación no dependa de cuentas recién creadas ni de un moderador que se sale de su papel:

1. **Solo cuentan los reportes con antigüedad.** Un reporte suma al umbral de 3 para ocultar solo si, al momento de reportar, quien reporta cumple una de dos: su miembro del foro existe desde hace **al menos 7 días**, o ya tiene **al menos un voto contado** por el lector (un voto aceptado de esa misma wallet en esa misma cadena). Los reportes de wallets nuevas **se guardan igual**: la moderación los ve en la cola (con cuántos no suman), pero no ocultan nada por sí solos. La regla es **provisional** y vive en las constantes `REPORTER_MIN_AGE_DAYS` y `REPORTER_MIN_COUNTED_VOTES` de `forum.py` (y en `ForumRules`). El ocultado automático queda en el registro con cuántos reportes hubo y cuántos contaron.
2. **Pausas.** Un moderador puede pausar fans. **Solo el admin** pausa o quita la pausa a un moderador; al admin no lo pausa nadie. Si alguien de moderación lo intenta, el servidor responde `admin_only` (o `is_admin` si se trata del admin).
3. **Un moderador en pausa no modera.** Mientras dura su pausa, en su sesión cuenta como fan: no ve la cola ni lo oculto, no oculta, no cura postulaciones y no pausa a nadie (el servidor responde `muted`). En la lista del equipo sigue apareciendo como moderador, con su pausa. Al terminar la pausa recupera sus poderes.
4. **Postulaciones ocultas.** Si se oculta el hilo de una postulación (a mano o por reportes), su nombre deja de mostrarse al público: en la lista de postulaciones del ranking aparece como "Postulación oculta por moderación", sin nombre corto, sin motivo y sin enlace a su hilo; en el registro público de moderación, sus entradas siguen ahí pero sin el nombre ni el motivo (que suele nombrarla). El admin y los moderadores lo siguen viendo todo. Si se restaura el hilo, el nombre vuelve a verse. No cambia el esquema: se calcula a partir de si el hilo está oculto.

Cada una de estas acciones (pausas, ocultados, decisiones) sigue quedando en el registro de moderación, que es de solo agregar.

## 4. El ciclo de un ranking

1. El admin crea el ranking desde Moderación. Se abre la **ronda 1 (fundadora)**: 14 días para postular y 7 para curar.
2. Cualquier fan con sesión **postula** candidatos (se abre un hilo para cada uno) y **apoya** los que le gustan. Postular y apoyar es gratis y no toca la cadena.
3. Moderación **cura**: aprueba (con el nombre corto que usarán los votos), junta duplicados o rechaza, siempre con un motivo público.
4. Terminada la curación, el admin **cierra la lista**. Los aprobados se vuelven candidatos y la primera temporada empieza; el servidor guarda el texto de la lista y su huella.
5. El admin **publica la huella** desde Xaman. El servidor revisa la transacción en la Testnet y la marca como verificada. Cualquiera puede rehacer la huella con el texto de la lista.
6. Al empezar cada temporada siguiente se abre una **ronda de miembros nuevos**. Quienes entran empiezan desde abajo de la tabla.

## 5. Dónde está cada cosa

- Lector: `indexer/voteranking_indexer/forum.py` (foro y ciclo), `auth.py` (reto y firma), `ciclo.py` (plazos, huella, revisión de la transacción), migración `0005_foro_y_ciclo.sql`.
- API: rutas `/foro/...` en `api.py` (entrar, hilos, mensajes, reportes, moderación, equipo, ciclo, postulaciones, cierre y huella).
- Web: `/foro`, `/foro/hilo/[id]`, `/foro/moderacion`, la sección "ciclo" en cada ranking y el puente `app/api/foro/[...path]/route.ts`.
- Comentarios en cada ranking: viven en el foro como un hilo de tipo `comments` por ranking (docs/COMENTARIOS.md).
- Pruebas: `indexer/tests/test_foro.py`, `test_auth.py`, `test_ciclo.py` y `frontend/lib/forum.test.ts`. El recorrido completo de un ranking (postular, curar, cerrar, votar, huella, ronda nueva) está en `test_foro.py`.

## 6. Variables nuevas

| Variable | Dónde | Para qué |
| --- | --- | --- |
| `VR_ADMIN_WALLETS` | Render (lector) | Direcciones del admin, separadas por comas |
| `VR_FORUM_PRACTICE` | Solo local | `1` permite entrar sin firmar, para probar |
| `INDEXER_URL` | Vercel (web, opcional) | Dirección del lector para el puente; si falta usa `NEXT_PUBLIC_INDEXER_URL` |

## 7. Lo que falta verificar

- Que Xaman con `submit: false` devuelva la transacción firmada (`hex`) para el inicio de sesión.
- La publicación real de la huella desde Xaman y su revisión en la Testnet.
- El aspecto en pantalla de las páginas del foro y de la cinta del ciclo.
- Wallets que firman con llave regular: hoy no pueden entrar.
