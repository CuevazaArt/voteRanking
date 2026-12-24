# El reporte de un toque

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

> **BORRADOR.** Apagado hasta que un abogado revise qué se guarda y por cuánto tiempo. Se enciende con `VR_REPORTE_RAPIDO=1` en Render.

Pedido por Juan el 21 de diciembre de 2026 (punto 29 de la revisión de la alpha): un botón de reporte ágil, sin respuesta al usuario, con registro de origen y asociados, como indicador rápido. Sobre el origen eligió **"Huella diaria"**.

## 1. Qué ve la persona

Una bandera con la palabra **Report** en cada candidato, comentario, mensaje, hilo, ranking y fan art publicado. No pide wallet ni motivo.

- Un toque lo manda y la palabra cambia a **Sent**. No hay ninguna otra respuesta: ni aviso, ni folio, ni seguimiento.
- Si no se pudo mandar (sin conexión, o pasado el tope del día) vuelve a decir **Report**. Nunca dice "Sent" sin que sea verdad.
- Lo propio no se reporta, y lo que ya está oculto tampoco.
- Cerca va el enlace **"Need an answer? Write to us."**, al formulario de contacto. En las listas va una sola vez, al final, para no repetirlo en cada fila. Es el aviso formal, el que sí se contesta; el toque no lo reemplaza.

En la portada no aparece: ahí las filas son temas, y cada tema tiene su bandera en su propia página. Tampoco aparece en los datos de ejemplo.

**No confundir con el reporte del foro.** El que pide un motivo sigue igual y solo lo ven las cuentas abiertas; con la bandera encendida se llama **Report with a reason**. Tres de esos, de wallets con antigüedad, ocultan un mensaje (`SANCIONES.md`, sección 4). La bandera no suma a esa cuenta.

## 2. Qué se guarda

Tabla `quick_reports` (migración `0026_reporte_de_un_toque.sql`):

| Dato | Para qué |
| --- | --- |
| Qué se reportó y en qué página (sin lo que sigue a `?`) | Saber dónde mirar |
| Hora e idioma de la página | Ver si es un pico |
| La wallet, si la cuenta está abierta; si no, la huella del día. **Nunca las dos** | Contar personas, no toques |
| Si el equipo ya lo vio, y quién | Vaciar la lista |

**No se guarda** la dirección de internet, ni el navegador, ni nada que la persona escriba.

### La huella diaria

Es la del formulario de contacto, ahora en un solo lugar (`indexer/voteranking_indexer/huella.py`) para el contacto, las traducciones y este reporte. Al revisarla apareció una debilidad y se corrigió para los tres:

- **Antes:** la fecha cambiaba la huella cada día, pero la llave era siempre la misma. Hay unos 4 mil millones de direcciones IPv4: quien tuviera la llave podía probarlas todas y deshacer cualquier huella vieja.
- **Ahora:** entra además un número al azar de cada día (la sal), que se borra a los dos días como mucho. Sin él, ni el propio servidor puede volver a calcular esa huella. El respaldo diario no copia las sales.
- Cada uso lleva su propia huella: un reporte no se puede unir con el nombre y el correo de un mensaje de contacto.
- En IPv6 cuenta la red de la casa (/64), no la dirección completa, que un mismo aparato cambia cuando quiere.

**Límites que quedan.** Mientras la sal exista (dos días como mucho), quien tenga la base y la llave a la vez sí puede deshacer las huellas de esos días; Neon además permite volver unas horas atrás. Dos personas con la misma conexión cuentan como una; una persona que cambia de red, o que reporta sin cuenta en días distintos, cuenta más de una vez. Sin `VR_BRIDGE_KEY`, un programa que llame directo al lector puede inventar direcciones e inflar la cuenta.

### Cuánto tiempo: propuesta para el abogado

| Qué | Plazo propuesto |
| --- | --- |
| Cada reporte, con su huella o su wallet | **30 días** |
| La sal de cada día | 2 días como mucho |
| Copias en el respaldo diario cifrado | 14 días más, lo que dura cada copia |

Se borra solo: con cada reporte, al abrir la vista del equipo y cada hora aunque nadie entre (`housekeeping.py`). Quien borra su cuenta borra también sus reportes.

## 3. Qué ve el equipo

En **Moderación → Señales rápidas** (`/jury-room/moderation`), solo moderadores y admin. Lo más reportado de las últimas 24 horas va primero. De cada cosa:

- cuántas personas, cuántas en las últimas 24 horas y en la última hora, y cuántas sin cuenta;
- quién es el autor (en un candidato, quien lo postuló), y si otras cosas suyas también tienen señales;
- cuántos reportes con motivo tiene abiertos;
- qué wallets lo reportaron y **si comparten cuenta de origen** entre ellas o con el autor. El origen se lee de la cadena en "Granjas de wallets"; las cuentas de `VR_FONDEADORES_COMUNES` no juntan a nadie;
- idiomas, páginas, y la primera y última vez.

El enlace lleva a lo reportado, donde ya están las herramientas de moderación. **"Marcar como visto"** la saca de la lista; si alguien la vuelve a reportar, aparece otra vez. Nada de esto entra al registro público.

**Es una señal, no un castigo:** no oculta nada, no cuenta como falta y no avisa al autor.

## 4. Topes (provisionales)

En `QuickReportRules`: 30 reportes por persona al día y 2,000 entre todos. Además vale el límite general de escrituras (60 cada 10 minutos por visitante). Una wallet en pausa no puede reportar.

## 5. El fan art

Las imágenes están apagadas (`IMAGENES.md`). Cuando se enciendan, cada fan art publicado lleva su propia bandera al pie; lo que espera revisión no, porque nadie más lo ve. La foto de avatar no lleva bandera propia: sale en todas partes, y se reporta con el mensaje de quien la usa.

## 6. Dudas para el abogado

1. ¿La huella diaria es un dato personal, y con qué base legal se guarda? ¿Basta con decirlo en el aviso de privacidad, o hay que avisarlo junto al botón?
2. ¿Son razonables los 30 días, y los 14 más del respaldo?
3. ¿Se puede guardar la wallet de quien reporta, si en XRPL es pública?
4. ¿Es suficiente el enlace a Contacto como vía del aviso formal? El artículo 16 del reglamento europeo de servicios digitales pide confirmar que se recibió un aviso con datos de contacto y decir qué se decidió.
5. ¿Qué pasa si el equipo ve una señal de algo ilegal y no actúa? ¿Desde cuándo se considera que lo sabe?

## 7. Dónde vive cada cosa

- Servidor: `quick_reports.py`, `huella.py`, `housekeeping.py`; rutas `/jury-room/quick-reports` y `/jury-room/moderation/signals` en `api.py`.
- Web: `components/BotonDeReporte.tsx`, `components/Senales.tsx`, `lib/reporte.ts`. El servidor dice en `/jury-room/me` si está encendido y la web enseña el botón sola.
- Textos: `reporte` y `moderacion.senales` en cada diccionario. Las traducciones son borradores.
- Pruebas: `indexer/tests/test_reporte_rapido.py`, `indexer/tests/test_huella.py`, `frontend/lib/reporte.test.ts`, `frontend/navegador/reporte.test.ts`.
