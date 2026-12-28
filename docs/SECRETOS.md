# Secretos: Bitwarden como fuente de verdad

> Decidido el 14 de diciembre de 2026: los secretos viven en **Bitwarden Secrets Manager** y un script los **empuja** a Render y Vercel ("opción C" de la propuesta). Los servicios no dependen de Bitwarden para arrancar: leen sus variables de siempre.

## Qué es secreto hoy

Hoy tres: **`DATABASE_URL`**, la conexión a Neon que usa el lector en Render, y **`VR_BRIDGE_KEY`**, la llave que comparten el puente de la web y el lector (docs/SEGURIDAD_LECTOR.md), y **`VR_XAMAN_API_SECRET`**, con la que el lector le pide las firmas a Xaman (docs/CUENTA.md). Todo lo demás es configuración pública o de prueba:

| Variable | ¿Secreto? | Dónde vive |
|---|---|---|
| `DATABASE_URL` | **Sí** | Bitwarden → Render (con este script) |
| `VR_BRIDGE_KEY` | **Sí** | La misma llave en Vercel y en Render (Bitwarden como copia). Primero Vercel, luego Render |
| `VR_PROJECT_ACCOUNT`, `VR_ADMIN_WALLETS` | No: direcciones públicas | Render |
| `VR_XRPL_URL`, `VR_CHAINS`, `VR_COST_UNIT_DROPS` y demás `VR_*` | No: reglas y ajustes | `render.yaml` |
| `NEXT_PUBLIC_XAMAN_API_KEY` | No: pública por diseño, va en el navegador | Vercel |
| `VR_XAMAN_API_KEY` | No: el mismo valor de la fila anterior | Render (docs/CUENTA.md) |
| `VR_XAMAN_API_SECRET` | **Sí** | Bitwarden (se llama `XAMAN_API_SECRET`) → Render, a mano |
| `VR_R2_CLAVE_ID`, `VR_R2_CLAVE_SECRETA` | **Sí**, cuando existan | Bitwarden → Render, para encender las imágenes ([GUIA_IMAGENES.md](GUIA_IMAGENES.md)) |
| `VR_IMAGENES*`, `VR_R2_CUENTA`, `VR_R2_CUBO_*` | No: ajustes | Render |
| `NEXT_PUBLIC_INDEXER_URL`, `NEXT_PUBLIC_SITE_URL`, `INDEXER_URL` | No: direcciones | Vercel |
| `TEST_DATABASE_URL` | No: base desechable de las pruebas | `.github/workflows/ci.yml` |

Aparte van los secretos que leen los flujos diarios de GitHub. No pasan por este script: se guardan en Bitwarden y se copian a mano a los secretos del repositorio. Los del respaldo de la base (`RESPALDO_*`: la conexión, la frase que cifra cada copia y la llave del almacén privado) están en [RESPALDO.md](RESPALDO.md); los del aviso de cuota de Neon (`NEON_API_KEY`, `NEON_PROJECT_ID`), en [SEGURIDAD_LECTOR.md](SEGURIDAD_LECTOR.md).

Lo que el diseño evita a propósito: no hay seed de XRPL en ningún servidor (la huella de cada ronda la firma el fundador desde Xaman), el "API Secret" de Xaman solo sirve para pedir firmas, nunca para firmar, y las pruebas de GitHub no usan ningún secreto.

Cuando llegue un secreto nuevo (la clave de un proveedor de correo, una clave de API de Neon, la de Axe...), se guarda en Bitwarden y se agrega a `herramientas/secretos/destinos.json`. Nada más.

## Cómo está armado

```
Bitwarden (región EU)                tu equipo                       plataformas
  organización voteRanking   --->  sincronizar.py  --- API --->  Render: voteranking-lector
    proyecto vr-produccion          (bws + Python)   --- API --->  Vercel: la web (cuando haga falta)
```

- **Organización en Bitwarden**, plan Free, con Secrets Manager activado. El plan Free da 2 usuarios, 3 proyectos, 3 cuentas de máquina y secretos sin límite.
- **Proyecto `vr-produccion`**: los secretos de producción, cada uno con el **mismo nombre** que la variable (`DATABASE_URL`). Más adelante pueden sumarse `vr-ci` y `vr-local`.
- **Cuenta de máquina `sincronizador`** con permiso de **solo lectura** sobre `vr-produccion`. Su token es el que usa el script.
- **`herramientas/secretos/sincronizar.py`**: lee el proyecto con el CLI `bws` y escribe cada valor en la plataforma que lo usa. Solo biblioteca estándar de Python; no usa el SDK de Bitwarden (ver "Licencia").
- **`herramientas/secretos/destinos.json`**: dice qué secreto va a qué servicio. Solo lleva ids y nombres, nunca valores.

Los ids de `destinos.json` (proyecto de Bitwarden, servicio de Render) no abren nada por sí solos, pero el repositorio es público. Si prefieres no publicarlos, copia el archivo fuera del repositorio y pásalo con `--config C:\ruta\destinos.json`.

## Preparación (una sola vez)

Los botones cambian seguido: si algo no coincide, busca la opción con un nombre parecido.

1. **Cuenta de Bitwarden del proyecto.** Crea una cuenta de Bitwarden con **el correo del proyecto**, en la región **EU** (`vault.bitwarden.eu`), para que las credenciales de voteRanking no queden en tu bóveda personal. Puedes sumar tu cuenta personal como segundo usuario de la organización.
2. **Organización.** En la bóveda web: **New organization** → plan **Free** → marca **Secrets Manager**.
3. **Proyecto.** En Secrets Manager: **New → Project** → `vr-produccion`. Copia su id (lo pide `destinos.json`).
4. **Secreto.** **New → Secret** → nombre `DATABASE_URL`, valor = la cadena de Neon (paso 1 de [GUIA_CUENTAS.md](GUIA_CUENTAS.md)), proyecto `vr-produccion`.
5. **Cuenta de máquina.** **New → Machine account** → `sincronizador`. En **Projects** dale **Can read** sobre `vr-produccion`. En **Access tokens** crea un token y guárdalo en la bóveda (no se vuelve a mostrar).
6. **Clave de API de Render.** En Render: **Account Settings → API Keys → Create API Key**. Guárdala en la bóveda. Esta clave puede cambiar cualquier servicio de tu cuenta: trátala como la más delicada.
7. **Id del servicio de Render.** En la página de `voteranking-lector`, la dirección del navegador termina en `srv-...`: ese es el id.
8. **Llena `destinos.json`** con el id del proyecto de Bitwarden y el id del servicio de Render.
9. **Programa `bws`.** Descárgalo de las versiones oficiales en GitHub (`bitwarden/sdk-sm`, archivo de Windows) y revisa con `bws --version`.

Vercel no necesita token por ahora: el único secreto de servidor de la web es `VR_BRIDGE_KEY`, y se pone a mano en Vercel. Para rotarlo desde aquí, crea un token en **Account Settings → Tokens**, agrega el destino `vercel` en `destinos.json` y ponlo en la sesión como `VERCEL_TOKEN`.

## Uso (PowerShell)

```powershell
cd $HOME\Desktop\voteRanking

# Los tokens se escriben ocultos y viven solo en esta ventana. Nunca en un archivo.
$t = Read-Host "Token de Bitwarden" -AsSecureString
$env:BWS_ACCESS_TOKEN = [System.Net.NetworkCredential]::new("", $t).Password
$t = Read-Host "Clave de API de Render" -AsSecureString
$env:RENDER_API_KEY = [System.Net.NetworkCredential]::new("", $t).Password

# 1. Ver el plan (no escribe nada)
python herramientas\secretos\sincronizar.py

# 2. Escribir en Render y volver a publicar el lector
python herramientas\secretos\sincronizar.py --aplicar --publicar

# Al terminar, borra los tokens de la ventana
Remove-Item Env:BWS_ACCESS_TOKEN, Env:RENDER_API_KEY
```

El script nunca imprime valores. Si falta un secreto en Bitwarden, está vacío o tiene nombre repetido, se detiene antes de escribir.

## Rotar y revocar

- **Cambiar la contraseña de Neon:** cámbiala en Neon, actualiza `DATABASE_URL` en Bitwarden y corre el script con `--aplicar --publicar`.
- **Token de Bitwarden filtrado:** en la cuenta de máquina, revoca el token y crea otro. Solo da lectura a `vr-produccion`.
- **Clave de Render filtrada:** bórrala en Render (**API Keys**) y crea otra. Esta es la que más poder tiene.
- **Ojo con la sesión guardada de `bws`:** guarda una sesión cifrada en tu equipo, y un token revocado puede seguir sirviendo hasta que caduque. Para que la revocación sea inmediata, borra la carpeta `.config\bws\state` de tu usuario.

## Si algo falla

| Mensaje | Qué hacer |
|---|---|
| `Falta bitwarden.proyecto` | Pon el id de `vr-produccion` en `destinos.json`. |
| `No encuentro el programa bws` | Instala `bws` y revisa con `bws --version`. |
| `bws falló ... 401` o parecido | El token está mal, revocado o es de la región equivocada: el archivo pide `https://vault.bitwarden.eu`. |
| `Faltan en el proyecto de Bitwarden` | El secreto no existe o la cuenta de máquina no tiene acceso a ese proyecto. |
| `PUT ... respondió 401` | La clave de Render está mal. |
| `PUT ... respondió 404` | El id del servicio de Render está mal. |

## Licencia

El CLI `bws` y el SDK de Bitwarden están bajo la "Bitwarden Software Development Kit License Agreement", que no es de código abierto. Por eso el script llama a `bws` como **programa aparte** y no importa el SDK: el código de voteRanking (AGPL) no queda mezclado con el de Bitwarden. Queda pendiente que el abogado revise si el uso del plan Free en producción entra en esa licencia.

## Fuentes (consultadas el 14 de diciembre de 2026)

- Planes de Secrets Manager: https://bitwarden.com/help/secrets-manager-plans/
- CLI `bws` (región EU, `secret list`, `--output`, sesión guardada): https://bitwarden.com/help/secrets-manager-cli/
- Licencia del SDK: https://github.com/bitwarden/sdk/blob/main/LICENSE
- Render, agregar o actualizar una variable: https://api-docs.render.com/reference/update-env-var
- Vercel, crear variables con `upsert`: https://vercel.com/docs/rest-api/reference/endpoints/projects/create-one-or-more-environment-variables
