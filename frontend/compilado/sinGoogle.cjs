// Para imagenes.test.ts: el sitio arranca con esto y Google Fonts no le contesta.
const traer = globalThis.fetch;
globalThis.fetch = async (que, opciones) => {
  if (/fonts\.(googleapis|gstatic)\.com/.test(String(que?.url ?? que))) throw new Error("Google Fonts no contesta");
  return traer(que, opciones);
};
