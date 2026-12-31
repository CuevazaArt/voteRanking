// Solo para las pruebas: deja que `node --test` cargue componentes de React.
// Entiende el atajo "@/", las importaciones sin extensión y el JSX, que Node
// no conoce por su cuenta. No viaja con el sitio.
import { existsSync, readFileSync } from "node:fs";
import * as modulo from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

type Ganchos = {
  resolve(que: string, contexto: { parentURL?: string }, sigue: (que: string, contexto?: object) => { url: string }): object;
  load(url: string, contexto: object, sigue: (url: string, contexto?: object) => object): object;
};
const { registerHooks } = modulo as unknown as { registerHooks(g: Ganchos): void };
const RAIZ = new URL("../../", import.meta.url);

registerHooks({
  resolve(que, contexto, sigue) {
    const propio = que.startsWith("@/") ? new URL(que.slice(2), RAIZ)
      : que.startsWith(".") && contexto.parentURL && !contexto.parentURL.includes("node_modules") ? new URL(que, contexto.parentURL)
        : null;
    if (propio) {
      const ruta = fileURLToPath(propio);
      const archivo = [ruta, `${ruta}.ts`, `${ruta}.tsx`, `${ruta}/index.ts`].find((r) => /\.\w+$/.test(r) && existsSync(r));
      if (archivo) return { url: pathToFileURL(archivo).href, shortCircuit: true };
    }
    // Next no declara sus entradas: Node pide la extensión.
    return sigue(/^next\/\w+$/.test(que) ? `${que}.js` : que, contexto);
  },
  load(url, contexto, sigue) {
    // La hoja de estilo de un componente no pinta nada en una prueba.
    if (/\.css$/.test(url)) return { format: "module", source: "", shortCircuit: true };
    if (!/\.tsx?$/.test(url) || url.includes("node_modules")) return sigue(url, contexto);
    const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      fileName: fileURLToPath(url), // un .ts no lleva JSX: `<T>(` ahí es un genérico
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, inlineSourceMap: true },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});
