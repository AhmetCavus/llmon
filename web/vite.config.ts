import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { pdfDecoders } from "./pdfDecoders";

export default defineConfig({
  plugins: [react(), pdfDecoders()],
  envDir: "..",
  server: { strictPort: true },
});
