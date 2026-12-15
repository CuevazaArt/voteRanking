# Seguridad del lector: escrituras solo por la web y límite por visitante

Decidido por el fundador el 15 de diciembre de 2026, en la revisión general del proyecto: el lector en Render solo acepta escrituras del foro y del formulario de contacto que llegan por el puente de la web, y limita cuántas acepta de cada visitante. Las lecturas (rankings, gráficas, foro público) siguen abiertas para todos.

## Por qué

El lector tiene una dirección pública. Sin este freno, cualquiera podía llamarlo directo, saltándose la web, y así:

- llenar el tope global de 5000 retos de entrada y dejar a todos sin poder entrar al foro;
- inventar la cabecera de visitante del formulario de contacto y agotar los mensajes del día.

## Cómo funciona

1. **Llave del puente.** La web (servidor de Vercel) y el lector comparten un secreto, `VR_BRIDGE_KEY`. El puente del foro (`frontend/app/api/foro/[...path]/route.ts`) lo manda en la cabecera `X-VR-Puente` en cada escritura. Con la llave puesta, el lector responde `403 bridge_only` a cualquier escritura en `/foro/...` que no la traiga. La llave nunca llega al navegador.
2. **Visitante.** El puente le dice al lector desde dónde escribe la persona (`X-VR-Visitante`, la dirección que Vercel ve). Con llave, el lector puede fiarse de ese dato.
3. **Límite por visitante** (`indexer/voteranking_indexer/limits.py`), provisional:
   - 20 retos de entrada cada 10 minutos;
   - 60 escrituras del foro o del contacto cada 10 minutos.
   Al pasarlo, el lector responde `429 rate_limited` con `Retry-After`. Vive en memoria: si el lector se reinicia, las cuentas empiezan de cero.
4. **Documentación de la API oculta.** `/docs`, `/redoc` y `/openapi.json` solo existen si `VR_API_DOCS=1`. En producción van apagadas.
5. **Cuerpo grande.** El puente rechaza antes de leerla una escritura que anuncia más de 64 KB.

## Cómo activarlo (pasos tuyos)

El cambio no rompe nada mientras la llave no esté puesta: sin `VR_BRIDGE_KEY`, el lector acepta escrituras como antes (y deja un aviso en su log). Para activarlo:

1. Genera una llave larga y aleatoria (por ejemplo, con el generador de Bitwarden, 40 caracteres) y guárdala en Bitwarden.
2. **Primero Vercel:** proyecto `voteranking` → Settings → Environment Variables → `VR_BRIDGE_KEY` con ese valor, para Production y Preview. Sin `NEXT_PUBLIC_`. Vuelve a publicar.
3. **Después Render:** servicio `voteranking-lector` → Environment → `VR_BRIDGE_KEY` con el mismo valor.

En ese orden, porque si el lector exige la llave antes de que la web la mande, el foro y el contacto dejan de poder escribir. Si algún día hay que rotarla: pon la nueva en Vercel, publica, y luego cámbiala en Render.
