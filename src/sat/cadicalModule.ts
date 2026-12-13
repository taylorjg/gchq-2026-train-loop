import cadicalWasmUrl from "cadical-wasm/cadical.wasm?url";
import { Cadical, createModule, type CadicalModule } from "cadical-wasm";

let modulePromise: Promise<CadicalModule> | null = null;

/** Browser-safe CaDiCaL loader (Vite dev prebundle breaks default wasm URL). */
export async function createCadicalSolver(): Promise<Cadical> {
  if (!modulePromise) {
    const browserOptions =
      typeof window !== "undefined"
        ? {
            locateFile: (file: string) =>
              file === "cadical.wasm" ? cadicalWasmUrl : file,
          }
        : undefined;
    modulePromise = createModule(browserOptions);
  }
  const mod = await modulePromise;
  return new Cadical(mod);
}
