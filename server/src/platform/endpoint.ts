import type { ErrorRequestHandler, Response } from "express";
import { ZodError } from "zod";
import { LlmonError } from "./errors.js";

/**
 * Sends a successful result as `{ success: true, data }`. Controllers return this promise, so a
 * rejected service call reaches `apiErrors` through Express 5's own async error handling.
 */
export async function reply(response: Response, data: unknown): Promise<void> {
  response.json({ success: true, data: await data });
}

/** Express' own HTTP errors (body-parser: payload too large, malformed JSON, ...). */
function isHttpError(error: unknown): boolean {
  return (
    error instanceof Error &&
    "expose" in error &&
    typeof (error as { status?: unknown }).status === "number"
  );
}

/**
 * Turns every error from llmon's API routes into its JSON answer. Mounted once after the
 * routes under /api/llmon.
 */
export const apiErrors: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent || isHttpError(error)) {
    next(error);
    return;
  }
  if (error instanceof ZodError) {
    response.status(400).json({ success: false, error: "invalid_input", fields: error.flatten() });
    return;
  }
  if (error instanceof LlmonError) {
    response.status(error.status).json({ ...error.details, success: false, error: error.message });
    return;
  }
  if (error instanceof Error && error.name === "CastError") {
    response.status(404).json({ success: false, error: "not_found" });
    return;
  }
  console.error(
    "llmon operation failed",
    error instanceof Error ? `${error.name}: ${error.message}` : "unknown",
  );
  response.status(503).json({ success: false, error: "service_unavailable" });
};
