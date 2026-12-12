import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { Plugin } from "vite";

/**
 * The decoders pdf.js loads by name for pictures in scanned PDFs (JBIG2, JPEG 2000, colour
 * profiles). Without them it draws such a page blank. They are served and built under a
 * folder named after the version, because built assets are cached for good.
 */
const FILES = [
  "jbig2.wasm",
  "jbig2_nowasm_fallback.js",
  "openjpeg.wasm",
  "openjpeg_nowasm_fallback.js",
  "qcms_bg.wasm",
  "LICENSE_JBIG2",
  "LICENSE_OPENJPEG",
  "LICENSE_PDFJS_JBIG2",
  "LICENSE_PDFJS_OPENJPEG",
  "LICENSE_PDFJS_QCMS",
  "LICENSE_QCMS",
];

export function pdfDecoders(): Plugin {
  const manifest = createRequire(import.meta.url).resolve("pdfjs-dist/package.json");
  const { version } = JSON.parse(readFileSync(manifest, "utf8")) as { version: string };
  const folder = `assets/pdfjs-${version}/`;
  const read = (file: string) => readFileSync(join(dirname(manifest), "wasm", file));
  return {
    name: "llmon-pdf-decoders",
    config: () => ({ define: { __PDF_DECODERS__: JSON.stringify(`/${folder}`) } }),
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const file = FILES.find((name) => request.url?.split("?")[0] === `/${folder}${name}`);
        if (!file) {
          next();
          return;
        }
        response.setHeader(
          "Content-Type",
          file.endsWith(".js") ? "text/javascript" : "application/wasm",
        );
        response.end(read(file));
      });
    },
    generateBundle() {
      for (const file of FILES) {
        this.emitFile({ type: "asset", fileName: `${folder}${file}`, source: read(file) });
      }
    },
  };
}
