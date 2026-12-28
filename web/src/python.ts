// The photo booth's own Python code, running in the browser. Pyodide is CPython
// compiled to WebAssembly; Pillow comes as its WebAssembly wheel. The build copies
// app/compose.py and app/frames.py, unchanged, into ./booth/, so a picture made
// here goes through the same composite() and save_gif() as on the server.

interface PyProxy {
  toJs(): Uint8Array;
  destroy(): void;
}
type PyFn = (...args: unknown[]) => PyProxy;
interface Pyodide {
  FS: { mkdirTree(path: string): void; writeFile(path: string, data: Uint8Array | string): void };
  loadPackage(names: string[]): Promise<unknown>;
  runPython(code: string): unknown;
  globals: { get(name: string): PyFn };
  toPy(value: unknown): unknown;
}

const GLUE = `
import sys
sys.path.insert(0, "/booth")
from app.compose import composite, save_gif
from app.frames import frame_bytes

def booth_picture(base, names):
    # The server does the same: the chosen stickers' bytes, then composite().
    return composite(bytes(base), frame_bytes(list(names)))

def booth_gif(snaps, names):
    # As the server's _store_gif: each snap gets the stickers, then one GIF.
    overlay = frame_bytes(list(names))
    return save_gif([composite(bytes(snap), overlay) for snap in snaps])
`;

export interface Booth {
  picture(base: Uint8Array, stickers: string[]): Uint8Array;
  gif(snaps: Uint8Array[], stickers: string[]): Uint8Array;
}

async function bytes(url: string): Promise<Uint8Array> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}

export async function loadBooth(files: string[], stickers: string[]): Promise<Booth> {
  const indexURL = new URL("pyodide/", location.href).href;
  // A runtime import: the browser loads Pyodide's own module from ./pyodide/.
  const mod = (await import(/* @vite-ignore */ indexURL + "pyodide.mjs")) as { loadPyodide(o: object): Promise<Pyodide> };
  const py = await mod.loadPyodide({ indexURL });
  await py.loadPackage(["pillow"]);
  py.FS.mkdirTree("/booth/app");
  py.FS.mkdirTree("/booth/public/frames");
  await Promise.all([
    ...files.map(async (f) => py.FS.writeFile(`/booth/app/${f}`, await bytes(`booth/app/${f}`))),
    ...stickers.map(async (k) => py.FS.writeFile(`/booth/public/frames/${k}.png`, await bytes(`booth/public/frames/${k}.png`))),
  ]);
  py.runPython(GLUE);
  const call = (name: string, ...args: unknown[]) => {
    const out = py.globals.get(name)(...args.map((a) => py.toPy(a)));
    try {
      return out.toJs();
    } finally {
      out.destroy();
    }
  };
  return {
    picture: (base, names) => call("booth_picture", base, names),
    gif: (snaps, names) => call("booth_gif", snaps, names),
  };
}
