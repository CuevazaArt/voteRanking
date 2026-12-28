# Sanciones: fingir ser muchos y la escalera de alcance

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Decidido por Juan el 19 de diciembre de 2026, en la revisión de ataques y debilidades ("Sí, apruebo ambos"; "sujeta a ajustes sobre revisiones subsecuentes, seguimos en alpha"). Todo es un punto de partida: los números se ajustan con la experiencia.

**Estas reglas pueden cambiar en cualquier momento.** Vale la versión publicada. Un cambio cuenta desde el día en que se publica y no castiga lo que alguien hizo antes ([AGENTES.md](AGENTES.md), sección 9). Versión del 28 de diciembre de 2026.

## 1. La línea pública

- **Permitido:** gastar mucho desde tu propia wallet. El precio sube con cada voto pagado (freno por wallet y freno por candidato, ver `DATOS_EN_RED.md`).
- **Prohibido:** fingir ser muchos. Granjas de wallets, bots, cuentas falsas y votos repartidos entre wallets que controla una misma persona o grupo. También los ataques a la plataforma y la explotación de fallos.

Los términos de uso (sección 4) lo dicen en los seis idiomas del sitio.

**Cada wallet abre su cuenta con una firma a mano** antes de que su voto cuente (26 de diciembre de 2026, [DATOS_EN_RED.md](DATOS_EN_RED.md), 4.1). No prueba que detrás haya una persona distinta: hace más lenta y más cara una granja, y no reemplaza lo que sigue.

## 2. Pena por fingir ser muchos (`sanciones.py`, migración 0017)

> **Regla nueva del 27 de diciembre de 2026, apagada hasta que se encienda `VR_CLEAN_COUNT`** ([CLEAN_COUNT.md](CLEAN_COUNT.md)). La advertencia pasa a ser **una sola invitación privada a dejarlo, que vale hasta el cierre de la temporada** y dice cómo seguir bien y cómo explicar un error. Si el grupo se detiene, no se publica nada y le queda **un voto por tema entre todos**. Si lo repite antes del cierre: expulsión, registro y su página pública, sin direcciones. La marca pública de la wallet y el motivo `sanctioned_wallet` dejan de verse en público: solo los leen el equipo y su dueño. Los puntos 2 y 3 de abajo describen lo que rige mientras siga apagado.

1. **Detección (señal, no prueba).** El equipo abre *Moderación → Granjas de wallets*. El botón "Leer de la cadena quién las fondeó" pregunta a XRPL qué cuenta activó cada wallet que votó (o que usó el reporte de un toque, `REPORTE_RAPIDO.md`) (es público: en XRPL toda cuenta nace de un pago de otra). Las wallets con la misma cuenta de origen forman un grupo. Desde cuántas se muestra lo dice el servidor (`VR_GRUPO_MINIMO`, en Render), no esta guía: así nadie se queda justo por debajo. Decidido por Juan el 27 de diciembre de 2026.
   - El grifo de Testnet y los exchanges fondean a miles de fans reales. Sus direcciones van en `VR_FONDEADORES_COMUNES` (Render, separadas por comas): no forman grupo ni pueden ir a la lista negra. **Antes de abrir la alfa hay que poner ahí la dirección del grifo de Testnet**; si no, todas las wallets de prueba aparecen como un solo grupo.
   - Un nodo de Testnet guarda poca historia: si ya no tiene la transacción que creó la cuenta, el origen queda vacío y esa wallet no forma grupo.
2. **Advertencia (una sola).** Un moderador advierte al grupo con un motivo. Cada wallet lo ve al entrar al foro, con la regla que rompió. Sus votos siguen contando. **En público no se dice a quién se advirtió**, porque todavía no hay nada probado: el registro público (`GET /jury-room/moderation/log`) cuenta cuántas wallets fueron, sin direcciones, sin la cuenta que las fondeó y sin el motivo ni el nombre del caso. Quitar una advertencia se lee igual. El equipo ve todo completo.
3. **Expulsión, sin segunda oportunidad.** Solo el admin. Pide que cada wallet ya tenga su advertencia (salvo que el admin marque un caso evidente por la API, `skip_warning`). Al expulsar:
   - Sus votos gratis y pagados dejan de contar **desde siempre**: el lector recalcula todo desde la bitácora (`rebuild`). El motivo en el veredicto es `sanctioned_wallet`.
   - No puede entrar ni escribir en el foro; sus sesiones abiertas se cierran.
   - Su dirección lleva una marca pública ("Sancionada") junto a sus comentarios y en su Trove.
   - La cuenta que fondeó al grupo puede ir a la **lista negra**: los votos de toda wallet fondeada por ella dejan de contar, también los de wallets que lleguen después (al leer su origen, se recalcula).
4. **Errores del equipo.** El admin puede quitar una sanción o sacar una cuenta de la lista negra, con motivo, y queda en el registro público. Es para equivocaciones (un grupo mal armado), no para perdonar a quien sí la merece. Los términos invitan a avisar por el formulario de contacto si alguien cree que lo marcaron por error.

**Lo que no se guarda:** ni IP ni huella del navegador. La decisión vigente (17 de diciembre de 2026) es medir sin IP; usar IP para la lista negra es decisión de Juan y necesita abogado.

**El dinero de los votos pagados de una wallet expulsada se queda en la cuenta del proyecto** (decidido por el fundador el 26 de diciembre de 2026: "Se queda, con aviso"; [DATOS_EN_RED.md](DATOS_EN_RED.md), 4.1). Se vuelve a decidir antes de usar dinero real.

## 3. Escalera de alcance para el odio (`forum.py`, migración 0018)

Postura de Juan: cada quien publica en su nombre; el sitio se deslinda en los términos y reduce al máximo el alcance de quien incurre en odio.

| Falta confirmada | Qué pasa |
| --- | --- |
| 1ª | El mensaje se pliega (se lee si uno lo abre) y pierde su tarjeta para compartir. |
| 2ª | Lo nuevo que escriba solo lo ven él y el equipo hasta que alguien lo apruebe. No puede abrir hilos ni postulaciones. |
| 3ª | Ya no escribe en el foro. |

- El equipo confirma una falta con **"Confirmar una falta"** en el mensaje (solo mensajes de fans).
- **Retiro inmediato:** amenazas, datos personales, abuso infantil u otro contenido ilegal se retiran con **"Retirar ya"** al recibir el aviso: el texto se borra de verdad (ni el equipo lo conserva) y cuenta como falta. En casi todos los países es obligación legal; deslindarse no basta.
- Restaurar un mensaje lo despliega, pero la falta queda contada.

## 4. Reportes más firmes (hallazgo A1)

- Para que un reporte sume al ocultamiento automático, la wallet necesita **7 días en el foro y al menos un voto contado** (antes bastaba una de las dos).
- Las wallets fondeadas por la misma cuenta cuentan como **un solo** reportero.
- Los reportes ocultan solos **a lo sumo 10 mensajes al día** (`ForumRules.auto_hide_per_day`). Pasado el tope, lo reportado espera en la cola sin ocultarse.

## 5. Transparencia del voto

El orden sale solo de los votos gratis, uno por fan, y la gráfica enseña solo esos. Los Empujones van en **su propia tabla, al lado del ranking**, sin lugares ni medallas y en el orden del ranking, no por cuántos tiene cada quien (decidido el 27 de diciembre de 2026; antes la barra los sumaba, rayados). La tabla solo sale si el tema tiene alguno. Se etiqueta el tipo de voto, nunca a la persona.
