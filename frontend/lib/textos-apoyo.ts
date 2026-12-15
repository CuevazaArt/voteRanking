// Todos los textos del botón Apoyar y de su página, en un solo lugar
// (docs/APOYO.md). Sin React y sin dependencias: se prueban con `npm test`
// (textos-apoyo.test.ts).
//
// Están juntos y separados del resto a propósito: cuando la web tenga varios
// idiomas, este objeto pasa tal cual al diccionario de cada idioma.
//
// La voz es la de la portada (lib/textos.ts): de fiesta y de tú, con frases
// cortas. Se dice "apoyo" y "apoyar", no "donación": qué palabra usar con
// dinero real la decide el abogado antes de la red principal.

export const APOYO = {
  /** El enlace con forma de botón en la cabecera. */
  boton: "Apoyar",
  /** El enlace del pie de página. */
  enlaceDelPie: "Apoya a voteRanking",

  pagina: {
    titulo: "Apoya a voteRanking",
    /** Para buscadores y para la pestaña del navegador. */
    descripcion:
      "Apoya a voteRanking con un pago voluntario en XRPL. Por ahora en la Testnet, con XRP de prueba que no vale dinero.",
    entrada:
      "voteRanking es de acceso libre. Si te gusta lo que ves, puedes apoyar al proyecto con lo que tú quieras. "
      + "Es voluntario y no compra votos ni ventajas.",
  },

  panel: {
    titulo: "Tu apoyo",
    elegir: "Elige cuánto",
    otroMonto: "Otro monto",
    campo: (moneda: string) => `Otro monto, en ${moneda}`,
    limites: (minimo: string, maximo: string) => `Entre ${minimo} y ${maximo}.`,
    apoyar: (monto: string) => `Apoyar con ${monto}`,
    conectar: "Conectar Xaman",
    conectarPractica: "Usar la wallet de práctica",
    conectando: "Conectando…",
    /** Antes de conectar la wallet. */
    paraApoyar: "Para apoyar, conecta tu wallet Xaman en la Testnet.",
    deTestnet: "En la Testnet se apoya con XRP de prueba, sin valor.",
    dePractica:
      "Todavía no hay conexión con Xaman, así que el apoyo es de práctica: no se envía nada a la cadena.",
    sinCuenta:
      "El lector todavía no tiene configurada la cuenta del proyecto: aún no se puede apoyar en la cadena.",
    sinForma: "Esta red todavía no tiene una forma de apoyar.",
    guia: "¿No tienes wallet? Así se crea una de prueba",
  },

  problemas: {
    vacio: "Escribe un monto.",
    formato: "Escribe el monto solo con números, por ejemplo 2.5.",
    minimo: (minimo: string) => `El apoyo más chico es de ${minimo}.`,
    maximo: (maximo: string) => `El apoyo más grande es de ${maximo}.`,
  },

  firma: {
    preparando: "Preparando la solicitud de firma…",
    conPractica: "Firmando con la wallet de práctica…",
    enviada: "Te enviamos la solicitud a Xaman en tu teléfono. También puedes abrirla desde aquí.",
    abre: "Abre Xaman para revisar y firmar tu apoyo.",
    abrir: "Abrir Xaman para firmar",
    qr: "Código QR de la solicitud de firma",
    qrPie: "En la computadora: escanéalo con Xaman.",
    esperando: "Esperando tu firma",
    cancelada: "Firma cancelada. No se envió nada.",
    fallo: "No se pudo firmar el apoyo.",
    sinFirma: "Esta wallet todavía no puede firmar un apoyo.",
  },

  gracias: {
    titulo: "¡Gracias por tu apoyo!",
    sello: "Gracias",
    enviado: (monto: string) => `Tu apoyo de ${monto} quedó firmado y enviado a la cuenta del proyecto.`,
    dePractica: (monto: string) => `Fue un apoyo de práctica de ${monto}: no se envió nada a la cadena.`,
    ver: "Ver la transacción en la Testnet",
    otraVez: "Apoyar otra vez",
    volver: "Ver los rankings",
  },

  saber: {
    titulo: "Lo que debes saber",
    puntos: [
      {
        titulo: "Es voluntario",
        texto: "Apoyar no da votos, lugares ni ventajas en ningún ranking. Tu voto vale lo mismo, apoyes o no.",
      },
      {
        titulo: "Queda a la vista",
        texto: "Cada apoyo es un pago público en XRPL a la cuenta del proyecto. Cualquiera puede verlo.",
      },
      {
        titulo: "Revisa antes de firmar",
        texto: "Un pago en la cadena no se puede deshacer. Mira bien el monto en tu wallet.",
      },
      {
        titulo: "Por ahora es de prueba",
        texto: "Estamos en la Testnet: el XRP de aquí no vale dinero y nadie recibe dinero real.",
      },
    ],
  },

  otras: {
    titulo: "Otras formas de apoyar",
    texto:
      "Hoy se apoya con XRP en la Testnet. Más adelante queremos sumar otras criptomonedas y otros medios de pago.",
    sinPagar: "También apoyas sin pagar nada: vota, propón rankings en el foro y comparte tus favoritos.",
    votar: "Ir a votar",
    foro: "Ir al foro",
  },
};

/** Todos los textos fijos del apoyo, para revisarlos de una vez en las pruebas. */
export function textosDeApoyo(): string[] {
  const out: string[] = [];
  const walk = (value: unknown) => {
    if (typeof value === "string") out.push(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") Object.values(value).forEach(walk);
  };
  walk(APOYO);
  return out;
}
