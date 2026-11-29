import type { Request, Response } from "express";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./skills.service.js";

/** Turns skill profile requests into service calls for the signed-in learner. */

const skillId = (request: Request) => String(request.params.id);

export const list = async (_request: Request, response: Response) =>
  reply(response, service.list(accountOf(response)));
export const create = async (request: Request, response: Response) =>
  reply(response, service.create(accountOf(response), request.body));
export const update = async (request: Request, response: Response) =>
  reply(response, service.update(accountOf(response), skillId(request), request.body));
export const remove = async (request: Request, response: Response) =>
  reply(response, service.remove(accountOf(response), skillId(request)));
export const removeMany = async (request: Request, response: Response) =>
  reply(response, service.removeMany(accountOf(response), request.body));
export const setStatus = async (request: Request, response: Response) =>
  reply(response, service.setStatus(accountOf(response), request.body));
