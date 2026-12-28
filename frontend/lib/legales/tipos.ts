// La forma de los textos de las páginas de soporte, términos y privacidad
// (docs/LEGALES.md). Viven aparte de los diccionarios de la interfaz
// (lib/i18n/) porque son largos y solo los usan páginas del servidor: así no
// viajan al navegador en cada página.
//
// Los párrafos y los puntos pueden traer {marcas} (lib/i18n/rico.ts). Las que
// entiende cada página están en MARCAS_LEGALES (lib/legales/index.ts).

/** Un apartado: su título, sus párrafos y, si los hay, sus puntos. */
export type Bloque = {
  titulo: string;
  parrafos: string[];
  puntos: string[];
};

/** Lo que tienen en común las tres páginas. */
export type Pagina = {
  /** El título de la página (h1 y pestaña). */
  titulo: string;
  /** La descripción para buscadores y para la tarjeta al compartir. */
  descripcion: string;
  /** La entrada, debajo del título. */
  entrada: string;
  /** Lo que muestra el dibujo, para lectores de pantalla. */
  dibujo: string;
  secciones: Bloque[];
};

export type TextosLegales = {
  /** Los enlaces del pie. */
  enlaces: { soporte: string; terminos: string; privacidad: string };
  /** El nombre de la lista de apartados al principio de cada página. */
  indice: string;
  /** El aviso de versión provisional de términos y privacidad. */
  aviso: {
    titulo: string;
    /** Lo que dicen los borradores de docs/legal/ sobre sí mismos. */
    texto: string;
    /** Solo en los idiomas traducidos: que la traducción también es borrador. Vacío en español. */
    traduccion: string;
    /** La fecha de esta versión de los términos. */
    fecha: string;
  };
  soporte: Pagina & {
    /** Cómo leer un voto en el ledger y para qué sirve saberlo (docs/MISIONES.md, "La guía dibujada"). */
    ledger: {
      titulo: string;
      entrada: string;
      /** El dibujo de dónde está el número va dentro del segundo paso. */
      como: { titulo: string; pasos: string[] };
      para: { titulo: string; puntos: string[] };
      /** Que hay otros ledgers y otros exploradores. */
      otros: string;
      cuidado: string;
    };
    /** La línea final con los enlaces a términos y privacidad. */
    relacionadas: string;
  };
  terminos: Pagina & {
    /** La segunda parte de la página: la política de contenido y retiro. */
    contenido: { titulo: string; entrada: string; secciones: Bloque[] };
    /**
     * La tercera parte: el sorteo de piezas únicas (docs/SORTEO.md). La página solo la
     * muestra con el sorteo encendido: lo apagado no se presenta como activo.
     */
    sorteo: { titulo: string; entrada: string; secciones: Bloque[] };
  };
  privacidad: Pagina & {
    /** La fecha de esta versión del aviso de privacidad, que cambia aparte de los términos. */
    fecha: string;
  };
};
