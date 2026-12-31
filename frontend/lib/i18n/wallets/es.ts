// La ventana para elegir wallet y lo que se dice al firmar con una que no es Xaman
// (docs/OTHER_WALLETS.md), en español: el diccionario de origen. No viaja con lib/i18n/es.ts:
// solo lo descarga quien abre esa ventana o ya usa otra wallet aquí. `w` es su nombre.
export const WALLETS_ES = {
  ventana: {
    titulo: "Conecta tu wallet",
    que: "Elige la que ya usas. Conectar es gratis, y tus llaves nunca salen de tu wallet.",
    /** Los dos grupos. En cada aparato va primero el suyo. */
    celular: "En tu celular",
    computadora: "En tu computadora",
    /** Qué es cada una, en una línea. */
    xaman: { aqui: "Se abre en este teléfono.", codigo: "Escaneas un código con tu teléfono." },
    extension: "Firmas aquí mismo, en tu navegador.",
    lista: "Instalada",
    conseguir: (w: string) => `Consigue ${w}`,
    /** Al volver de instalarla: la página no la ve hasta recargar. */
    recarga: "¿Ya la instalaste? {recargar:Recarga la página}",
    /** En el celular, junto a una que solo funciona en la computadora. */
    soloComputadora: (w: string) => `${w} funciona aquí desde una computadora, con su extensión del navegador.`,
    prueba: "Todo pasa en la red de prueba de XRPL, con dinero de prueba.",
    cerrar: "Cerrar",
    cancelar: "Cancelar",
  },
  /** El enlace que abre esa ventana desde la hoja del voto. */
  otras: "Usar otra wallet",
  /** Mientras se conecta. Son dos aprobaciones. */
  conectar: {
    titulo: (w: string) => `Sigue en ${w}`,
    preparando: "Un momento…",
    cuenta: (w: string) => `Paso 1 de 2: ${w} te pregunta si compartes tu cuenta con voteRanking.`,
    firma: "Paso 2 de 2: firma para entrar. No cuesta nada y no se manda nada a la red.",
    abriendo: "Listo. Abriendo tu cuenta…",
    /** Si su ventana quedó detrás. */
    noSale: (w: string) => `¿No ves la ventana? Toca el ícono de ${w} en tu navegador.`,
  },
  /** Al firmar un voto. */
  voto: {
    preparando: "Preparando tu voto",
    teToca: (w: string) => `Te toca: firma en ${w}`,
    que: (w: string) => `${w} abrió una ventana con tu voto. Revisa que diga Testnet y firma. Nosotros lo mandamos a XRPL.`,
    cancelar: "Cancelar este voto",
  },
  errores: {
    no_esta: (w: string) => `No encontramos ${w} en este navegador. Instálala y recarga la página.`,
    bloqueada: (w: string) => `${w} está bloqueada. Ábrela con tu contraseña y vuelve a intentarlo.`,
    otra_red: (w: string) => `${w} está en otra red. Cámbiala a XRPL Testnet y vuelve a intentarlo.`,
    sin_permiso: (w: string) => `${w} ya no está conectada con este sitio. Sal de tu cuenta aquí y conéctala otra vez.`,
    espera: (w: string) => `${w} dejó de recibir solicitudes por un momento. Espera un poco y vuelve a intentarlo.`,
    sin_cuenta: (w: string) => `${w} no compartió ninguna cuenta.`,
    falla: (w: string) => `${w} no pudo firmar. No se envió nada. Vuelve a intentarlo.`,
    tarda: (w: string) => `${w} no contestó a tiempo. No se conectó nada. Vuelve a intentarlo.`,
    sin_mandar: "Firmaste, pero no pudimos confirmar que tu voto salió. Mira tus votos en unos minutos antes de votar otra vez.",
    vote_changed: (w: string) => `Lo que firmó ${w} no es el voto que le pedimos, así que no lo enviamos. No pagaste nada.`,
    bad_vote_signature: "Esa firma no es de la cuenta que conectaste aquí, así que no enviamos el voto. No pagaste nada.",
    vote_stale: "Tu wallet hizo otro pago mientras tanto y este voto ya no puede entrar. No pagaste nada. Vota otra vez.",
    vote_expired: "Se acabó el tiempo para firmar. No pagaste nada. Vuelve a intentarlo.",
    no_test_xrp: "A tu wallet le falta XRP de prueba, así que no se envió nada. Es gratis: la guía te dice cómo pedirlo.",
    wallets_off: "Todavía no abrimos esta wallet para tu cuenta. Mientras, puedes votar con Xaman.",
  },
};

export type TextosDeWallets = typeof WALLETS_ES;
