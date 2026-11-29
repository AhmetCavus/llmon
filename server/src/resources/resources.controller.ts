import type { Request, Response } from "express";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./resources.service.js";

/** Turns resource requests into service calls for the signed-in learner. */

export const list = async (_request: Request, response: Response) =>
  reply(response, service.list(accountOf(response)));
export const remove = async (request: Request, response: Response) =>
  reply(response, service.remove(accountOf(response), String(request.params.id)));
