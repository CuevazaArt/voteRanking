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
  | "falla"; // cualquier otra cosa

export class NoFirmo extends Error {
  motivo: Motivo;
  constructor(motivo: Motivo, detalle = "") {
    super(detalle || motivo);
    this.motivo = motivo;
  }
}

/** Una wallet que firma en la misma página. Para sumar otra se escribe uno de estos. */
export type Firmante = {
  id: string;
  /** Su nombre, tal como lo escribe ella. */
  label: string;
  /** Su página oficial para conseguirla. */
  conseguir: string;
  /** ¿Está en este navegador? No le pregunta nada a la wallet ni abre nada. */
  esta(): boolean;
  /** Pide que comparta su cuenta. Devuelve la dirección. */
  conectar(): Promise<string>;
  /** ¿La wallet está ahora en la red de prueba de XRPL? Se pregunta antes de pedirle cada firma: un
   * pago de Testnet no dice de qué red es (docs/OTHER_WALLETS.md, "Only on Testnet"). No abre nada. */
  enTestnet(): Promise<boolean>;
  /** Firma sin mandar nada a la red, y devuelve lo firmado en hexadecimal. `completa`: la
   * transacción ya trae todo, y la wallet no debe agregarle nada. */
  firmar(tx: Transaccion, cuenta: string, completa: boolean): Promise<string>;
};
