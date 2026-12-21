# Las imágenes de los fans: foto de avatar y fan art

**Hoy están apagadas.** El código está listo, pero no se ve ni se puede subir nada hasta que Juan siga la [guía para encenderlas](GUIA_IMAGENES.md).

## 1. Lo que decidió Juan (21 de diciembre de 2026)

1. **"Cloudflare R2":** ahí se guardan las fotos (punto 10) y el fan art (punto 16). La cuenta la abre él.
2. La foto es **opcional y se puede borrar**, vive en nuestro servidor y nunca va a XRPL. Sin foto, cada quien conserva su criatura dibujada.
3. **"Decidirlo después"** para el dominio propio. El filtro contra material de abuso infantil lo necesita, así que todo queda apagado mientras tanto.
4. **"Yo solo por ahora":** él revisa solo durante la alpha.

## 2. Los números (provisionales, propuestos por Claude)

Viven juntos en `ImageRules` (`indexer/voteranking_indexer/images.py`).

| Regla | Valor |
| --- | --- |
| Quién puede subir | Cuenta con 7 días y un voto contado |
| Qué | JPG, PNG o WebP de hasta 4 MB, 128 px por lado como mínimo y 25 millones de puntos como máximo |
| Cuántas | Una por mensaje y 3 al día por fan, sumando fotos y fan art |
| Revisión | **Todas** esperan. Para después: que quien ya tenga 3 aprobadas publique sin espera (`VR_IMAGENES_SIN_ESPERA_DESDE=3`) |
| Fila máxima | 200 en espera |
| Tamaño guardado | Foto de 256 × 256; fan art de hasta 1600 px |

No se aceptan fotos de otras personas, contenido sexual, logos ni copias de arte oficial. Tampoco video ni audio.

## 3. El recorrido de una imagen

1. El fan elige el archivo, describe el fan art para quien no lo puede ver y marca que la imagen es suya. Esa casilla solo la marca él; se guarda la fecha y la versión del texto que leyó.
2. El mensaje se publica al instante y la imagen se cuelga de él. Si la imagen falla, el mensaje ya está a salvo y se puede intentar otra vez desde ahí.
3. El servidor mira qué archivo es de verdad, sin creerle al nombre. Lo recorta (foto) o lo achica (fan art) y **dibuja un archivo nuevo**, un WebP sin datos ocultos: ni cámara, ni fecha, ni ubicación. El original no se guarda.
4. Espera en el cubo de **revisión**, que no tiene dirección pública. La ven su autor y Juan, con su sesión.
5. Juan la ve en **Moderación → Fan images**. Llega tapada, y no se puede aprobar sin abrirla.
   - **Aprobar:** pasa al cubo **público**, con su etiqueta "Fan art" y el nombre de su autor.
   - **Rechazar:** el archivo se borra y el fan ve el motivo.
6. Lo publicado se puede quitar después desde la misma bandeja. Queda en el registro público, sin decir de quién era.

## 4. Cuándo se borra de verdad

| Pasa esto | Con el archivo |
| --- | --- |
| El fan borra su foto o su imagen, o pone otra foto y se aprueba | Se borra |
| El fan retira el mensaje, o el equipo lo retira | Se borra con él |
| La cuenta se cierra o se borra | Se borran todas sus imágenes |
| Juan la rechaza o la quita | Se borra |
| Se marca como posible abuso infantil | **Se sella** (sección 5) |

Una copia puede seguir viéndose hasta 10 minutos en la red de Cloudflare y en los navegadores que ya la abrieron. Si alguien la descargó, no hay forma de quitársela.

Si el almacén no contesta, el borrado queda anotado (`image_trash`) y se repite en el siguiente cambio o al arrancar.

Un mensaje **oculto** deja de mostrar su imagen, pero el archivo sigue ahí por si se restaura: quien tenga su dirección directa todavía la abre.

## 5. Posible abuso infantil

Al elegir ese motivo, la imagen deja de verse, sale del cubo público y se queda **sellada** en el de revisión. Nadie la vuelve a ver desde el sitio, tampoco Juan, y esa wallet ya no puede subir más. Al fan solo se le dice que no sigue las reglas.

No se borra porque, en Estados Unidos, [la ley](https://www.law.cornell.edu/uscode/text/18/2258A) obliga a los proveedores a denunciarlo a NCMEC y a conservar lo denunciado un año. Si eso aplica a este proyecto, y qué pide México, lo dice el abogado. Los pasos están en la [guía](GUIA_IMAGENES.md).

**El filtro no reemplaza la revisión.** [Cloudflare compara](https://developers.cloudflare.com/changelog/2025-02-04-easier-onboarding-for-csam-scanning-tool) las imágenes con listas de material ya conocido cuando entran a su caché, o sea después de publicarse. Lo que espera en la bandeja todavía no pasó por él, y lo nuevo o desconocido no lo detecta.

## 6. Cómo está hecho

| Pieza | Dónde |
| --- | --- |
| Reglas, revisión y limpieza | `indexer/voteranking_indexer/images.py` |
| Almacén (R2, con dos cubos) | `indexer/voteranking_indexer/storage.py` |
| Tablas `fan_images` e `image_trash` | la migración `imagenes_de_fans` |
| Qué falta para encender | `Settings.images_missing()` en `config.py` |
| Foto, fan art y bandeja | `frontend/components/Fotos.tsx`, `ImageTray.tsx` |

- **Bibliotecas nuevas en el lector:** Pillow, para abrir y volver a dibujar imágenes, y boto3, para hablar con R2. boto3 solo se carga si hay claves.
- La web las muestra solo si el lector las ofrece en `/me`. Con el lector apagado no aparece ningún botón.
- El archivo pasa por el puente de la web (`/api/forum`), igual que los mensajes. Vercel corta en 4.5 MB, y por eso el tope es 4.
- La foto **no** entra en las imágenes para compartir en redes: esas copias ya no se podrían borrar. Ahí sigue la criatura dibujada.
- Se abre una imagen a la vez, porque el servidor es chico.

**Apagarlas de urgencia:** vaciar `VR_IMAGENES` en Render. Dejan de mostrarse y de recibirse en todo el sitio. Para que tampoco abran sus direcciones directas, hay que desactivar el dominio en el cubo público.

## 7. Lo que falta verificar

- **Con R2 de verdad:** las pruebas usan un almacén en memoria y un servidor S3 de mentira.
- El filtro de Cloudflare sobre el dominio, cuando exista.
- La memoria en Render (512 MB) con fotos grandes.
- En un teléfono real: elegir desde la cámara y desde la galería.
- Los textos en japonés, coreano, portugués y alemán, con una persona nativa.
- El abogado: [legal/borrador-imagenes.md](legal/borrador-imagenes.md).
