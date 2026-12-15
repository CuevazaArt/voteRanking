# Indicativos: dónde vive voteRanking

En el pie de todas las páginas hay una franja, **"Dónde vive voteRanking"**, que dice sobre qué cadena y con qué wallet funciona el proyecto. Son indicativos, no patrocinios: nombran la tecnología que se usa y nada más.

Pedido de Juan (15 de diciembre de 2026): indicar que el proyecto vive en XRP Ledger y se firma con Xaman, y mostrar lo que viene después como "Próximamente".

## Qué se muestra

| Indicativo | Texto | Estado escrito | Logotipo |
| --- | --- | --- | --- |
| XRP Ledger | "Funciona sobre XRP Ledger" | "En red de prueba (Testnet)" | No. Lleva un emblema propio con las letras XRP, provisional |
| Xaman, con la firma conectada | "Los votos se firman con Xaman" | "En red de prueba (Testnet)" | No, solo texto |
| Xaman, sin clave configurada | "Firma con Xaman" | "Próximamente" | No, solo texto |
| XRPL EVM Sidechain | "XRPL EVM Sidechain" | "Próximamente" | Símbolo oficial, versión blanca |

Debajo va el aviso: "Los nombres y logotipos son de sus respectivos proyectos y aparecen solo para decir dónde funciona voteRanking. No hay patrocinio, alianza ni afiliación con ellos."

## Las reglas

1. **No decir más de lo que es cierto.** Hoy todo ocurre en la red de prueba, y por eso XRP Ledger lo dice. Mientras falte `NEXT_PUBLIC_XAMAN_API_KEY` la web vota en modo práctica (nada va a la cadena), así que Xaman sale como "Próximamente"; en cuanto la clave está puesta, cambia solo a "Los votos se firman con Xaman". La sidechain EVM no está activa (ver `MULTICADENA.md`), así que sale como "Próximamente".
2. **El estado va escrito.** "Próximamente" se lee; el borde punteado y el punto vacío solo lo acompañan. Nada depende del color.
3. **Un logotipo solo entra si su kit de marca lo permite**, con el archivo oficial sin tocar: sin recolorear, recortar, deformar ni atenuar. Por eso lo que viene después no se pinta en gris con un filtro: la guía de XRPL EVM pide no usar colores distintos a los de sus archivos. Su versión oficial ya es de un solo color (blanco).
4. **Sin patrocinio.** Ningún texto dice "oficial", "socio" ni "alianza". Cada indicativo enlaza al sitio de su proyecto.

Las pruebas de `frontend/lib/indicativos.test.ts` vigilan las cuatro.

## De dónde sale cada cosa

- **XRPL EVM Sidechain.** El archivo `frontend/public/marcas/xrpl-evm-simbolo.svg` es `logo_vector_mini.svg` del kit de marca enlazado en https://www.xrplevm.org/brand-kit, descargado el 15 de diciembre de 2026 y copiado sin cambios (la prueba compara su huella SHA-256). La guía de esa página dice que el logotipo existe en blanco o en negro, en dos variantes (símbolo y composición completa), y pide respetar el espacio que traen los archivos, no recortarlo, no crear variaciones y no usar otros colores. Se usa el símbolo con el nombre escrito al lado porque la composición completa, al tamaño del pie, deja la palabra "Sidechain" demasiado chica para leerse.
- **XRP.** Ripple escribió en 2018 que ninguna entidad tiene derechos legales sobre el símbolo de XRP y ofreció un kit para descargarlo (https://ripple.com/insights/growing-support-xrp-symbol/). **El símbolo todavía no está en la web**: el archivo del kit no se pudo descargar desde el entorno donde se preparó este cambio. Para sumarlo hace falta ese archivo, tal cual; no se redibuja.
- **Emblema provisional de XRP.** Mientras falta el símbolo, XRP Ledger lleva un emblema propio (pedido de Juan, 15 de diciembre de 2026: un marcador hecho aquí): la hoja de papel picado de la identidad (`IDENTIDAD.md`), en turquesa, con las letras "XRP". Es un dibujo de voteRanking, no el símbolo de XRP ni una imitación de su trazo, y el aviso de la franja lo dice. Se dibuja en `frontend/components/Indicativos.tsx` y está marcado como provisional en `EMBLEMA_XRP` (`frontend/lib/indicativos.ts`). Cuando esté el archivo oficial: copiarlo a `frontend/public/marcas/` sin tocar, darle `logo` a XRP Ledger y quitar `EMBLEMA_XRP` con su nota.
- **XRP Ledger y Xaman.** Sus nombres van como texto. No se encontró una política publicada de uso del logotipo de XRP Ledger; Xaman publica sus logotipos, pero no reglas de uso escritas.

Todo esto es una lectura de buena fe de lo que cada proyecto publica. **Un abogado lo confirma antes de la red principal**, junto con el resto del marco legal (`docs/legal/`).

## Cómo sumar o cambiar un indicativo

- Los textos viven en los diccionarios de los seis idiomas (`frontend/lib/i18n/`, clave `indicativos`; ver `IDIOMAS.md`): se cambian en los seis a la vez. Como el resto de las traducciones, son borradores sin revisar por una persona nativa. Los nombres de los proyectos no se traducen (`NOMBRES` en `frontend/lib/indicativos.ts`); en cada frase la marca `{nombre}` dice dónde va el nombre.
- La lista y el estado de cada uno salen de `indicativos()` en el mismo archivo. La franja se dibuja en `frontend/components/Indicativos.tsx` y sus estilos están en `frontend/app/globals.css`, bajo "Indicativos".
- Para sumar un logotipo: copiar el archivo oficial a `frontend/public/marcas/` sin modificarlo, anotar aquí de dónde salió y qué pide su guía, y registrar su huella SHA-256 como en `LOGO_XRPL_EVM`.
- Cuando una cadena se active de verdad, su indicativo pasa de "Próximamente" a activo en `indicativos()`, con el nombre de la red en la que funciona.
