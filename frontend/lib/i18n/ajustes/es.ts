// Los textos de Ajustes y del ícono en el teléfono (docs/EN_EL_CELULAR.md), en español: el
// diccionario de origen, como lib/i18n/es.ts. Van en su propia carpeta, como los de la liga y
// los del perfil. Cada idioma tiene aquí su archivo.
//
// Los nombres entre comillas son los que el teléfono le enseña a la persona en su idioma: si
// Apple o Google los cambian, se cambian aquí.
export const AJUSTES_ES = {
  /** El engranaje de la cabecera: su nombre y el título de la hoja que abre. */
  abrir: "Ajustes",
  titulo: "Ajustes",
  /** voteRanking como ícono en la pantalla de inicio. */
  icono: {
    titulo: "voteRanking en tu pantalla de inicio",
    que: "Deja su ícono junto a tus apps y ábrelo con un toque. Es el mismo sitio, en su propia ventana.",
    boton: "Poner el ícono",
    puesta: "Listo. Busca el ícono de voteRanking en tu pantalla de inicio.",
    cancelada: "Sin problema. Aquí sigue cuando quieras.",
    yaPuesta: "Ya usas voteRanking desde su ícono.",
    /** En iPhone y iPad ningún sitio puede poner su ícono: se enseñan los pasos. */
    iphone: {
      titulo: "En iPhone y iPad son dos pasos",
      compartir: "Toca Compartir. En Safari puede estar dentro del menú de tres puntos.",
      agregar: "Elige «Agregar a inicio».",
      nota: "El ícono abre voteRanking en su propia ventana. La primera vez, conecta ahí tu wallet de nuevo.",
    },
    menu: "Abre el menú de tu navegador y elige «Agregar a la pantalla principal» o «Instalar app».",
    otroAparato: "Esto es para tu celular: abre voteRanking ahí y toca el engranaje.",
  },
  /** Lo que ya estaba en la cabecera, reunido: cada interruptor dice qué cambia. */
  sonido: "La música y los efectos de la fiesta.",
  /** Un volumen más bajo para todo lo que suena. */
  volumen: { titulo: "Volumen bajo", que: "La música, la fiesta y los toques suenan más suave." },
  /** El sonido de cada toque. `primero`: con el sonido del sitio apagado, ni esto ni el volumen se pueden cambiar. */
  toques: { titulo: "Sonido al tocar", que: "Una nota corta de marimba en botones y enlaces.", primero: "Primero enciende el sonido." },
  /** El letrero del teatro, las primeras visitas: `espera`, antes del primer toque, no puede decir que ya suena. */
  letrero: {
    nombre: "El sonido del teatro", espera: "Toca para oír", suena: "Suena la música", bajar: "Bajar", apagar: "Apagar",
    bajo: "Ahora suena más bajo. Lo cambias en Ajustes.",
    apagado: "Sonido apagado. Lo enciendes con el botón del altavoz.",
  },
  animaciones: "Todo lo que se mueve. Apagadas, el sitio se queda quieto.",
  cuenta: {
    titulo: "Tu cuenta",
    que: "Tu apodo, tu foto, tu privacidad y tu wallet.",
    abrir: "Abrir mi cuenta",
  },
  /** La invitación: sale una sola vez, después de un voto que ya cuenta. */
  // El botón del pie de la hoja. Pedido del 28 de diciembre de 2026: un botón de guardar y salir
  // dentro de la página de ajustes del engranaje. Cada ajuste ya se guarda al tocarlo: el
  // botón es la salida clara, y `dicho` lo confirma al cerrar.
  guardar: {
    boton: "Guardar y salir",
    nota: "Lo que elijas se queda guardado en este aparato.",
    dicho: "Ajustes guardados.",
  },
  invitacion: {
    titulo: "¿Dejamos voteRanking en tu pantalla de inicio?",
    que: "Vuelve a votar con un toque. También lo encuentras en Ajustes, el engranaje de arriba.",
    no: "Ahora no",
  },
};
