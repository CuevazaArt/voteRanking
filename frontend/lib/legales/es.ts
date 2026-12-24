// Soporte, términos y privacidad en español: el texto de origen.
//
// Términos y privacidad copian los borradores de docs/legal/
// (terminos-de-uso.md, contenido-y-retiro.md y privacidad.md) sin añadir nada
// nuevo: solo quitan las rutas internas del repositorio y ponen enlaces del
// sitio. Siguen siendo BORRADORES sin revisión de un abogado. Si cambia un
// borrador, cambia aquí y en los otros cinco idiomas a la vez.
import type { TextosLegales } from "./tipos.ts";

export const ES: TextosLegales = {
  enlaces: { soporte: "Soporte", terminos: "Términos", privacidad: "Privacidad" },
  indice: "En esta página",
  aviso: {
    titulo: "Versión provisional",
    texto:
      "Este texto es un borrador preparado sin asesoría legal. No es un documento vigente ni constituye "
      + "consejo legal. Debe revisarlo un abogado de la jurisdicción donde opere el proyecto antes de "
      + "publicarse como definitivo, así que puede cambiar.",
    traduccion: "",
    fecha: "Borrador del 22 de diciembre de 2026.",
  },

  soporte: {
    titulo: "Soporte",
    descripcion:
      "Ayuda para conectar tu wallet Xaman y votar en voteRanking, que hoy funciona solo en la Testnet de XRPL. "
      + "Dudas frecuentes y cómo escribirle al equipo.",
    entrada: "¿Algo no sale? Aquí está lo que más se pregunta. Y si no lo encuentras, escríbenos: te lee una persona.",
    dibujo: "Un farolito de papel que se mece y alumbra un celular con una palomita verde en la pantalla.",
    secciones: [
      {
        titulo: "Antes de empezar",
        parrafos: [
          "voteRanking es un prototipo experimental. Funciona {b:solo en la Testnet de XRPL}, con XRP de prueba "
          + "que no vale dinero. Puedes ver los rankings, las gráficas y el foro sin wallet; la wallet solo hace falta para votar.",
        ],
        puntos: [],
      },
      {
        titulo: "Conectar Xaman y votar",
        parrafos: [
          "La {guia:guía de wallet} lo explica paso a paso, desde cero. En corto:",
        ],
        puntos: [
          "Instala Xaman en tu celular y crea una cuenta nueva, solo para jugar. Enciende {b:Developer mode} y cambia a {b:XRPL Testnet}.",
          "Consigue XRP de prueba desde Xaman o en el {grifo:grifo oficial}. Es gratis y no vale dinero.",
          "Abre un ranking en voteRanking, toca el botón de votar junto a tu favorito y conecta Xaman: "
          + "en la computadora escaneas un código QR; en el celular, Xaman se abre desde la página.",
          "Revisa en Xaman que diga {b:XRPL Testnet} y desliza para firmar. El voto queda confirmado unos segundos después.",
        ],
      },
      {
        titulo: "Si algo falla",
        parrafos: [],
        puntos: [
          "{b:La petición de firma ya no sirve.} Las peticiones de Xaman vencen al rato. Vuelve a votar desde el sitio y se crea una nueva.",
          "{b:Xaman dice que la cuenta no existe.} En la Testnet una cuenta empieza a existir cuando recibe XRP de prueba. Pídelos en el grifo y vuelve a intentar.",
          "{b:Xaman está en la red equivocada.} Para votar hoy, la cuenta debe ser de Testnet. La {guia:guía} dice cómo revisarlo.",
          "{b:Mi voto no aparece.} Espera unos segundos y recarga. Puedes revisar tus votos en {misVotos:Mis votos}.",
          "{b:La app de Xaman no abre o se traba.} Para problemas de la app, la {ayudaXaman:ayuda oficial de Xaman} es el mejor lugar.",
        ],
      },
      {
        titulo: "Cuida tu wallet",
        parrafos: [
          "voteRanking {b:nunca} te pedirá tu clave secreta ni tu frase de recuperación. Si alguien te las pide "
          + "en nombre de voteRanking, no somos nosotros. Las transacciones en XRPL son públicas e irreversibles: "
          + "revisa cada firma antes de aprobarla.",
        ],
        puntos: [],
      },
      {
        titulo: "Escríbenos",
        parrafos: [
          "Para lo que necesite al equipo, usa el {contacto:formulario de contacto}. No hace falta wallet ni cuenta. Elige el motivo que más se parezca:",
        ],
        puntos: [
          "{motivoFalla}: si algo del sitio no funciona.",
          "{motivoDatos}: para pedir acceso, corrección o eliminación de tus datos.",
          "{motivoRetiro}: para pedir que se retire un contenido.",
        ],
      },
    ],
    relacionadas: "También puedes leer los {terminos:términos de uso} y el {privacidad:aviso de privacidad}.",
  },

  terminos: {
    titulo: "Términos de uso",
    descripcion:
      "Las reglas de uso de voteRanking, un prototipo experimental en la Testnet de XRPL: votar no es apostar, "
      + "sin custodia de fondos y sin garantías. Versión provisional.",
    entrada: "Las reglas para usar voteRanking. Votar es opinar: no es apostar ni invertir.",
    dibujo: "Un pergamino de papel picado con un lápiz que todavía escribe renglones, entre estrellitas que titilan.",
    secciones: [
      {
        titulo: "0. Prototipo experimental",
        parrafos: [
          "voteRanking es un {b:prototipo experimental} que funciona {b:solo en la Testnet de XRPL}, con XRP de prueba "
          + "{b:sin valor económico}. No usa dinero real. Nada en la plataforma es una oferta, una apuesta, un juego de azar, "
          + "una inversión ni una invitación a comprar activos.",
        ],
        puntos: [],
      },
      {
        titulo: "1. Qué es voteRanking",
        parrafos: [
          "voteRanking es una plataforma de clasificación y ordenación colectiva. Las comunidades de fans crean rankings, "
          + "postulan candidatos y votan su orden usando wallets del XRP Ledger (\"XRPL\").",
        ],
        puntos: [],
      },
      {
        titulo: "2. Votar no es apostar",
        parrafos: [],
        puntos: [
          "Un voto es una {b:expresión de preferencia}, no una apuesta, un juego de azar ni una inversión.",
          "{b:Nadie recibe dinero, XRP, tokens ni premios económicos} por el resultado de un ranking.",
          "El único resultado de votar es la {b:posición} del candidato en el ranking y, para el fan, su posición en el ranking de fans.",
          "Los drops que se pagan por revotar son una {b:aportación al proyecto} para su mantenimiento y desarrollo. "
          + "{b:No son reembolsables} y no dan derecho a participación, rendimiento ni propiedad alguna.",
        ],
      },
      {
        titulo: "3. Wallets y transacciones",
        parrafos: [],
        puntos: [
          "Para votar usas tu propia wallet de XRPL. Tú custodias tus llaves; voteRanking {b:nunca} te pedirá tu clave secreta ni tu frase de recuperación.",
          "Las transacciones en XRPL son {b:públicas e irreversibles}. Revisa cada pago antes de firmarlo.",
          "La reserva de XRP que XRPL bloquea al activar una cuenta la exige la red, no voteRanking.",
          "Mientras el proyecto opere en la {b:Testnet}, los votos usan XRP de prueba sin valor.",
        ],
      },
      {
        titulo: "4. Tu voto, Empujones y reglas",
        parrafos: [],
        puntos: [
          "Cada wallet tiene un voto por ranking y por temporada, llamado «Tu voto». No tiene precio más allá del monto y la comisión mínimos de la propia red. Los votos adicionales, llamados «Empujones», cuestan drops según la tabla publicada.",
          "Las reglas de costo pueden cambiar entre temporadas; los cambios se anunciarán antes de aplicarse.",
          "Los Empujones cuestan el mayor de dos precios: uno sube con cada Empujón de tu wallet y el otro con los Empujones que el candidato ya tiene en la temporada, de cualquier wallet. La escala queda fija al abrirse cada temporada.",
          "Juego limpio: gastar mucho desde tu propia wallet está permitido, a un precio que sigue subiendo. Fingir ser muchas personas no: se prohíben las granjas de wallets, los bots, las cuentas falsas y los votos repartidos entre wallets que controla una misma persona o grupo, igual que los ataques a la plataforma y la explotación de fallos.",
          "Pena por fingir ser muchos: una advertencia a cada wallet involucrada y después la expulsión, sin segunda oportunidad. Las wallets expulsadas pierden sus votos y el acceso al foro, quedan marcadas en público como sancionadas, y la cuenta que las fondeó puede entrar en la lista negra. Si crees que una wallet se marcó por error, avísanos desde el {contacto:formulario de contacto}.",
        ],
      },
      {
        titulo: "5. Contenido de los usuarios",
        parrafos: [],
        puntos: [
          "Lo que publiques (postulaciones, nombres, comentarios en el foro, imágenes) debe respetar la {politica:política de contenido}.",
          "Conservas tus derechos sobre tu contenido y concedes a voteRanking una licencia no exclusiva y gratuita para "
          + "mostrarlo dentro de la plataforma y su difusión sin fines de lucro.",
          "Los nombres y marcas de los candidatos pertenecen a sus titulares. Mencionarlos en un ranking no implica afiliación ni respaldo.",
        ],
      },
      {
        titulo: "5 bis. Sin afiliación con los titulares",
        parrafos: [],
        puntos: [
          "voteRanking {b:no tiene relación, patrocinio ni aval} de los dueños de los personajes, obras, marcas o personas que aparecen en los rankings.",
          "Los rankings nombran a los candidatos {b:solo en texto}, como expresión de opinión de los fans.",
          "Las {b:imágenes oficiales y los logos} se muestran únicamente con licencia del titular.",
          "El {b:arte donado} se muestra solo bajo la licencia de donaciones del proyecto.",
          "El {b:fan art} se muestra siempre como fan art, con crédito al autor, y {b:nunca como oficial}.",
        ],
      },
      {
        titulo: "6. Sin custodia de fondos",
        parrafos: [],
        puntos: [
          "voteRanking y sus operadores {b:no custodian, guardan, administran ni controlan} fondos, llaves privadas, frases de recuperación ni wallets de los usuarios.",
          "Cada usuario firma sus transacciones con su propia wallet y es el único responsable de ella.",
          "voteRanking no es un banco, exchange, casa de apuestas, plataforma de inversión ni proveedor de servicios de activos virtuales.",
        ],
      },
      {
        titulo: "7. Sin garantías",
        parrafos: [
          "voteRanking se ofrece {b:\"tal cual\" y \"según disponibilidad\"}, sin garantías de ningún tipo, expresas o implícitas, "
          + "incluidas las de funcionamiento, comerciabilidad, idoneidad para un fin determinado, exactitud de los rankings, "
          + "seguridad o ausencia de errores.",
        ],
        puntos: [],
      },
      {
        titulo: "8. Limitación de responsabilidad",
        parrafos: ["En la máxima medida que permita la ley aplicable:"],
        puntos: [
          "voteRanking, sus operadores, colaboradores y contribuidores {b:no serán responsables} por daños directos, indirectos, "
          + "incidentales, especiales, consecuentes o punitivos, ni por pérdida de fondos, datos, ganancias u oportunidades, "
          + "derivados del uso o la imposibilidad de usar la plataforma.",
          "Esto incluye pérdidas causadas por errores del usuario, fallos o cambios de la red XRPL, wallets o servicios de terceros, "
          + "ataques informáticos o errores del software.",
          "Si alguna responsabilidad no pudiera excluirse, quedará limitada al monto que el usuario haya aportado a voteRanking "
          + "en los doce meses anteriores, o al mínimo que permita la ley.",
          "El usuario usa la plataforma bajo su propio riesgo y acepta mantener indemne a voteRanking frente a reclamaciones "
          + "derivadas de su uso indebido.",
        ],
      },
      {
        titulo: "9. Cambios",
        parrafos: ["Estos términos pueden actualizarse. La versión vigente y su fecha estarán siempre publicadas en la plataforma."],
        puntos: [],
      },
      {
        titulo: "10. Contacto y ley aplicable",
        parrafos: [
          "Para escribir al equipo usa el {contacto:formulario de contacto} del sitio.",
          "Pendiente de definir: entidad responsable, correo de contacto, jurisdicción y ley aplicable.",
        ],
        puntos: [],
      },
    ],
    contenido: {
      titulo: "Política de contenido y retiro",
      entrada: "Qué contenido se permite en voteRanking y cómo pedir que se retire algo.",
      secciones: [
        {
          titulo: "1. Qué se permite",
          parrafos: [
            "voteRanking es permisivo con los temas: cualquier comunidad puede rankear cualquier cosa, por trivial que sea. "
            + "Se espera debate apasionado entre fans.",
          ],
          puntos: [],
        },
        {
          titulo: "1 bis. Nombres, imágenes y aviso de no afiliación",
          parrafos: ["voteRanking no tiene relación con los dueños de los personajes, obras o marcas nombrados en los rankings."],
          puntos: [
            "{b:Nombres en texto:} se permiten para opinar y comparar.",
            "{b:Imágenes oficiales y logos:} solo con licencia del titular.",
            "{b:Arte donado:} solo bajo la licencia de donaciones del proyecto.",
            "{b:Fan art:} se marca como fan art, con crédito al autor, y nunca se presenta como oficial.",
            "Un candidato sin imagen con licencia se muestra con su nombre y un diseño genérico de voteRanking.",
          ],
        },
        {
          titulo: "2. Qué no se permite",
          parrafos: [],
          puntos: [
            "Contenido ilegal, o que promueva violencia, odio o acoso contra personas o grupos.",
            "Contenido sexual que involucre a menores, sin excepción.",
            "Datos personales de terceros sin su consentimiento (direcciones, teléfonos, documentos).",
            "Rankings diseñados para humillar o señalar a personas privadas.",
            "Suplantar a titulares de derechos o presentar fan art como oficial.",
            "Spam, estafas o enlaces maliciosos.",
          ],
        },
        {
          titulo: "3. Cómo pedir que se retire algo",
          parrafos: ["Cualquier persona puede pedir el retiro de contenido, en especial titulares de derechos de autor o marca:"],
          puntos: [
            "Identifica el contenido (enlace o nombre del ranking y candidato).",
            "Explica el motivo (derechos de autor, marca, privacidad, otro).",
            "Si eres titular de derechos, indica la obra protegida y declara de buena fe que el uso no está autorizado.",
            "Envía la solicitud desde el {contacto:formulario de contacto} del sitio, con el motivo {motivoRetiro}. "
            + "Al enviarla recibes un folio en pantalla: guárdalo.",
          ],
        },
        {
          titulo: "Después de pedirlo",
          parrafos: [
            "voteRanking revisará la solicitud y, si procede, ocultará el contenido de la plataforma. Quien publicó el contenido "
            + "podrá responder. Los votos y registros ya escritos en XRPL son inmutables; lo que se retira es su visualización en voteRanking.",
          ],
          puntos: [],
        },
        {
          titulo: "4. Moderación",
          parrafos: [
            "Cada persona publica en su nombre, no en el de voteRanking. La moderación combina reportes de la comunidad y revisión del equipo, y reduce el alcance de quien difunde odio:",
          ],
          puntos: [
            "Primera falta confirmada: el mensaje se pliega y pierde su tarjeta para compartir.",
            "Segunda: sus mensajes nuevos solo los ven esa persona y el equipo hasta que el equipo los apruebe.",
            "Tercera: ya no puede escribir en el foro.",
            "Las amenazas, los datos personales de otras personas y el material de abuso sexual infantil se retiran en cuanto nos avisan, y cuentan como falta.",
          ],
        },
      ],
    },
  },

  privacidad: {
    titulo: "Aviso de privacidad",
    descripcion:
      "Qué datos trata voteRanking, qué es público por naturaleza en el XRP Ledger y cómo pedir acceso, "
      + "corrección o eliminación de tus datos. Versión provisional.",
    entrada: "Votar en voteRanking deja huella pública en la cadena. Aquí está qué es público, qué guardamos y qué no hacemos.",
    dibujo: "Un candado adornado con una flor de cempasúchil que gira despacio, junto a tres bloques de cadena que brillan.",
    secciones: [
      {
        titulo: "1. Lo que es público por naturaleza",
        parrafos: [
          "Votar en voteRanking es enviar un {b:pago en el XRP Ledger}. Eso hace {b:públicos y permanentes}, para cualquiera que consulte la red:",
        ],
        puntos: [
          "La dirección de tu wallet.",
          "El monto, la fecha y el memo del voto (comunidad, ranking y candidato).",
          "voteRanking no puede borrar ni ocultar esos datos de la red.",
        ],
      },
      {
        titulo: "2. Lo que voteRanking trata",
        parrafos: [],
        puntos: [
          "{b:Dirección de wallet y votos}, leídos de XRPL para calcular rankings y el ranking de fans.",
          "{b:Datos que decidas aportar}, como un alias, tu participación en el foro o el crédito de una donación.",
          "{b:Lo que escribas en el formulario de contacto}: tu nombre, tu correo, el motivo y el mensaje, con su fecha, para poder atenderte. "
          + "Solo lo lee el equipo. No se guarda tu dirección de internet: solo una huella que cambia cada día y sirve para limitar los envíos. "
          + "El tiempo que se conservan estos mensajes está pendiente de definir.",
          "{b:Traducciones del foro}: cuando alguien toca Traducir en un mensaje del foro, el texto de ese mensaje se envía a un proveedor "
          + "de traducción automática y la traducción se guarda para mostrarla a quien la pida después. Para limitar cuántas traducciones "
          + "pide cada visitante se guarda una huella que cambia cada día, no tu dirección de internet. Si retiras tu mensaje, también se "
          + "borran sus traducciones guardadas.",
          "{b:Datos técnicos mínimos} para operar el sitio (por ejemplo, registros del servidor), conservados el tiempo necesario.",
          "{b:Reportes de un toque}: al tocar Reportar guardamos qué reportaste, la página, la hora y el idioma de la página. Si tu cuenta está abierta, "
          + "también tu wallet; si no, una huella que cambia cada día, nunca tu dirección de internet. Solo lo ve el equipo. "
          + "Se borra a los 30 días, un plazo que un abogado aún debe revisar.",
          "{b:Visitas, solo si dices que sí}: si aceptas la medición en el aviso del sitio, contamos qué páginas abres y cuándo conectas una wallet, empiezas, firmas o terminas un voto (y en qué paso falla un voto), comentas, compartes o envías un mensaje de contacto, junto con el idioma de la página y si llegaste por la invitación de la alpha. Tu navegador elige un código al azar y guardamos solo una huella firmada de él, nunca tu dirección de internet. No usamos servicios de análisis de fuera. Se borra a los 90 días, y puedes parar y borrarlo cuando quieras en esta página. Si tu navegador pide a los sitios que no te rastreen, no contamos nada.",
        ],
      },
      {
        titulo: "3. Lo que no hacemos",
        parrafos: [],
        puntos: [
          "No pedimos tu clave secreta ni tu frase de recuperación.",
          "No vendemos datos personales.",
          "No unimos tu wallet con tu identidad real salvo que tú lo hagas público.",
        ],
      },
      {
        titulo: "4. Servicios de terceros",
        parrafos: [
          "Las wallets (por ejemplo Xaman) y los nodos de XRPL tienen sus propias políticas de privacidad.",
          "La traducción automática la hace Anthropic (modelo Claude), que recibe solo el texto del mensaje o del título que se pide "
          + "traducir, sin la wallet de quien lo escribió ni de quien lo pide. Anthropic tiene su propia política de privacidad. "
          + "Pendiente: revisar con un abogado las condiciones de uso de datos del proveedor y si hace falta avisarlo junto al botón.",
        ],
        puntos: [],
      },
      {
        titulo: "5. Tus derechos",
        parrafos: [
          "Puedes pedir acceso, corrección o eliminación de los datos que voteRanking guarda fuera de la cadena desde el "
          + "{contacto:formulario de contacto} del sitio, con el motivo {motivoDatos}. Al enviarlo recibes un folio en pantalla.",
          "Pendiente de definir: correo de contacto, cuando el proyecto tenga dominio, y los derechos aplicables según la jurisdicción.",
        ],
        puntos: [],
      },
    ],
  },
};
