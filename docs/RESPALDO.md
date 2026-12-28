# Respaldo diario de la base

> Decidido el 28 de diciembre de 2026: la copia diaria vive en un **almacén privado** (un depósito de Cloudflare R2 solo para respaldos) y ya no como archivo descargable de GitHub.

## 1. Qué es y por qué existe

En el plan gratis de Neon un borrado solo se puede deshacer dentro de las últimas 6 horas. Los votos se pueden volver a leer de la cadena ([DATOS_EN_RED.md](DATOS_EN_RED.md)); el Jury Room, los comentarios, los mensajes de contacto y el archivo de votos de una red ya reiniciada, no. Por eso `.github/workflows/respaldo.yml` saca cada día una copia completa de la base.

| | |
|---|---|
| Cuándo | Una vez al día (GitHub puede tardar unas horas en arrancarlo), y a mano desde **Actions → Respaldo de la base → Run workflow** |
| Qué copia | Toda la base, con `pg_dump` de PostgreSQL 18, menos las sales de la huella diaria ([REPORTE_RAPIDO.md](REPORTE_RAPIDO.md)) |
| Cómo viaja | Cifrada con AES-256 y la frase de `RESPALDO_FRASE`. Nunca toca el disco sin cifrar |
| Dónde queda | En el depósito privado de respaldos, con fecha y hora en el nombre: `voteranking-AAAAMMDDThhmmssZ-<corrida>.dump.gpg` (hora UTC) |
| Cuánto dura | 14 días. La borra la regla del propio depósito; el flujo no borra nada |

## 2. Por qué no en GitHub

El repositorio es público, y un artefacto de un repositorio público lo puede bajar cualquiera con cuenta de GitHub. La copia iba cifrada, pero quien la bajaba podía probar frases en su propio equipo, sin límite de intentos ni de tiempo. En el almacén privado, para llegar a la copia hace falta la llave del depósito. La frase sigue siendo la segunda cerradura.

Lo que cuida el flujo:

- **No sube artefactos ni usa acciones de terceros.** Con los secretos del respaldo solo corren `pg_dump`, `gpg` y la CLI de AWS, que ya viene en el runner de GitHub. El aviso de una falla corre aparte, sin ningún secreto.
- **La copia solo puede salir hacia Cloudflare R2.** Si `RESPALDO_R2_URL` no es la dirección de un almacén de R2, por https y sin ruta, falla sin copiar nada.
- **Una copia cuenta cuando se comprobó.** Después de subirla la vuelve a bajar y la compara, byte por byte, con la que salió del runner.
- **El registro no dice dónde vive.** Los registros de un repositorio público también son públicos: la dirección, la cuenta y el nombre del depósito salen tapados.
- **Si falta algo, se nota.** Sin los secretos del almacén la corrida termina en rojo. Una corrida que no termina bien, por lo que sea, deja un issue abierto en el repositorio (uno a la vez, con la etiqueta `respaldo`). Nunca vuelve a guardar la copia como artefacto.

`herramientas/respaldo/test_flujo.py` corre los pasos del flujo con un almacén de mentira y comprueba todo lo anterior en cada cambio.

## 3. Los secretos

Viven primero en Bitwarden ([SECRETOS.md](SECRETOS.md)) y de ahí se copian, a mano, a los secretos de GitHub del repositorio (**Settings → Secrets and variables → Actions**). Aquí van solo sus nombres: ni el nombre del depósito ni la cuenta se escriben en el repositorio.

| Secreto | Qué es |
|---|---|
| `RESPALDO_DATABASE_URL` | La conexión a la base. Mejor un rol de solo lectura |
| `RESPALDO_FRASE` | La frase que cifra cada copia. Sin ella ninguna copia se puede abrir: no existe forma de recuperarla |
| `RESPALDO_R2_URL` | La dirección S3 del almacén, tal como la muestra Cloudflare al crear la llave |
| `RESPALDO_R2_CUBO` | El nombre del depósito de respaldos |
| `RESPALDO_R2_CLAVE_ID` | El **Access Key ID** de la llave |
| `RESPALDO_R2_CLAVE_SECRETA` | El **Secret Access Key** de la llave |

Sin los dos primeros el flujo no hace nada y lo dice con un aviso. Con ellos y sin alguno de los otros cuatro, falla y dice cuál falta.

## 4. Preparación (una sola vez)

Los botones cambian seguido: si algo no coincide, busca la opción con un nombre parecido.

1. **El depósito.** En Cloudflare, **Storage & databases → R2 → Overview → Create bucket**. Uno solo para respaldos, aparte de los de imágenes ([GUIA_IMAGENES.md](GUIA_IMAGENES.md)): la llave de las imágenes no debe abrir los respaldos, ni al revés. Sin dominio, sin acceso público y con la dirección de prueba (**Public Development URL**) apagada, que es como nace.
2. **La regla de 14 días.** En el depósito, **Settings → Object lifecycle rules → Add rule**: borrar los objetos 14 días después de subidos, sin prefijo, para que valga para todo el depósito. R2 los quita dentro del día siguiente a que se cumplen.
3. **La llave.** En **R2 → Overview → API Tokens → Manage → Create Account API token**: permiso **Object Read & Write**, limitado a ese único depósito (**Apply to specific buckets only**). Al crearla, Cloudflare muestra una sola vez el **Access Key ID**, el **Secret Access Key** y la dirección S3: guarda los tres en Bitwarden antes de cerrar la página.
4. **Los secretos de GitHub.** Crea los cuatro `RESPALDO_R2_*` de la tabla con esos valores y el nombre del depósito.
5. **Una corrida de prueba.** **Actions → Respaldo de la base → Run workflow**. En verde, el resumen de la corrida dice el nombre de la copia y su peso, y la copia aparece en el depósito.

Esa llave lee, escribe y lista objetos de ese depósito y nada más: no alcanza los otros depósitos ni la configuración de la cuenta. R2 incluye [10 GB al mes sin costo](https://developers.cloudflare.com/r2/pricing/); catorce copias de menos de 1 MB cada una quedan muy lejos de ese tope (peso medido el 28 de diciembre de 2026).

## 5. Cómo saber que sigue corriendo

- En **Actions → Respaldo de la base** cada corrida queda en verde con su resumen: `Copia guardada y comprobada en el almacén privado`.
- En el depósito hay una copia por día y ninguna de más de 15 días.
- Si una corrida falla, se cancela o se pasa de tiempo, se abre un issue: "El respaldo diario de la base falló". Ciérralo cuando la siguiente salga en verde.
- Que no haya issue no prueba que todo va bien: GitHub apaga los flujos programados de un repositorio público que pasa 60 días sin actividad, y entonces no corre nada que pueda avisar.

## 6. Cómo restaurar

Hace falta `gpg` y las herramientas de PostgreSQL **18 o más nuevas** (una copia hecha con `pg_dump` 18 no la abre un `pg_restore` más viejo), instaladas o por Docker.

1. **Baja la copia.** En Cloudflare, abre el depósito de respaldos, elige la copia por su fecha y descárgala. No hace falta la llave: basta entrar a la cuenta.
2. **Descífrala.** Pide la frase (`RESPALDO_FRASE`, en Bitwarden). Usa `--output` y no `>`: en PowerShell, `>` cambia los bytes y arruina el archivo.

   ```
   gpg --output voteranking.dump --decrypt voteranking-AAAAMMDDThhmmssZ-<corrida>.dump.gpg
   ```

3. **Revisa que se lee**, sin tocar ninguna base:

   ```
   pg_restore --list voteranking.dump
   ```

4. **Restaura en una base nueva y vacía.** Nunca encima de la que está en uso: primero se mira lo restaurado y después se decide.

   ```
   pg_restore --no-owner --no-privileges --dbname "<conexión a la base nueva>" voteranking.dump
   ```

   Con Docker, desde la carpeta donde está la copia (en PowerShell, `${PWD}` en lugar de `$PWD`):

   ```
   docker run --rm -v "$PWD:/copia" postgres:18 pg_restore --no-owner --no-privileges --dbname "<conexión a la base nueva>" /copia/voteranking.dump
   ```

5. **Decide qué hacer con ella.** Según lo que se perdió: apuntar el lector a la base restaurada (`DATABASE_URL`, [SECRETOS.md](SECRETOS.md)) o pasar solo las tablas que faltan. Los votos posteriores a la copia siguen en la cadena, y el lector los vuelve a leer ([DATOS_EN_RED.md](DATOS_EN_RED.md), sección 7). La tabla de las sales de la huella diaria llega vacía a propósito: el lector crea la del día.
6. **Borra `voteranking.dump`** al terminar: es la base completa sin cifrar.

Una copia que nunca se ha restaurado todavía no es un respaldo. Conviene hacer los pasos 1 a 4 una vez, con calma, contra una base desechable.

## 7. Si algo falla

| Qué dice la corrida | Qué hacer |
|---|---|
| `Faltan RESPALDO_DATABASE_URL o RESPALDO_FRASE` (aviso, en verde) | No hubo copia. Vuelve a poner esos secretos |
| `Faltan secretos del almacén privado: …` | Crea en GitHub los que nombra (sección 4) |
| `RESPALDO_R2_URL no es la dirección S3 de un almacén de Cloudflare R2` | Copia otra vez la dirección que muestra Cloudflare: empieza con `https://` y termina en `.r2.cloudflarestorage.com` |
| `RESPALDO_R2_CUBO no es el nombre de un depósito` | Va solo el nombre, en minúsculas, sin `s3://` ni diagonales |
| `AccessDenied` o `SignatureDoesNotMatch` al subir | La llave no es de ese depósito, se borró o se copió mal. Crea otra (sección 4) y cambia los dos secretos de la llave |
| `NoSuchBucket` | El nombre en `RESPALDO_R2_CUBO` no coincide con el del depósito |
| `cmp: … differ` | La copia guardada no es igual a la que salió. Corre el flujo otra vez; si se repite, no confíes en esa copia |
| Falla al bajar la imagen de PostgreSQL | El espejo público a veces limita las descargas. Corre el flujo otra vez más tarde |

**Si la llave se filtra:** bórrala en Cloudflare (**API Tokens → Manage**), crea otra y cambia los dos secretos. Las copias siguen cifradas con la frase. **Si se filtra la frase:** cámbiala en Bitwarden y en GitHub; las copias ya guardadas siguen abriéndose con la frase anterior hasta que caducan, así que conviene borrarlas del depósito a mano.

## 8. Límites que quedan

- Quien administra la cuenta de Cloudflare puede bajar y borrar copias sin la llave. La cuenta necesita su segundo factor.
- La llave también deja borrar: quien la tuviera podría quedarse con las copias cifradas y además quitarlas del depósito.
- Entre dos copias pasa un día, o más si GitHub se atrasa. Lo escrito en el Jury Room en ese rato no está en ninguna copia.
- La copia guarda lo mismo que la base durante 14 días más, también lo que alguien pidió borrar ([REPORTE_RAPIDO.md](REPORTE_RAPIDO.md), tabla de tiempos).

## Fuentes (consultadas el 28 de diciembre de 2026)

- Llaves de R2 y sus permisos: https://developers.cloudflare.com/r2/api/tokens/
- Reglas de caducidad de un depósito: https://developers.cloudflare.com/r2/buckets/object-lifecycles/
- R2 con la CLI de AWS: https://developers.cloudflare.com/r2/examples/aws/aws-cli/
