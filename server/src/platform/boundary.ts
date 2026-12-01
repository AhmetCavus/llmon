import type { Express, RequestHandler } from "express";
import type { YappioServer } from "yappio";

const LLMON_API = "/api/llmon/";

/**
 * llmon's exact-origin CORS policy and `Cache-Control`, in front of Yappio. With `oauth`,
 * Yappio closes its own login routes and admits only admin and root tokens to its generic
 * management API, so nothing else is needed here.
 */
export function installBoundaryFirst(server: YappioServer, allowedOrigins: string[]): void {
  const boundary: RequestHandler = (request, response, next) => {
    response.removeHeader("Access-Control-Allow-Origin");
    response.setHeader("Cache-Control", "no-store");
    response.vary("Origin");
    const origin = request.headers.origin;
    if (origin && !allowedOrigins.includes(origin)) {
      response.status(403).json({ success: false, error: "origin_denied" });
      return;
    }
    if (origin) {
      response.setHeader("Access-Control-Allow-Origin", origin);
    }
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (request.method === "OPTIONS") {
      response.sendStatus(204);
      return;
    }
    // Yappio's middleware runs later. Restore our exact-origin policy before headers are sent.
    const originalWriteHead = response.writeHead;
    response.writeHead = function (...args: Parameters<typeof originalWriteHead>) {
      response.removeHeader("Access-Control-Allow-Origin");
      if (origin) {
        response.setHeader("Access-Control-Allow-Origin", origin);
      }
      return originalWriteHead.apply(response, args);
    } as typeof originalWriteHead;

    next();
  };
  const app = server as Express;
  app.use(boundary);
  // Yappio installs wildcard CORS and its body parsers in its constructor, so move the boundary
  // to the front. Express 5 keeps no internal layers in the router stack (Express 4 had
  // `query` and `expressInit` at 0 and 1), so the front is index 0.
  const stack = app.router.stack as unknown[];
  stack.unshift(...stack.splice(-1));
  deferBodiesUnderLlmon(stack);
}

type Layer = { name?: string; handle: RequestHandler };

/**
 * Yappio parses every JSON body first, with body-parser's default limit of 100 kB. llmon's
 * routes parse their own bodies after the session check, with limits per route (a CV import,
 * a brief), so Yappio's parser steps aside for them.
 */
export function deferBodiesUnderLlmon(stack: unknown[]): void {
  for (const layer of stack as Layer[]) {
    if (layer.name === "jsonParser" || layer.name === "urlencodedParser") {
      const parse = layer.handle;
      layer.handle = (request, response, next) =>
        request.path.startsWith(LLMON_API) ? next() : parse(request, response, next);
    }
  }
}
