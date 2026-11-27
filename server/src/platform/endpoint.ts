import type { ErrorRequestHandler, RequestHandler, Response } from "express";
import { ZodError } from "zod";
import { LlmonError } from "./errors.js";

/**
 * Sends a successful result as `{ success: true, data }`. Controllers return this promise, so a
 * rejected service call reaches `apiErrors` through Express 5's own async error handling.
 */
export async function reply(response: Response, data: unknown): Promise<void> {
  response.json({ success: true, data: await data });
}

/** An error from Express' body parser: malformed JSON, a body over the limit, a bad encoding. */
function httpStatus(error: unknown): number | null {
  if (!(error instanceof Error) || !("expose" in error)) {
    return null;
  }
  const status = (error as { status?: unknown }).status;
  return typeof status === "number" && status >= 400 && status < 500 ? status : null;
}

/** Answers paths under /api/llmon that no route serves, as JSON like every other error. */
export const apiNotFound: RequestHandler = (_request, response) => {
  response.status(404).json({ success: false, error: "not_found" });
};

/**
 * Turns every error from llmon's API routes into its JSON answer. Mounted once after the
 * routes under /api/llmon.
 */
export const apiErrors: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  const status = httpStatus(error);
  if (status !== null) {
    // The body never reached a controller; say what was wrong without echoing it.
    response
      .status(status)
      .json({ success: false, error: status === 413 ? "too_large" : "invalid_input" });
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
