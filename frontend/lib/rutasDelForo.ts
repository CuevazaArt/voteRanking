// Las direcciones del puente del foro (/api/forum/...) van en inglés, como
// todo lo que el sitio muestra al mundo (docs/IDIOMAS.md). El lector las
// atiende todavía con sus nombres de siempre, en español (/foro/hilos,
// /foro/entrar…). Esta tabla traduce una a otra en un solo sitio, así la web
// y el lector pueden desplegarse en cualquier orden sin romper nada.
//
// `:c` y `:r` son la comunidad y el ranking; `:n` un número (hilo, mensaje,
// postulación, ronda). Lo que no está en la tabla no existe: el puente
// responde 404 sin preguntarle al lector.

const TABLA: ReadonlyArray<readonly [string, string]> = [
  ["sign-in/challenge", "entrar/reto"],
  ["sign-in/practice", "entrar/practica"],
  ["sign-in/receipt/challenge", "entrar/comprobante/reto"],
  ["sign-in/receipt", "entrar/comprobante"],
  ["sign-in", "entrar"],
  ["sign-out", "salir"],
  ["me", "yo"],
  ["account", "cuenta"],
  ["account/tastes", "cuenta/gustos"],
  ["account/language", "cuenta/idioma"],
  ["account/age", "cuenta/edad"],
  ["account/nickname", "cuenta/apodo"],
  ["account/photo", "cuenta/foto"],
  ["account/replies", "cuenta/respuestas"],
  ["account/votes", "cuenta/votos"],
  ["account/votes/:c/:r", "cuenta/votos/:c/:r"],
  ["account/missions", "cuenta/misiones"],
  ["account/votes-hidden", "cuenta/votos-ocultos"],
  ["account/fan-ranking", "cuenta/ranking-de-fans"],
  ["account/ribbons/:c/:r", "cuenta/cintas/:c/:r"],
  ["account/payment-permit", "cuenta/permiso-de-pago"],
  ["config", "config"],
  ["duel", "duelo"],
  ["threads", "hilos"],
  ["threads/:n", "hilos/:n"],
  ["threads/:n/posts", "hilos/:n/mensajes"],
  ["posts/:n", "mensajes/:n"],
  ["posts/:n/reactions", "mensajes/:n/reacciones"],
  ["posts/:n/image", "mensajes/:n/imagen"],
  ["images/:n/file", "imagenes/:n/archivo"],
  ["reports", "reportes"],
  ["quick-reports", "senales"],
  ["proposals", "propuestas"],
  ["proposals/check", "propuestas/revisar"],
  ["proposals/:n/person", "propuestas/:n/persona"],
  ["moderation", "moderacion"],
  ["moderation/queue", "moderacion/cola"],
  ["moderation/signals", "moderacion/senales"],
  ["moderation/signals/review", "moderacion/senales/revisar"],
  ["moderation/proposals", "moderacion/propuestas"],
  ["moderation/proposals/:n", "moderacion/propuestas/:n"],
  ["moderation/duels", "moderacion/duelos"],
  ["moderation/duels/:n/cancel", "moderacion/duelos/:n/cancelar"],
  ["moderation/nickname", "moderacion/apodo"],
  ["moderation/images", "moderacion/imagenes"],
  ["moderation/images/:n", "moderacion/imagenes/:n"],
  ["moderation/log", "moderacion/registro"],
  ["team", "equipo"],
  ["timeouts", "pausas"],
  ["sanctions", "sanciones"],
  ["sanctions/funders", "sanciones/origenes"],
  ["sanctions/blacklist/remove", "sanciones/lista-negra/quitar"],
  ["rankings", "rankings"],
  ["rankings/:c/:r/comments", "rankings/:c/:r/comentarios"],
  ["rankings/:c/:r/defenses", "rankings/:c/:r/defensas"],
  ["rankings/:c/:r/cycle", "rankings/:c/:r/ciclo"],
  ["rankings/:c/:r/rounds", "rankings/:c/:r/rondas"],
  ["rankings/:c/:r/rounds/close", "rankings/:c/:r/rondas/cerrar"],
  ["rankings/:c/:r/rounds/:n/fingerprint", "rankings/:c/:r/rondas/:n/huella"],
  ["rankings/:c/:r/nominations", "rankings/:c/:r/postulaciones"],
  ["comments/:n", "comentarios/:n"],
  ["nominations/:n/support", "postulaciones/:n/apoyo"],
  ["nominations/:n/withdraw", "postulaciones/:n/retirar"],
  ["nominations/:n/decision", "postulaciones/:n/decision"],
  ["translate", "traducir"],
  ["translations", "traducciones"],
  ["contact", "contacto"],
  ["contact/ticket", "contacto/boleto"],
  ["contact/inbox", "contacto/bandeja"],
  ["contact/inbox/:n", "contacto/bandeja/:n"],
  ["measure", "medicion"],
  ["measure/forget", "medicion/olvidar"],
  ["measure/summary", "medicion/resumen"],
];

/** Las rutas del puente, en inglés, para quien quiera listarlas (pruebas, docs). */
export const RUTAS_DEL_PUENTE = TABLA.map(([publica]) => publica);

/**
 * La ruta del lector (sin /foro delante) que corresponde a una ruta pública
 * del puente, ya partida en pedazos sin codificar. null si no existe.
 * ["threads", "7", "posts"] -> "hilos/7/mensajes".
 */
export function rutaDelLector(partes: readonly string[]): string | null {
  for (const [publica, lector] of TABLA) {
    const molde = publica.split("/");
    if (molde.length !== partes.length) continue;
    const valores: Record<string, string> = {};
    const encaja = molde.every((pedazo, i) => {
      const parte = partes[i];
      if (pedazo === ":n") return /^\d{1,12}$/.test(parte) && Boolean((valores[pedazo] = parte));
      if (pedazo.startsWith(":")) return Boolean((valores[pedazo] = parte));
      return pedazo === parte;
    });
    if (!encaja) continue;
    return lector
      .split("/")
      .map((pedazo) => encodeURIComponent(pedazo.startsWith(":") ? valores[pedazo] : pedazo))
      .join("/");
  }
  return null;
}
