// La ventana para elegir wallet y lo que se dice al firmar con una que no es Xaman
// (docs/OTHER_WALLETS.md), en español: el diccionario de origen. No viaja con lib/i18n/es.ts:
// solo lo descarga quien abre esa ventana o ya usa otra wallet aquí. `w` es su nombre.
export const WALLETS_ES = {
  ventana: {
    titulo: "Conecta tu wallet",
    que: "Elige la que ya usas. Conectar es gratis, y tus llaves nunca salen de tu wallet.",
    /** Los grupos. */
    celular: "En tu celular",
    computadora: "En tu computadora",
    /** Las que abren su propia ventana web, en el celular y en la computadora. */
    sinInstalar: "Sin instalar nada",
    /** Qué es cada una, en una línea. */
    xaman: { aqui: "Se abre en este teléfono.", codigo: "Escaneas un código con tu teléfono." },
    /** Las extensiones guardan su propia red. */
    extension: "Firmas aquí mismo, en tu navegador. Tiene que estar en la Testnet.",
    /** Una que todavía no sabe de XRPL y lo aprende al conectar. */
    complemento: "La primera vez te pide agregar un complemento llamado «XRP Ledger».",
    /** Debajo de ella, antes de tocarla. El nombre y el aviso son los de su ventana, que traduce el suyo a cada idioma. */
    avisoDelComplemento: (w: string) => `Lo confirmas dos veces. La segunda trae un aviso para que procedas con cuidado («Proceed with caution»), porque el complemento maneja las claves de tu cuenta de XRPL. ${w} no enseña la dirección de esa cuenta: te la damos aquí.`,
    web: "Se abre en su propia ventana. Ahí también puedes crear una.",
    /** La que firma con una passkey. */
    passkey: "Se abre en su propia ventana y te pide la huella, la cara o el PIN de tu aparato.",
    /** En una computadora sin nada de eso activado. Es lo que contesta el navegador, y puede equivocarse. */
    sinDesbloqueo: (w: string) => `Este equipo no parece tener activada la huella, la cara ni un PIN, y ${w} puede pedirte una llave USB. Activa un PIN en los ajustes del equipo, pruébala en tu celular o elige otra.`,
    usb: "Conéctala por USB y abre su app de XRP.",
    lista: "Instalada",
    conseguir: (w: string) => `Consigue ${w}`,
    /** Al volver de instalarla: la página no la ve hasta recargar. */
    recarga: "¿Ya la instalaste? {recargar:Recarga la página}",
    /** Las extensiones que no están en este navegador. `cuales`: sus nombres, ya unidos. */
    conExtension: (cuales: string) => `Con una extensión: ${cuales}`,
    /** Dentro de esa lista. `cuales`: las que guardan su propia red, unidas con «o». */
    enTestnet: (cuales: string) => `Antes de conectar, elige la Testnet en ${cuales}.`,
    /** En el celular: las que solo funcionan en la computadora. */
    soloComputadora: (cuales: string) => `Desde una computadora también puedes usar ${cuales}.`,
    /** Un aparato por USB, en un navegador que no lo sabe leer. */
    otroNavegador: (w: string) => `${w} funciona aquí con Chrome o Edge.`,
    /** La que se ve y no se puede elegir. Lo detenido es nuestra conexión, no su servicio. */
    mantenimiento: "En mantenimiento",
    enPausa: "Estamos trabajando en nuestra conexión con ella. Por ahora, elige otra.",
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
    /** Un aparato por USB no pregunta nada: lo elige la persona. */
    eligeAparato: (w: string) => `Paso 1 de 2: elige tu ${w} en la ventana que abre tu navegador.`,
    /** La primera vez, con la que aprende XRPL al conectar: qué va saliendo en su ventana. */
    complemento: (w: string) => `Si es la primera vez, ${w} te pide agregar «XRP Ledger». Confirma, marca la casilla en el aviso («Proceed with caution») y confirma otra vez. Luego te pide pasar a la Testnet.`,
    firma: "Paso 2 de 2: firma para entrar. No cuesta nada y no se manda nada a la red.",
    abriendo: "Listo. Abriendo tu cuenta…",
    /** Después de decir que con esa cuenta no se puede: cuál llegó. Debajo va la dirección entera, con su botón para copiarla. */
    compartio: (w: string) => `${w} compartió esta cuenta. Si querías otra, cámbiate a ella en ${w} y conéctala de nuevo.`,
    /** Lo mismo, con la que solo tiene una cuenta de XRPL y no la muestra en ninguna parte. */
    suCuenta: (w: string) => `Esta es tu cuenta de XRPL en ${w}. Copia la dirección de aquí, porque ${w} no la muestra.`,
    /** El botón que abre la ventana de una wallet web. Sin un toque, el navegador la bloquea. */
    abrir: (w: string) => `Abrir ${w}`,
    /** La wallet pone ese aviso en inglés y no deja firmar sin marcar su casilla. Aquí va solo lo que es cierto: a dónde lo mandamos nosotros. */
    avisoDeRed: (w: string) => `Al firmar, aquí y en cada voto, ${w} te avisa «You are not on Mainnet», porque todo pasa en la Testnet. Esta firma solo te deja entrar: no mueve dinero y no la mandamos a ningún ledger. Revisa que no diga ningún pago, marca la casilla y firma.`,
    /** Con una passkey. El PIN y la huella no salen del aparato: a la página solo le llega la firma. */
    passkey: (w: string) => `Tu aparato te va a pedir la huella, la cara o el PIN con que lo desbloqueas. Eso se revisa en tu aparato: ni ${w} ni nosotros lo vemos. Si te pide una llave USB y no tienes, cancela ahí: puedes activar un PIN, o usar tu celular u otra wallet.`,
    /** La solicitud puede quedarse en su ícono sin abrir nada, por ejemplo con la wallet en el panel lateral. */
    noSale: (w: string) => `La solicitud ya está en ${w}. Si no se abrió su ventana, toca su ícono en la barra del navegador: ahí te espera. Si dice que no hay ninguna cuenta, ábrela ahí con tu contraseña, cancela aquí y empieza otra vez.`,
    noSaleVentana: (w: string) => `¿No ves la ventana de ${w}? Puede estar detrás de esta. Si no se abrió nada, permite las ventanas emergentes en este sitio.`,
    noSaleAparato: (w: string) => `Mira la pantalla de tu ${w}: tiene que estar desbloqueada y con su app de XRP abierta.`,
  },
  /** Al firmar un voto. */
  voto: {
    preparando: "Preparando tu voto",
    /** Antes de abrir la ventana de una wallet web. */
    listo: "Tu voto está listo",
    abre: (w: string) => `Abre ${w} para ver tu voto y firmarlo. Nosotros lo mandamos a XRPL.`,
    teToca: (w: string) => `Te toca: firma en ${w}`,
    que: (w: string) => `${w} abrió una ventana con tu voto. Revisa que diga Testnet y firma. Nosotros lo mandamos a XRPL.`,
    /** `monto` ya trae su moneda. */
    avisoDeRed: (w: string, monto: string) => `${w} abrió una ventana con tu voto y te avisa «You are not on Mainnet», porque votas en la Testnet. Revisa que el pago sea de ${monto}, marca la casilla y firma. Nosotros solo lo mandamos a la Testnet.`,
    enElAparato: (w: string) => `Revisa tu voto en la pantalla de tu ${w} y apruébalo. Nosotros lo mandamos a XRPL Testnet.`,
    /** Para no dudar si ya se firmó o falta algo en la wallet. */
    sigueSola: (w: string) => `En cuanto firmes, esta página avanza sola. Mientras veas esto, ${w} todavía no contesta.`,
    /** Lo mismo, con la que después de firmar enseña lo firmado y se queda en su logo. También al entrar. */
    seQueda: (w: string) => `En cuanto firmes, esta página avanza sola. ${w} puede enseñarte un código largo, que es tu firma, y luego quedarse en su logo: cuando esta página ya avanzó, cierra esa ventana con la ✕.`,
    cancelar: "Cancelar este voto",
  },
  errores: {
    no_esta: (w: string) => `No encontramos ${w} en este navegador. Instálala y recarga la página.`,
    bloqueada: (w: string) => `${w} está bloqueada. Ábrela con tu contraseña y vuelve a intentarlo.`,
    otra_red: (w: string) => `${w} está en otra red. Cámbiala a XRPL Testnet y vuelve a intentarlo.`,
    sin_permiso: (w: string) => `${w} ya no está conectada con este sitio. Sal de tu cuenta aquí y conéctala otra vez.`,
    /** Ya tiene demasiadas sin contestar, o la persona dijo que no varias veces seguidas. */
    espera: (w: string) => `${w} no recibe más solicitudes por ahora. Toca su ícono en la barra del navegador: si hay una esperando, contéstala ahí y vuelve aquí. Si no hay ninguna, espera un par de minutos e inténtalo otra vez.`,
    sin_cuenta: (w: string) => `${w} no compartió ninguna cuenta.`,
    /** La wallet está, pero no carga su cuenta. */
    no_ve_cuenta: (w: string) => `${w} no encuentra ninguna cuenta. Toca su ícono en la barra del navegador, ábrela con tu contraseña y revisa que salga tu cuenta. Luego vuelve a intentarlo aquí. Si sigue igual, elige otra wallet.`,
    sin_ventana: (w: string) => `Tu navegador no dejó que ${w} abriera su ventana. Permite las ventanas emergentes en este sitio y vuelve a intentarlo.`,
    sin_aparato: (w: string) => `No vemos tu ${w}. Conéctala, desbloquéala y vuelve a intentarlo.`,
    app_cerrada: (w: string) => `Abre la app de XRP en tu ${w} y vuelve a intentarlo.`,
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
