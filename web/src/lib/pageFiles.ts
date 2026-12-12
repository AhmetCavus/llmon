import { MATERIAL_LIMITS } from "@llmon/shared";

/** The folder of pdf.js's picture decoders, set by `web/pdfDecoders.ts`. */
declare const __PDF_DECODERS__: string;

export type PageProblem = "unsupported" | "unreadable" | "fileTooLarge" | "tooMany";

export class PageFileError extends Error {
  constructor(
    readonly problem: PageProblem,
    readonly fileName: string,
  ) {
    super(problem);
  }
}

/** A page ready to upload: a JPEG as base64. */
export type PagePicture = { data: string; width: number; height: number };

/** iPhones hand over a JPEG instead of HEIC because the picker asks for these. */
export const PAGE_FILE_TYPES = "image/jpeg,image/png,image/webp,application/pdf";
const MAX_FILE_BYTES = 100_000_000;
/** Tried in order until the page fits `pageBytes`: side length and JPEG quality. */
const ATTEMPTS = [
  [MATERIAL_LIMITS.pageEdge, 0.82],
  [MATERIAL_LIMITS.pageEdge, 0.6],
  [1_600, 0.6],
  [1_200, 0.5],
] as const;

export const isPdf = (file: File) =>
  file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

export const pictureUrl = (data: string) => `data:image/jpeg;base64,${data}`;

function blankCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("no canvas");
  }
  // JPEG has no transparency; without this, transparent parts would turn black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  return { canvas, context };
}

async function jpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("no picture"))),
      "image/jpeg",
      quality,
    ),
  );
}

async function base64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error ?? new Error("unreadable"));
    reader.readAsDataURL(blob);
  });
}

/** Redraws a picture as a JPEG that fits the limits; metadata such as the place is left out. */
async function toPicture(
  source: CanvasImageSource,
  width: number,
  height: number,
): Promise<PagePicture> {
  for (const [edge, quality] of ATTEMPTS) {
    const scale = Math.min(1, edge / Math.max(width, height));
    const size = {
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale)),
    };
    const { canvas, context } = blankCanvas(size.width, size.height);
    context.drawImage(source, 0, 0, size.width, size.height);
    const blob = await jpeg(canvas, quality);
    if (blob.size <= MATERIAL_LIMITS.pageBytes) {
      return { data: await base64(blob), ...size };
    }
  }
  throw new Error("too large");
}

async function photoPage(file: File): Promise<PagePicture> {
  // Applies the rotation the camera recorded.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    return await toPicture(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

async function pdfPages(file: File, room: number): Promise<PagePicture[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const worker = await import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    wasmUrl: new URL(__PDF_DECODERS__, window.location.origin).href,
  });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > room) {
      throw new PageFileError("tooMany", file.name);
    }
    const pictures: PagePicture[] = [];
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const page = await pdf.getPage(number);
      const original = page.getViewport({ scale: 1 });
      const scale = MATERIAL_LIMITS.pageEdge / Math.max(original.width, original.height);
      const viewport = page.getViewport({ scale });
      const { canvas } = blankCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      await page.render({ canvas, viewport }).promise;
      pictures.push(await toPicture(canvas, canvas.width, canvas.height));
      page.cleanup();
    }
    return pictures;
  } finally {
    await task.destroy();
  }
}

/** The pages of one file; a file that cannot be added whole is refused whole. */
export async function pagesOfFile(file: File, room: number): Promise<PagePicture[]> {
  const isPicture = file.type.startsWith("image/");
  if (!isPdf(file) && !isPicture) {
    throw new PageFileError("unsupported", file.name);
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new PageFileError("fileTooLarge", file.name);
  }
  if (room < 1) {
    throw new PageFileError("tooMany", file.name);
  }
  try {
    return isPdf(file) ? await pdfPages(file, room) : [await photoPage(file)];
  } catch (failed) {
    if (failed instanceof PageFileError) {
      throw failed;
    }
    // A photo format this browser cannot read, such as HEIC outside Safari.
    throw new PageFileError(isPdf(file) ? "unreadable" : "unsupported", file.name);
  }
}
