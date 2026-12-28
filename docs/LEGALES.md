# Soporte, términos y privacidad

Tres páginas del sitio, en los seis idiomas, enlazadas desde el pie. Son las direcciones que pide la consola de Xaman para la app voteRanking:

| Campo en la consola de Xaman | Página | Dirección en inglés |
|---|---|---|
| Support URL | Soporte | https://voteranking.app/en/support (lleva a `/en/help`) |
| Terms of Service URL | Términos de uso (con la política de contenido y retiro) | https://voteranking.app/en/terms |
| Privacy Policy URL | Aviso de privacidad | https://voteranking.app/en/privacy |

Hasta que el dominio propio quede conectado ([DOMINIO.md](DOMINIO.md)), son las mismas en `voteranking.vercel.app`.

Las direcciones van en inglés, como todo lo que el sitio muestra al mundo, y no se traducen: `/es/help`, `/ja/terms`, `/de/privacy`. Las primeras que tuvieron, en español (`/soporte`, `/terminos`, `/privacidad`, con o sin idioma delante), redirigen para siempre a las nuevas (`rutasMudadas` en `frontend/next.config.mjs`).

**La Ayuda vive en `/help`** desde el 27 de diciembre de 2026 (decidido por Juan). Antes estaba en `/support`, que se confundía con el botón **Support**, el de apoyar al proyecto, que lleva a `/contribute` y no cambia. `/support` lleva a `/help` en los seis idiomas, así que la dirección de la consola de Xaman sigue sirviendo; se puede cambiar allá cuando se quiera. Los apartados conservan su ancla (`#support-2`).

 La política de contenido empieza en `/en/terms#content-policy`.

## Versión provisional

Términos y privacidad publican los **borradores** de `docs/legal/` (`terminos-de-uso.md`, `contenido-y-retiro.md` y `privacidad.md`) sin añadir nada: solo quitan las rutas del repositorio y ponen enlaces del sitio. Siguen sin revisión de un abogado, y por eso las dos páginas abren con un aviso de **versión provisional** que repite lo que dicen los propios borradores (no es un documento vigente ni consejo legal) y la fecha del borrador. En los idiomas traducidos el aviso añade que la traducción también es borrador.

Los términos tienen una **tercera parte, la del Lucky Draw** (`docs/legal/sorteo.md`, `/terms#lucky-draw`): cómo funciona el sorteo, que el premio no tiene valor económico y que entrar no cuesta nada más que lo que pide la red. La página solo la enseña cuando el lector dice que el sorteo está encendido, y lo pregunta cada 5 minutos; si el lector no contesta, cuenta como apagado.

Si cambia un borrador de `docs/legal/`, se cambia también `frontend/lib/legales/es.ts` y los otros cinco idiomas. La prueba `lib/legales/legales.test.ts` avisa si un borrador gana un apartado que la página no tiene.

Soporte no es un texto legal: ayuda a conectar Xaman y votar en la Testnet, dice qué hacer cuando algo falla y lleva a la guía de wallet, a la ayuda oficial de Xaman y al formulario de contacto. No lleva el aviso. Desde el 28 de diciembre de 2026 explica también cómo leer un voto en el ledger y para qué sirve saberlo (`soporte.ledger`, con su propia ancla, `#read-the-ledger-section`): ver "La guía dibujada" en [MISIONES.md](MISIONES.md).

## El aviso de privacidad dice lo que hay

Se reescribió el 24 de diciembre de 2026, comparando el texto con el código, las migraciones y los flujos de GitHub. Lleva su propia fecha (`privacidad.fecha`), aparte de la de los términos. Tres reglas para cambiarlo:

1. **Todo dato que el sitio recoge, guarda, publica o pasa a otro se dice.** Quien agregue una tabla, una columna, una clave del navegador o un proveedor agrega su línea en los seis idiomas, en el mismo PR.
2. **Lo apagado no se presenta como activo.** Se suma al encenderlo.
3. **Las dudas legales no van en el aviso.** Van con el abogado.

Líneas que faltan, para cuando se encienda o se publique cada cosa:

| Qué | Apartado | Qué hay que decir |
|---|---|---|
| Reporte de un toque ([REPORTE_RAPIDO.md](REPORTE_RAPIDO.md)) | 3 y 4 | Qué se reportó, la página, la hora y el idioma; la cuenta si está abierta o, si no, la huella de ese día; solo lo ve el equipo; se borra a los 30 días. |
| Fotos y fan art ([IMAGENES.md](IMAGENES.md)) | 2, 3, 7 y 9 | El texto de [legal/borrador-imagenes.md](legal/borrador-imagenes.md), con Cloudflare en el apartado 7. |
| Asistente de propuestas ([ASISTENTE.md](ASISTENTE.md)) | 3 y 7 | La línea propuesta en ese documento. |
| Borrador de mensaje guardado en el navegador (en construcción) | 6 | Que el texto sin enviar se queda en ese navegador, y hasta cuándo. |
| Aviso de que alguien respondió (en construcción) | 3 o 6 | Qué se guarda para saber qué ya se vio, y dónde. |
| Lucky Draw ([SORTEO.md](SORTEO.md)), apagado | 1, 2 y 9 | Que la entrada queda escrita en XRP Ledger con el boleto; que la wallet, las semanas que lleva siguiendo temas y los boletos de quien entra salen en la lista pública del sorteo, y la wallet de quien gana; que por quién votó y qué temas sigue no se publica; que nada de eso se puede borrar de la red. Los términos ya lo dicen en su parte del sorteo. |

## Dónde viven

- **Los textos:** `frontend/lib/legales/` (`es.ts` es el de origen; `en.ts`, `ja.ts`, `ko.ts`, `pt.ts`, `de.ts` con la misma forma). Viven aparte de los diccionarios de la interfaz porque son largos y solo los usan páginas del servidor: no viajan al navegador.
- **Las páginas:** `frontend/app/[lang]/help`, `terms` y `privacy`, sobre el armazón `components/PaginaLegal.tsx` (título con dibujo, aviso, índice de apartados y una tarjeta por apartado).
- **Los dibujos:** `components/DibujosLegales.tsx`, propios y con la identidad Verbena: un farolito que alumbra un celular con palomita (soporte), un pergamino de papel picado con un lápiz que escribe (términos) y un candado con cempasúchil junto a tres bloques de cadena (privacidad). Se mueven solo con CSS (clases `.dl-*`), así que obedecen el botón de pausar animaciones y el "reducir movimiento" del sistema; quietos se ven completos.

Las frases pueden traer marcas (`lib/i18n/rico.ts`): `{b:…}` para negritas, `{guia:…}`, `{contacto:…}`, `{terminos:…}`, `{privacidad:…}`, `{politica:…}`, `{misVotos:…}`, `{ayudaXaman:…}`, `{grifo:…}`, `{exploradores:…}` para enlaces, y `{motivoDatos}`, `{motivoRetiro}`, `{motivoFalla}`, que se cambian por el nombre del motivo tal como sale en el formulario de contacto, y `{botonLeer}`, `{botonVer}`, por el de los botones de Trove.

## Pruebas

- `lib/legales/legales.test.ts`: cada idioma con la misma forma y las mismas marcas que el español, sin textos vacíos, sin correos ni rutas del repositorio, sin frases que se quedaron en español, y con todos los apartados de los borradores.
- `compilado/legales.test.ts` (después de `npm run build`): las 18 páginas existen, en su idioma, con su dibujo con nombre, con el aviso donde toca y con los tres enlaces del pie.
- `compilado/accesibilidad.test.ts` pasa axe a las tres páginas en inglés, a términos en español y a privacidad en japonés.

## Pendiente

- La revisión de un abogado de los tres borradores, y lo que los propios borradores dejan por definir: entidad responsable, domicilio, correo de contacto, jurisdicción, ley aplicable y cuánto se guardan los mensajes de contacto, la copia de los votos, las copias adicionales de la base y los registros técnicos de los proveedores.
- Que una persona que hable cada idioma revise las traducciones.
