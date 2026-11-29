import type { Request, Response } from "express";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./progress.service.js";

/** Turns progress requests into service calls for the signed-in learner. */

export const show = async (request: Request, response: Response) =>
  reply(response, service.show(accountOf(response), request.query));
