// Solo para las pruebas: un navegador de mentira con su audio, para ver qué se
// le pide y cuándo. No suena: apunta cada nota, cada volumen y cada vez que el
// audio nace, se duerme o despierta. El reloj lo mueve la prueba.
export type Salida = { valor: number; cambios: { a: number; cuando: number }[]; suelta: boolean };

/** El audio solo, sin su página: para ponerlo en la de pagina.ts. `reloj`: la hora, en milisegundos. */
export function audioDeMentira(reloj: () => number) {
  const contextos: Contexto[] = [];
  /** Las notas que se pidieron, con la hora y el volumen de la salida por la que van. */
  const notas: { cuando: number; sale: Nodo | null }[] = [];

  class Parametro {
    value = 1;
    cambios: { a: number; cuando: number }[] = [];
    setValueAtTime() {}
    exponentialRampToValueAtTime() {}
    cancelScheduledValues() {}
    setTargetAtTime(a: number, cuando: number) { this.cambios.push({ a, cuando }); }
  }
  class Nodo {
    type = ""; buffer: unknown = null; suelto = false;
    frequency = new Parametro(); gain = new Parametro(); Q = new Parametro(); threshold = new Parametro(); ratio = new Parametro();
    va: Nodo | null = null;
    connect<T extends Nodo>(otro: T) { this.va = otro; return otro; }
    disconnect() { this.suelto = true; }
    start(t = 0) { notas.push({ cuando: t, sale: this }); }
    stop() {}
  }
  class Contexto {
    state = "suspended"; sampleRate = 10; destination = new Nodo(); onstatechange: (() => void) | null = null;
    /** Con el reloj parado dice que suena, pero no. */
    parado = false;
    /** Falso: `resume` se queda pidiendo permiso, como sin toque. */
    deja = false;
    sacudidas = 0;
    private marca = 0; private desde = 0;
    private esperan: (() => void)[] = [];
    constructor() { contextos.push(this); }
    get currentTime() { return this.state === "running" && !this.parado ? this.marca + (reloj() - this.desde) / 1000 : this.marca; }
    private cambia(a: string) {
      this.marca = this.currentTime; this.desde = reloj();
      if (this.state === a) return;
      this.state = a;
      this.onstatechange?.();
    }
    /** El navegador deja sonar: contesta a quien lo había pedido. */
    permite() { this.deja = true; this.cambia("running"); for (const r of this.esperan.splice(0)) r(); }
    duerme() { this.deja = false; this.cambia("suspended"); }
    resume() {
      if (this.deja) { this.cambia("running"); return Promise.resolve(); }
      return new Promise<void>((cumple) => this.esperan.push(cumple));
    }
    suspend() { this.sacudidas++; this.cambia("suspended"); return Promise.resolve(); }
    close() { this.cambia("closed"); return Promise.resolve(); }
    createOscillator() { return new Nodo(); }
    createGain() { return new Nodo(); }
    createBufferSource() { return new Nodo(); }
    createBiquadFilter() { return new Nodo(); }
    createDynamicsCompressor() { return new Nodo(); }
    createBuffer() { return { getChannelData: () => new Float32Array(10) }; }
  }
  return { Contexto, contextos, notas };
}

export function ponerAudio() {
  let ahora = 0;
  const { Contexto, contextos, notas } = audioDeMentira(() => ahora);
  const guardado = new Map<string, string>();
  /** Algo que se toca: `que` son los selectores que cumple. */
  class Elemento {
    que: readonly string[];
    constructor(que: readonly string[] = []) { this.que = que; }
    matches(s: string) { return s.split(", ").some((x) => this.que.includes(x)); }
    closest(s: string) { return this.matches(s) ? this : null; }
  }
  const ventana = Object.assign(new EventTarget(), { AudioContext: Contexto, event: undefined as Event | undefined, matchMedia: () => ({ matches: desdeElIcono }) });
  const documento = Object.assign(new EventTarget(), { visibilityState: "visible" });
  let desdeElIcono = false;
  Object.assign(globalThis, {
    window: ventana, document: documento, Element: Elemento,
    localStorage: { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => guardado.set(k, v) },
  });
  performance.now = () => ahora;

  const manda = (nombre: string, que: readonly string[], ademas: object = {}, alTocar?: () => void) => {
    const e = new Event(nombre);
    for (const [k, value] of Object.entries({ target: new Elemento(que), isTrusted: true, clientX: 0, clientY: 0, detail: 1, ...ademas })) {
      Object.defineProperty(e, k, { value });
    }
    ventana.event = e;
    ventana.dispatchEvent(e);
    alTocar?.(); // lo que hace el componente, dentro del mismo toque
    ventana.event = undefined;
  };
  return {
    contextos, notas, guardado, ventana, manda,
    /** Un toque entero: baja el dedo, lo levanta y el navegador avisa del clic. */
    toca(que: readonly string[], alTocar?: () => void, hasta = { clientX: 0, clientY: 0 }) {
      manda("pointerdown", que);
      manda("pointerup", que, hasta);
      manda("click", que, hasta, alTocar);
    },
    pasan(ms: number) { ahora += ms; },
    esconde() { documento.visibilityState = "hidden"; documento.dispatchEvent(new Event("visibilitychange")); },
    regresa() { documento.visibilityState = "visible"; documento.dispatchEvent(new Event("visibilitychange")); },
    desdeSuIcono(si: boolean) { desdeElIcono = si; },
  };
}
/** Deja correr las promesas que ya se cumplieron. */
export const respira = () => new Promise<void>((listo) => setImmediate(listo));
