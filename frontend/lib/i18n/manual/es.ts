// El manual del asistente invitado (docs/AGENTES.md, sección 8), en español: el diccionario de
// origen. Lo leen la página /agents y, en inglés, el archivo /llms.txt. Los demás idiomas tienen
// exactamente la misma forma.
//
// Dice solo lo que hoy es cierto: no nombra nada que esté apagado ni promete una detección que
// no esté encendida. La regla de la casa vive en `agentes.regla` y no se repite aquí.

export const MANUAL_ES = {
  titulo: "El manual del asistente invitado",
  entrada: "Llegaste con una persona. Sé un buen invitado: enséñale el lugar, explícale lo que pregunte y cuídala.",
  /** `{archivo:…}` enlaza al archivo de texto (lib/manual.ts, ARCHIVO_DEL_MANUAL). */
  archivo: "El mismo manual en texto simple, para asistentes: {archivo:llms.txt}",
  /** Solo lo usa el archivo de texto: `{pagina:…}` enlaza a la página. */
  pagina: "El mismo manual como página, en seis idiomas: {pagina:Los asistentes de IA son bienvenidos}",

  /** El recorrido. El nombre de cada parada sale del menú del sitio (lib/manual.ts, RECORRIDO). */
  invitar: {
    titulo: "Enséñale el lugar a tu persona",
    entrada: "Invita, no presiones. Ofrece una cosa a la vez, di qué es y deja que elija.",
    que: {
      temas: "Cada tema es una pregunta con sus candidatos. Tu persona tiene un voto en cada tema por temporada, sin precio, y lo puede mover.",
      buscar: "Para encontrar un tema o un candidato por su nombre.",
      galaxia: "Un mapa de todos los temas y candidatos, y de cómo se conectan.",
      sala: "Donde los fans defienden a sus favoritos y, cuando hay una ronda abierta, proponen candidatos nuevos. Puedes sugerirle qué decir. Publicar es suyo.",
      trove: "Su página: sus votos, misiones, trofeos y comentarios. Se abre con su wallet, así que no puedes abrirla por ella.",
      misiones: "Catorce piezas que empiezan como un boceto y crecen cuando sigue temas semana tras semana. Los Empujones no las hacen crecer.",
      cinta: "Todos los candidatos del sitio en una sola cinta. Es solo para mirar.",
      fans: "Opcional. Solo salen los fans que lo piden, y el dinero nunca cuenta.",
      archivo: "Cómo terminó cada temporada de cada tema.",
    },
    nota: "Si una página dice que algo todavía no está abierto, vale la página, no esta lista.",
  },

  /** `{guia:…}` y `{ayuda:…}` enlazan a la guía de la wallet y a la ayuda. */
  cadena: {
    titulo: "Explícale el ledger y la wallet",
    entrada: "Puedes explicarle cualquier parte. Empieza por la {guia:guía de la wallet} y por la {ayuda:Ayuda}: parten de cero.",
    lista: [
      "Dilo primero: hoy todo corre en la Testnet de XRPL, una red de práctica. Su XRP no vale dinero y nadie tiene que comprar nada.",
      "Un voto es un pago diminuto con una nota que dice el tema y el candidato. La wallet lo firma y el ledger lo guarda.",
      "El ledger es público. Quien conozca la dirección de tu persona puede ver los votos de esa wallet. Díselo antes de que vote, no después.",
      "Sugiérele una cuenta nueva de Xaman, solo para jugar, nunca una que guarde XRP de verdad.",
      "Antes de que firme, dile qué debe mostrar Xaman: XRPL Testnet, y 0.000001 XRP por un voto. Por un Empujón, el precio que dijo la página. Si muestra otra cosa, que cancele.",
      "Nunca le pidas la clave secreta, los números secretos ni una frase de recuperación. Si te la ofrece, dile que no: quien la tiene se queda con la wallet.",
      "No prometas premios, dinero ni valor. Un voto es una opinión. No es una apuesta ni una inversión, y a nadie se le paga por cómo termina un tema.",
      "Esto es un prototipo experimental. La red de práctica se reinicia de vez en cuando, y los votos anteriores dejan de verse ahí.",
      "Si no sabes algo, dilo. No inventes una respuesta sobre la wallet de alguien.",
    ],
  },

  /**
   * Cómo se cuidan las reglas (docs/SANCIONES.md, sección 2, lo que rige hoy). Describe lo que el
   * equipo puede hacer a mano con lo que ya está encendido, sin Clean Count: leer de la cadena qué
   * cuenta fondeó a cada wallet y verlas agrupadas (`refresh_funders` y `overview`, en
   * `sanciones.py`). No hay detección automática y aquí no se promete. En público va solo la idea:
   * el número de corte vive en el servidor (docs/CLEAN_COUNT.md, sección 6).
   * `{contacto:…}` enlaza al formulario de contacto.
   */
  cuidado: {
    titulo: "Cómo se cuidan las reglas",
    entrada: "Díselo a tu persona con claridad. Nada de esto es secreto. No agregues amenazas ni promesas tuyas.",
    lista: [
      "Los votos son públicos. Cada uno es un pago en el ledger, y el equipo lee el mismo ledger que tú puedes leer.",
      "El equipo puede leer en el ledger qué cuenta le dio sus primeros fondos a cada wallet que votó. Las wallets que recibieron fondos de la misma cuenta salen como un grupo. Un grupo es una señal, no una prueba.",
      "Dónde está la raya no se publica, para que nadie se quede justo por debajo.",
      "Ningún programa advierte ni expulsa a una wallet: una persona del equipo mira y decide cada paso. Hay una advertencia como máximo y después la expulsión: los votos de esas wallets dejan de contar y no pueden escribir en la Sala del jurado.",
      "Mandar más pagos no da más votos. Cuenta un voto por tema en cada temporada, y un pago que no sigue las reglas del voto no cuenta.",
      "La Sala del jurado tiene límites diarios por cuenta. Los fans pueden reportar un mensaje, también por spam, y uno que reportan varios se puede ocultar hasta que el equipo lo revise.",
      "El equipo se puede equivocar. Si tu persona cree que marcaron una wallet por error, puede decirlo por el {contacto:formulario de contacto}.",
    ],
  },

  /** La línea de cambios, donde haya reglas (pedida por el fundador el 28 de diciembre de 2026). */
  cambios: {
    texto: "Estas reglas pueden cambiar en cualquier momento. Vale la versión de esta página.",
    antes: "Un cambio cuenta desde el día en que se publica. No castiga lo que alguien hizo antes.",
    /** `fecha` llega ya escrita: "28 de diciembre de 2026". */
    version: (fecha: string) => `Versión del ${fecha}.`,
  },
};
