// Soporte, términos y privacidad en español: el texto de origen.
//
// Términos y privacidad copian los borradores de docs/legal/
// (terminos-de-uso.md, contenido-y-retiro.md y privacidad.md) sin añadir nada
// nuevo: solo quitan las rutas internas del repositorio y ponen enlaces del
// sitio. Siguen siendo BORRADORES sin revisión de un abogado. Si cambia un
// borrador, cambia aquí y en los otros cinco idiomas a la vez.
import type { TextosLegales } from "./tipos.ts";

export const ES: TextosLegales = {
  enlaces: { soporte: "Ayuda", terminos: "Términos", privacidad: "Privacidad" },
  indice: "En esta página",
  aviso: {
    titulo: "Versión provisional",
    texto:
      "Este texto es un borrador preparado sin asesoría legal. No es un documento vigente ni constituye "
      + "consejo legal. Debe revisarlo un abogado de la jurisdicción donde opere el proyecto antes de "
      + "publicarse como definitivo, así que puede cambiar.",
    traduccion: "",
    fecha: "Borrador del 2 de enero de 2027.",
  },

  soporte: {
    titulo: "Ayuda",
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
          + "que no vale dinero. Puedes ver los temas, las gráficas y la Sala del jurado sin wallet; la wallet solo hace falta para votar.",
        ],
        puntos: [],
      },
      {
        titulo: "Conectar tu wallet y votar",
        parrafos: [
          "La {guia:guía de wallet} lo explica paso a paso, desde cero. En corto:",
        ],
        puntos: [
          "Instala Xaman en tu celular y crea una cuenta nueva, solo para jugar. Enciende {b:Developer mode} y cambia a {b:XRPL Testnet}.",
          "Consigue XRP de prueba desde Xaman o en el {grifo:grifo oficial}. Es gratis y no vale dinero.",
          "Abre un tema en voteRanking, toca {b:Votar} junto a tu favorito y luego {b:Es mi primera vez}. Te preguntamos tu edad una vez por temporada. Después, "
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
          "{b:Mi voto no aparece.} Espera unos segundos y recarga. Un voto cuenta solo cuando su wallet ya tiene cuenta aquí: si pagaste desde otra app, conecta esa wallet en voteRanking antes de que termine la temporada. Puedes revisar tus votos en {misVotos:Trove}.",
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
    ledger: {
      titulo: "Lee tu voto en el ledger",
      entrada:
        "El ledger es el cuaderno público donde se escribe cada voto. No es nuestro: muchas computadoras guardan la misma copia. Por eso no tienes que creernos: puedes ir a verlo.",
      como: {
        titulo: "Cómo encontrar tu voto",
        pasos: [
          "En {misVotos:Trove}, toca {botonLeer} junto a uno de tus votos. Si ya lo leíste, toca {botonVer}.",
          "Se abre el explorador: una página pública que muestra tu pago tal como quedó escrito.",
          "¿Quieres ver por quién es el voto? Abre la segunda pestaña, {b:Detallado}, y mira la primera nota: dice el tema y el candidato.",
        ],
      },
      para: {
        titulo: "Qué ganas con saberlo",
        puntos: [
          "{b:Lo compruebas tú.} Ves cuándo entró tu voto y qué wallet lo firmó, sin depender de nosotros.",
          "{b:Es más difícil engañarte.} La captura de un pago se puede falsificar. Busca el pago en un explorador que hayas abierto tú, no en un enlace que te mandaron.",
          "{b:Te sirve fuera de voteRanking.} Todos los pagos del XRP Ledger se leen igual, vengan de la app que vengan.",
          "{b:Es una habilidad con futuro.} Creemos que esta tecnología llegó para quedarse y que saber leerla será cada vez más útil.",
        ],
      },
      otros:
        "El XRP Ledger no es el único. Bitcoin y Ethereum tienen sus propios ledgers, con sus propios exploradores. El XRP Ledger también tiene varios: {exploradores:xrpl.org publica una lista}, en inglés. Para tus votos usa el que enlazamos, porque hoy están en la Testnet, la red de práctica.",
      cuidado:
        "Leer es gratis y no hace falta conectar tu wallet ni escribir ninguna clave. Si un explorador te pide tu clave secreta, es una trampa. El ledger es público para todos: quien conozca tu dirección puede ver tus votos. Y la Testnet se reinicia de vez en cuando. Después de un reinicio, los votos de antes ya no aparecen ahí.",
    },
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
          "{b:Tu edad}: antes de tu primer voto de cada temporada te preguntamos cuántos años tienes, y solo guardamos un rango: de 13 a 17, o 18 o más. Queda ligado a tu wallet como parte privada de tu perfil de fan. El sitio no se lo muestra a nadie más.",
        ],
      },
      {
        titulo: "3 bis. Wallets de terceros",
        parrafos: [],
        puntos: [
          "Las wallets con las que puedes conectarte, incluida Xaman, las hacen otras empresas y equipos. voteRanking {b:no las controla, no las audita ni las garantiza}, y {b:no tiene afiliación, patrocinio ni aval} de quienes las hacen.",
          "La ventana de conectar dice cuáles puedes usar hoy. Podemos agregar, poner en mantenimiento o quitar una wallet {b:en cualquier momento}. «En mantenimiento» se refiere a nuestra conexión con esa wallet, no a su servicio.",
          "Tu contraseña, tu clave secreta, tu frase de recuperación, tus respaldos y lo que apruebas en tu wallet son {b:tu responsabilidad}. voteRanking {b:nunca} te los pedirá, uses la wallet que uses.",
          "Cada wallet tiene sus propios términos y su propio aviso de privacidad. Léelos antes de usarla.",
          "Usa una cuenta hecha solo para la Testnet. Antes de firmar, revisa en tu wallet la red y el monto.",
          "Los nombres y logos de las wallets son de sus dueños. Aparecen solo para que reconozcas cada una, no como parte de los rankings.",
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
        parrafos: ["Estos términos pueden cambiar {b:en cualquier momento}. La versión vigente y su fecha estarán siempre publicadas en la plataforma."],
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
    /** La tercera parte: el sorteo de piezas únicas (docs/SORTEO.md). La página solo la
     * muestra con el sorteo encendido: lo apagado no se presenta como activo. */
    sorteo: {
      titulo: "Lucky Draw: sorteos de piezas únicas",
      entrada: "Cómo funcionan los sorteos de piezas únicas del sitio. El premio no tiene valor económico, y entrar no cuesta nada más que lo que pide la propia red.",
      secciones: [
        {
          titulo: "S1. Qué es el Lucky Draw",
          parrafos: [
            "El Lucky Draw es un sorteo de piezas únicas del sitio, llamadas Treasures, entre los fans que votan y piden entrar. "
            + "Celebra la participación: {b:nadie paga por entrar y nadie gana ni pierde dinero}.",
            "A diferencia de un ranking, aquí decide la suerte. No se apuesta nada, y lo que se gana no tiene valor económico.",
          ],
          puntos: [],
        },
        {
          titulo: "S2. El premio no tiene valor económico",
          parrafos: [],
          puntos: [
            "El premio es un {b:Treasure}: un dibujo y una tonada únicos, que nacen de la huella que señaló al ganador y se muestran en su Trove.",
            "{b:No tiene valor económico.} No es dinero, XRP, un token ni un NFT, y no da derecho a participación, rendimiento ni propiedad alguna.",
            "{b:No se puede transferir, vender ni canjear}, dentro o fuera del sitio. Es de la wallet que lo ganó.",
            "voteRanking puede retirar un Treasure si la wallet que lo ganó es expulsada por fingir ser muchas personas.",
          ],
        },
        {
          titulo: "S3. Entrar no cuesta nada más que la red",
          parrafos: [],
          puntos: [
            "{b:voteRanking no cobra nada} por entrar, y no hay nada que comprar para tener boletos.",
            "Para entrar firmas en tu wallet un pago de {b:0.000001 XRP} (1 drop) a la cuenta del proyecto. Es el mínimo que admite la red para dejar "
            + "escrita tu entrada en el ledger, más la comisión de la propia red. No es un precio, y es igual para todos.",
            "Mientras el proyecto opere en la {b:Testnet}, ese pago y esa comisión son XRP de prueba sin valor.",
            "Los boletos salen de seguir temas, que no cuesta: hoy, cada 3 semanas de la temporada en las que seguiste algún tema dan un boleto. "
            + "{b:Los Empujones no dan boletos}: pagar no mejora tu suerte.",
          ],
        },
        {
          titulo: "S4. Quién entra y qué entradas valen",
          parrafos: [],
          puntos: [
            "Solo entra quien lo pide. Cada sorteo necesita su propia firma.",
            "{b:Solo vale la entrada que nace de una solicitud del sitio.} Un pago enviado directo a la red con la nota del sorteo no participa. "
            + "No se borra ni se sanciona: queda en el ledger y sale marcado en la lista.",
            "Hoy, tu primer voto contado debe tener 7 días cuando cierra la lista, y con menos de 5 personas no hay sorteo; en ese caso nada se acumula para el siguiente.",
            "Las wallets con el mismo origen cuentan como una sola persona, y las wallets expulsadas no entran.",
            "Desde el sitio solo entran las cuentas que dijeron tener 18 años o más.",
          ],
        },
        {
          titulo: "S5. Cómo se elige al ganador",
          parrafos: [],
          puntos: [
            "Hay un sorteo cada semana y, al cierre de cada temporada, uno por cada tema y uno general. Cada persona puede ganar un sorteo semanal por temporada.",
            "Al cerrar la lista de entradas, el sitio la publica con su huella. El ganador sale de la huella de un ledger de XRPL que todavía no existe "
            + "en ese momento, así que {b:nadie, tampoco voteRanking, puede elegirlo}.",
            "Cualquiera puede repetir la cuenta con lo que está publicado.",
            "Si la red ya no guarda el ledger necesario, o la red de prueba se reinicia, ese sorteo se anula.",
          ],
        },
        {
          titulo: "S6. Lo que queda público",
          parrafos: [],
          puntos: [
            "Al entrar, {b:tu wallet, cuántas semanas llevas siguiendo temas y tus boletos} quedan en la lista pública del sorteo, y tu entrada queda escrita en el ledger, "
            + "que es público y permanente. Si ganas, tu wallet aparece como ganadora.",
            "{b:Por quién votaste no se publica}, y qué temas sigues tampoco. Si ocultas tus votos, el sitio te lo avisa antes de firmar.",
            "Al cierre de cada temporada, el sitio escribe en el ledger un acta con la huella de las listas y de los resultados.",
          ],
        },
      ],
    },
  },

  privacidad: {
    titulo: "Aviso de privacidad",
    fecha: "Borrador del 2 de enero de 2027.",
    descripcion:
      "Qué guarda hoy voteRanking sobre ti, qué puede ver todo el mundo, quién más lo maneja y cómo borrarlo. "
      + "Versión provisional.",
    entrada: "Esto es lo que el sitio guarda hoy, quién lo puede ver y cómo borrarlo.",
    dibujo: "Un candado adornado con una flor de cempasúchil que gira despacio, junto a tres bloques de cadena que brillan.",
    secciones: [
      {
        titulo: "1. Lo que todo el mundo ve en XRP Ledger",
        parrafos: [
          "Votar aquí es enviar un {b:pago en XRP Ledger}, una red pública. Eso hace estos datos {b:públicos y permanentes}:",
        ],
        puntos: [
          "La dirección de tu wallet.",
          "El monto, la fecha y la nota de cada voto: la comunidad, el ranking y el candidato. Los pagos de apoyo también son públicos ahí.",
          "voteRanking no puede borrar ni ocultar nada de eso en la red.",
        ],
      },
      {
        titulo: "2. Lo que todo el mundo ve en este sitio",
        parrafos: [],
        puntos: [
          "{b:Tu apodo, tu avatar dibujado y tu idioma}, si tu cuenta guarda uno. El avatar se dibuja a partir de la dirección de tu wallet y no lo guardamos.",
          "{b:Lo que escribes en la Sala del jurado}: tus mensajes, comentarios y postulaciones, con su fecha y el favorito que quieras mostrar. "
          + "Van ligados a la dirección de tu wallet, así que alguien puede unir tu apodo con tu dirección y con tus votos.",
          "{b:Tus votos}. Los datos públicos de este sitio dicen qué dirección de wallet dio cada uno, y quien conozca la tuya puede consultar cómo vota. Puedes prender "
          + "Oculto en voteRanking en tu cuenta, pero tus votos se siguen viendo en XRP Ledger.",
          "{b:El ranking de fans}, solo si pides estar en él: tu apodo, tu avatar, tu lugar y tus puntos, ligados a tu dirección. "
          + "El dinero nunca cuenta. Te puedes salir cuando quieras, y ocultar tus votos también te saca.",
          "{b:Lo que decide el equipo}. El registro de moderación es público y de él no se borra nada. Dice qué se hizo y por qué, "
          + "y puede mostrar la dirección de la wallet. Nunca dice quién reportó. Una wallet expulsada por fingir ser muchas personas lleva una marca pública.",
        ],
      },
      {
        titulo: "3. Lo que guarda tu cuenta",
        parrafos: [
          "Necesitas al menos 13 años para tener cuenta y al menos 18 para pagar desde este sitio. Preguntamos tu edad una vez por temporada y confiamos en tu respuesta.",
          "En el sitio, solo tú ves tus temas, tus cintas y tus misiones. Quienes administran voteRanking pueden leer la base de datos.",
          "Aquí una huella es un código calculado a partir de otro dato, no algo de tu cuerpo.",
        ],
        puntos: [
          "{b:Tu cuenta}: la dirección de tu wallet, tu apodo, tu idioma, el día en que la abriste y la última vez que entraste.",
          "{b:Tu rango de edad}: de 13 a 17, o 18 o más. Nunca tu edad exacta ni tu fecha de nacimiento. Queda ligado a tu wallet como parte privada de tu perfil de fan, y el sitio no se lo muestra a nadie más. "
          + "Si dices que tienes menos de 13, no abrimos la cuenta ni guardamos tu respuesta.",
          "{b:Tus temas}, hasta tres, si eliges alguno.",
          "{b:Tus cintas y tus misiones}: el orden que le das a un ranking, y las etapas y los sellos que has ganado. Una cinta no es un voto.",
          "{b:Cuándo dijiste \"Sigo con…\"}: el tema y el día, para contar tus misiones y tus boletos. Solo lo ves tú, y se borra con tu cuenta.",
          "{b:Tus reacciones y las postulaciones que apoyas}. Los demás solo ven cuántas hay.",
          "{b:Los reportes que envías}: qué reportaste, el motivo y tu nota. Los lee el equipo, y el sitio nunca muestra que son tuyos.",
          "{b:Tus entradas}: una huella de la llave de cada sesión y sus fechas. Una sesión dura hasta 30 días, pero su registro se queda hasta que borras tu cuenta. "
          + "También guardamos cerca de un día una huella del comprobante que nos da Xaman, para que no se use dos veces.",
          "{b:Tus elecciones y tus sanciones, si las hay}: si ocultas tus votos o entras al ranking de fans, y las pausas, faltas o advertencias del equipo.",
        ],
      },
      {
        titulo: "4. Lo que guardamos aunque no tengas cuenta",
        parrafos: [],
        puntos: [
          "{b:Una copia de los votos}, leída de XRP Ledger, incluidos los pagos que fallaron. Sirve para contar, y todavía no tiene fecha de borrado.",
          "{b:Totales sin nombres}. Al cerrar una temporada guardamos cuántos votos y cuántas wallets tuvo cada candidato. "
          + "Esos totales no dicen qué wallets fueron, y los conservamos sin fecha de borrado.",
          "{b:De dónde salieron los primeros fondos de una wallet}. El equipo puede consultar en XRP Ledger qué cuenta le puso fondos a cada wallet que votó, y guardar la respuesta. "
          + "Sirve para encontrar a quien finge ser muchas personas. Las wallets con fondos de la misma cuenta pueden contar como una sola persona.",
          "{b:Lo que escribes en el formulario de contacto}: tu nombre, tu correo, el motivo, el mensaje, el contenido que señalas, el idioma de la página y la fecha. "
          + "Solo lo lee el equipo. Todavía no definimos cuánto tiempo se guarda, y puedes pedir que lo borremos.",
          "{b:Una huella que cambia cada día}. Sale de tu dirección de internet cuando usas el formulario de contacto o pides una traducción, "
          + "y sirve para limitar cuántas envía cada persona. Guardamos la huella, no la dirección. A los dos días como mucho borramos lo que permitiría rastrearla.",
        ],
      },
      {
        titulo: "5. Visitas, solo si dices que sí",
        parrafos: [
          "Si aceptas la medición, contamos qué páginas abres y cuándo conectas una wallet, empiezas, firmas o terminas un voto (y en qué paso falla), "
          + "comentas, escribes, compartes o envías un mensaje de contacto. También guardamos el idioma de la página y si llegaste por la invitación de la alpha.",
          "Tu navegador elige un código al azar y guardamos solo una huella firmada de él, nunca tu dirección de internet ni tu wallet. "
          + "No usamos servicios de análisis de fuera. Se borra a los 90 días, y puedes parar y borrarlo cuando quieras al final de esta página. "
          + "Si tu navegador pide a los sitios que no te rastreen, no contamos nada.",
        ],
        puntos: [],
      },
      {
        titulo: "6. Lo que se queda en tu navegador",
        parrafos: [],
        puntos: [
          "{b:Hasta dos cookies}: una mantiene abierta tu sesión y la otra recuerda por un año el idioma que elegiste. Ninguna te sigue a otros sitios.",
          "{b:Notas que se quedan en este navegador}: tus ajustes de sonido y apariencia, los favoritos que eliges sin wallet, lo que ya viste, si aquí se conectó una wallet "
          + "y tu respuesta sobre la medición. Si conectas Xaman, su comprobante de entrada también se queda aquí.",
          "{b:Si conectas una wallet que no es Xaman}: cuál es y la dirección de tu cuenta, hasta que cierras sesión. También una marca de que la última vez no entraste con Xaman, hasta que vuelves a entrar con ella.",
          "{b:Lo que escribes en la Sala del jurado antes de publicarlo}: el texto, el título y el favorito que elegiste, hasta 7 días. No nos llega hasta que lo publicas, y se borra al publicarlo o descartarlo.",
          "{b:Un pago que espera tu firma}: la dirección de tu wallet, el monto, la hora, el enlace de Xaman y, si es un voto, el ranking y el candidato. "
          + "Sirve para retomarlo y que no pagues dos veces. La petición vence en Xaman a los 10 minutos. La nota se borra cuando el pago se confirma o se cancela; "
          + "si cierras la página antes, se borra cuando vuelves a abrir el sitio con la petición ya vencida o, si llegaste a firmar, cuando tu voto ya cuenta o pasó una hora. "
          + "Al cerrar sesión, borrar tu cuenta o entrar con otra wallet, tu dirección, el ranking y el candidato se borran enseguida; si la petición todavía se puede firmar, quedan solo su número, el monto y la hora hasta que venza.",
          "{b:La hora en que abriste tu sesión por última vez}, para avisar a tus otras pestañas.",
          "{b:Las cintas que acomodas sin cuenta}. Cuando entras, pueden pasar a tu cuenta.",
          "{b:Una marca de un día}, si no pudimos abrirte una cuenta. No dice por qué.",
          "Puedes borrar todo esto si borras los datos de este sitio en tu navegador.",
        ],
      },
      {
        titulo: "7. Quién más maneja tus datos",
        parrafos: [],
        puntos: [
          "{b:Vercel, Render y Neon}. Vercel entrega las páginas, Render hace funcionar el servidor y Neon guarda la base de datos. El servidor y la base están en Estados Unidos. "
          + "Vercel y Render reciben tu dirección de internet. Sus registros técnicos pueden guardarla junto con la página, la búsqueda o la dirección de wallet de cada consulta. "
          + "Cuánto tiempo depende de cada proveedor, y no hemos fijado un límite.",
          "{b:GitHub} guarda una copia cifrada de la base de datos que hacemos cada día. Cada copia se borra a los 14 días.",
          "{b:Copias adicionales}. Antes de cambios grandes y de pruebas hacemos copias completas de la base de datos en Neon. Todavía no tienen fecha de borrado. "
          + "Lo que borras sigue en esas copias, y en las diarias, hasta que se borra cada copia.",
          "{b:Xaman}. Cuando conectas o firmas, tu navegador habla directo con Xaman. Xaman recibe tu dirección de internet y lo que vas a firmar, "
          + "con el ranking y el candidato, y nos dice qué wallet firmó.",
          "{b:Las demás wallets}. Si conectas una que no es Xaman, tu navegador le pasa directo lo que vas a firmar, con el ranking y el candidato. Si esa wallet abre una ventana de su propio sitio, también recibe tu dirección de internet. A nosotros nos llega la dirección de tu cuenta y lo que firmaste, y somos nosotros quienes lo mandamos a XRP Ledger.",
          "{b:Anthropic} traduce los mensajes de la Sala del jurado cuando alguien toca Traducir, con su modelo Claude. Recibe solo el texto del mensaje o del título, "
          + "sin la wallet de quien lo escribió ni de quien lo pide. Guardamos la traducción para mostrarla a la siguiente persona.",
          "{b:Las redes sociales} no reciben nada de este sitio hasta que tocas su botón para compartir.",
          "Cada uno de estos servicios, y los servidores de XRP Ledger, tiene su propia política de privacidad.",
        ],
      },
      {
        titulo: "8. Lo que no hacemos",
        parrafos: [],
        puntos: [
          "No pedimos tu clave secreta ni tu frase de recuperación.",
          "No vendemos datos personales.",
          "No unimos tu wallet con tu identidad real salvo que tú lo hagas público.",
          "No pedimos tu correo, país, género ni ubicación para abrir una cuenta, y no adivinamos tus temas a partir de tus votos.",
        ],
      },
      {
        titulo: "9. Qué puedes borrar y qué se queda",
        parrafos: [],
        puntos: [
          "{b:Cuando quieras} puedes borrar tus temas, tu idioma, tus cintas y tus reacciones. También puedes cambiar o borrar tu apodo, y sale otro al azar en su lugar.",
          "{b:Si retiras un mensaje}, borramos su texto, sus reacciones, el favorito que mostraba y sus traducciones guardadas. "
          + "Queda la marca de que hubo un mensaje, y también el título de un hilo o el nombre de una postulación.",
          "{b:Si borras tu cuenta}, borramos enseguida tu apodo, temas, idioma, cintas, reacciones, misiones, sesiones y tu lugar en el ranking de fans. "
          + "Tu rango de edad se borra 30 días después de que lo diste. Si tus votos estaban ocultos aquí, dejan de estarlo.",
          "{b:Lo que se queda}: tus votos, tus mensajes y comentarios sin tu apodo y junto a tu dirección abreviada, "
          + "las postulaciones que hiciste o apoyaste, tus reportes y las decisiones del equipo. Si no quieres dejar tus mensajes, retíralos antes.",
          "{b:Los mensajes que el equipo oculta} se conservan para poder revisarlos. Si el equipo retira uno por una amenaza, datos personales o contenido ilegal, su texto se borra.",
        ],
      },
      {
        titulo: "10. Tus derechos y lo que falta",
        parrafos: [
          "Puedes pedir acceso, corrección o eliminación de los datos que voteRanking guarda fuera de la cadena desde el "
          + "{contacto:formulario de contacto} del sitio, con el motivo {motivoDatos}. Al enviarlo recibes un folio en pantalla.",
          "Pendiente de definir: quién es responsable del proyecto, su domicilio, un correo de contacto y los derechos que aplican en cada país.",
        ],
        puntos: [],
      },
    ],
  },
};
