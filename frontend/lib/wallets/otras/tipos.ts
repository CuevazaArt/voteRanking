// Lo único que cambia de una wallet a otra (docs/OTHER_WALLETS.md). Todo lo demás, desde
// entrar hasta mandar el voto, es de conector.ts y es igual para todas.

/** Un pago o un reto, tal como lo arma el servidor. */
export type Transaccion = Record<string, unknown>;

/** Por qué una wallet no hizo lo que se le pidió. La frase vive en lib/i18n/wallets/. */
export type Motivo =
  | "cancelada" // la persona dijo que no
  | "no_esta" // no está instalada en este navegador
  | "bloqueada" // está cerrada con su contraseña
  | "otra_red" // no está en la red de prueba
  | "sin_permiso" // ya no deja que este sitio le pida firmas
  | "espera" // dejó de aceptar solicitudes por un rato
  | "sin_cuenta" // no compartió ninguna cuenta
  | "no_ve_cuenta" // dice que no tiene ninguna, aunque la persona ya la haya creado
  | "sin_ventana" // el navegador no la dejó abrir su ventana
  | "sin_aparato" // no se ve el aparato por USB
  | "app_cerrada" // el aparato no tiene abierta su app de XRP
  | "falla"; // cualquier otra cosa

export class NoFirmo extends Error {
  motivo: Motivo;
  constructor(motivo: Motivo, detalle = "") {
    super(detalle || motivo);
    this.motivo = motivo;
  }
}

/** Dónde firma la persona: una extensión de su navegador, una ventana web que abre la propia wallet,
 * o un aparato conectado por USB. */
export type Donde = "extension" | "ventana" | "usb";

/** Una wallet que firma en la misma página. Para sumar otra se escribe uno de estos. */
export type Firmante = {
  id: string;
  /** Su nombre, tal como lo escribe ella. */
  label: string;
  /** Su página oficial para conseguirla. */
  conseguir: string;
  donde: Donde;
  /** Todavía no sabe de XRPL: la primera vez le pide a la persona agregarlo. Su cuenta de XRPL es una
   * sola, y la wallet no la muestra. */
  complemento?: true;
  /** Firma con una passkey: el aparato pide la huella, la cara o el PIN con que se desbloquea. */
  passkey?: true;
  /** Con la Testnet pone un aviso grande, "You are not on Mainnet", y no deja firmar sin marcar su
   * casilla. Se dice antes, para que no asuste. */
  avisaDeRed?: true;
  /** Después de firmar, su ventana enseña lo firmado como un código largo y puede quedarse en su logo. Se dice
   * antes: la página ya tiene la respuesta, y esa ventana se puede cerrar. */
  seQueda?: true;
  /** De dónde sale su logo (docs/INDICATIVOS.md, "Wallets"): un archivo nuestro, si su marca lo deja, o el ícono
   * que entrega ella misma si está instalada. Sin ninguno va su nombre. */
  logo?(): string | undefined;
  /** ¿Se puede usar en este navegador? No le pregunta nada a la wallet ni abre nada. */
  esta(): boolean;
  /** Pide que comparta su cuenta. Devuelve la dirección. */
  conectar(): Promise<string>;
  /** ¿La wallet está ahora en la red de prueba de XRPL? Se pregunta antes de pedirle cada firma: un
   * pago de Testnet no dice de qué red es (docs/OTHER_WALLETS.md, "Only on Testnet"). No abre nada.
   * La que no guarda una red, y la recibe escrita en cada solicitud, contesta que sí. */
  enTestnet(): Promise<boolean>;
  /** Firma sin mandar nada a la red, y devuelve lo firmado en hexadecimal. `completa`: la
   * transacción ya trae todo, y la wallet no debe agregarle nada. */
  firmar(tx: Transaccion, cuenta: string, completa: boolean): Promise<string>;
  /** Solo las que abren una ventana: ¿la de antes sigue abierta para la siguiente solicitud? Si no,
   * hace falta otro toque: el navegador no deja abrir una ventana sin él. */
  sigueAbierta?(): boolean;
  /** Cierra lo que dejó abierto, cuando la persona cancela aquí. */
  soltar?(): void;
  /** Quita de la wallet lo que la entrada le pidió y quedó sin contestar, cuando la persona cancela
   * aquí. Solo al entrar: puede costar el permiso que ya dio. */
  retirar?(): void;
};
