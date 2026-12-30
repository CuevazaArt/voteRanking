// Los textos del perfil público y de los retos (docs/RETOS_Y_PERFIL.md), en español: el
// diccionario de origen, como lib/i18n/es.ts. Van en su propia carpeta porque son una sola
// función que se enciende aparte. Cada idioma tiene aquí su archivo.
import { escribirNumero } from "../../numeros.ts";

const cuenta = (n: number, uno: string, varios: string) => `${escribirNumero(n, "es")} ${n === 1 ? uno : varios}`;

/** El nombre del perfil público. Se escribe aquí una sola vez: las frases lo toman de esta constante. */
const PERFIL = "voterTrove";

export const SOCIAL_ES = {
  /** Elegidos el 27 de diciembre de 2026. `perfil` es un nombre propio: igual en todos los
   * idiomas. Cada reto lleva siempre una de las tres frases, la que toca a su código
   * (`fraseDelReto`, lib/social.ts). Ninguna otra frase ni dirección los repite. */
  nombres: { perfil: PERFIL, retos: ["¿Quién está conmigo?", "¿Te sumas?", "¿Coincidimos?"] as [string, string, string] },
  /** Los interruptores, en la hoja de la cuenta. */
  cuenta: {
    titulo: `Abrir mi ${PERFIL} a los demás`,
    que: "Quien tenga el enlace, o toque tu apodo, ve tu apodo, tu avatar y solo las partes que prendas. Nunca tu wallet, tu edad ni tus Empujones.",
    abierta: "Abierto. Prende abajo lo que quieras enseñar.",
    cerrada: `Cerrado. Ese enlace ya no sirve; si vuelves a abrir tu ${PERFIL}, tendrá otro.`,
    partes: {
      jury: { titulo: "Mis mensajes de la Sala del jurado", que: "Tus mensajes públicos con más reacciones." },
      seasons: { titulo: "Mis sellos de temporada", que: "En qué temporadas votaste y en cuántos temas." },
      shelf: { titulo: "Mi estantería", que: "Cada quien ve solo las formas a las que ya llegó. Las demás salen en sombra." },
      votes: { titulo: "Mis votos de esta temporada", que: "A quién le diste tu voto en cada tema." },
    },
    prendida: `Ya se ve en tu ${PERFIL}.`,
    apagada: `Ya no se ve en tu ${PERFIL}.`,
    conOculto: "No está disponible mientras tus votos estén ocultos.",
    ver: `Ver mi ${PERFIL}`,
    compartir: `Compartir mi ${PERFIL}`,
    texto: `Este es mi ${PERFIL} en voteRanking.`,
    fallo: "No se pudo cambiar",
    alOcultar: `Prenderlo también borra tus retos y apaga lo que tu ${PERFIL} enseña de tus votos.`,
    alBorrar: `También se borran tu ${PERFIL} y tus retos, con sus respuestas.`,
  },
  /** La página de un fan. */
  pagina: {
    descripcion: "Lo que este fan quiso enseñar en voteRanking.",
    titulo: (apodo: string) => `El ${PERFIL} de ${apodo}`,
    tuya: `Así ven tu ${PERFIL} los demás. Lo que se enseña lo cambias en tu cuenta.`,
    tuyaEstanteria: "Aquí ves todas tus formas. Los demás ven solo aquellas a las que ya llegaron.",
    nada: "Todavía no enseña nada aquí.",
    jurado: {
      titulo: "En la Sala del jurado",
      vacio: "Todavía no hay mensajes.",
      apoyos: (n: number) => (n === 1 ? "Reaccionó 1 persona" : `Reaccionaron ${escribirNumero(n, "es")} personas`),
      defiende: "Defiende a {nombre}",
      leer: "Leer completo",
    },
    sellos: {
      titulo: "Sellos de temporada",
      vacio: "Todavía no hay sellos.",
      sello: (n: number) => `Temporada ${n}`,
      temas: (n: number) => `Votó en ${cuenta(n, "tema", "temas")}`,
    },
    estanteria: {
      titulo: "Estantería",
      vacio: "Todavía no hay piezas.",
      nota: (apodo: string) => `Estas piezas son de ${apodo}. Las que están en sombra tienen una forma a la que tú todavía no llegas.`,
      entra: (apodo: string) => `Estas piezas son de ${apodo}. Cada forma sale en sombra hasta que tú también llegues a ella. Conecta tu wallet para ver las que ya te tocan.`,
      sombra: "En sombra",
    },
    votos: {
      titulo: "Sus votos de esta temporada",
      vacio: "Todavía no hay votos.",
      mas: (n: number) => `Y ${cuenta(n, "voto", "votos")} más.`,
    },
    reportar: "Avisar de un problema",
  },
  /** Crear un reto, después de votar. */
  crear: {
    boton: "Reta a un amigo",
    que: (dias: number) => `Tu amigo verá tu apodo y que votaste por {nombre}. El enlace dura ${dias} días y conserva este voto, aunque después muevas el tuyo.`,
    oculto: "Tus votos están ocultos. Quien tenga el enlace verá tu apodo y que votaste por {nombre}. El enlace conserva este voto, aunque después muevas el tuyo. Tus demás votos siguen ocultos.",
    si: "Crear el enlace",
    siOculto: "Enseñar solo este voto",
    no: "Mejor no",
    listo: "Tu reto está listo. Mándaselo a quien quieras.",
    compartir: "Mandar el reto",
    /** `frase` es la del reto: quien lo manda y quien lo abre leen la misma. */
    texto: (nombre: string, titulo: string, frase: string) => `Yo voté por ${nombre} en «${titulo}». ${frase}`,
    espera: "Tu voto todavía se está contando. Inténtalo en un momento.",
    fallo: "No se pudo crear el reto",
  },
  /** La página que abre el amigo. */
  /** El reto dice el voto que tenía quien lo lanzó, no el de hoy: puede moverlo después
   * (decisión del 30 de diciembre de 2026). */
  enlace: {
    descripcion: (nombre: string, titulo: string) => `El voto de un amigo al lanzar este reto: ${nombre}, en «${titulo}». ¿Estás de acuerdo?`,
    voto: (apodo: string) => `El voto de ${apodo} al lanzar este reto:`,
    /** Arriba del nombre, en la imagen del enlace. */
    enImagen: "Mi voto al lanzar este reto",
    pregunta: "¿Y tú?",
    contigo: (nombre: string) => `Estoy con ${nombre}`,
    otro: "Tengo otro favorito",
    como: "Votas como siempre, con tu propia wallet. Después tú decides si le mandas tu respuesta.",
    propio: "Este es tu reto. Así lo ven tus amigos.",
    verRespuestas: "Ver quién contestó",
    termina: (dias: number) => (dias <= 1 ? "Este reto termina hoy." : `Este reto termina en ${dias} días.`),
    juntos: "¡Están juntos en este reto!",
    distintos: (apodo: string, nombre: string) => `Tú votaste por ${nombre}. ${apodo} lanzó este reto con otro favorito.`,
    sala: "Arréglenlo en la Sala del jurado",
    quitar: "Quitar mi respuesta",
    quitada: "Tu respuesta se borró.",
  },
  /** Mandar la respuesta, cuando el voto ya cuenta. */
  responder: {
    titulo: (apodo: string) => `${apodo} quiere saber por quién votaste`,
    que: (apodo: string) => `Si la mandas, ${apodo} verá tu apodo y que votaste por {nombre}. Nadie más.`,
    oculto: (apodo: string) => `Tus votos están ocultos. Si la mandas, ${apodo} verá tu apodo y que votaste por {nombre}. Tus demás votos siguen ocultos.`,
    enviar: "Mandar mi respuesta",
    enviarOculto: "Enseñarle solo este voto",
    no: "No, gracias",
    enviada: (apodo: string) => `Listo. ${apodo} ya puede ver tu respuesta.`,
    fallo: "No se pudo mandar tu respuesta",
  },
  /** La lista de quien retó, en Trove, y su aviso. */
  mios: {
    titulo: "Tus retos",
    nota: "Solo tú ves esta lista.",
    nuevas: (n: number) => (n === 1 ? "Contestaron a uno de tus retos" : `Tus retos tienen ${escribirNumero(n, "es")} respuestas nuevas`),
    ver: "Ver",
    nueva: "Nueva",
    quedan: (dias: number) => (dias <= 1 ? "Se borra hoy" : `Se borra en ${dias} días`),
    nadie: "Nadie ha contestado todavía.",
    juntos: "¡Están juntos!",
    distintos: "Votó por {nombre}",
    cancelar: "Cancelar el reto",
    seguro: "¿Cancelar este reto? Se borra con sus respuestas.",
    fallo: "No se pudo cancelar",
  },
};
