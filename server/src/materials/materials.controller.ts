import type { Request, Response } from "express";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./materials.service.js";

/** Turns material requests into service calls for the signed-in learner. */

const materialId = (request: Request) => String(request.params.id);

export const list = async (request: Request, response: Response) =>
  reply(response, service.list(accountOf(response), request.query.sessionId));
export const create = async (request: Request, response: Response) =>
  reply(response, service.create(accountOf(response), request.body));
export const assign = async (request: Request, response: Response) =>
  reply(response, service.assign(accountOf(response), request.body));
export const update = async (request: Request, response: Response) =>
  reply(response, service.update(accountOf(response), materialId(request), request.body));
export const remove = async (request: Request, response: Response) =>
  reply(response, service.remove(accountOf(response), materialId(request)));
