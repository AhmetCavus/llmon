import type { Request, Response } from "express";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./sessions.service.js";

/** Turns session requests into service calls for the signed-in learner. */

const sessionId = (request: Request) => String(request.params.id);

export const list = async (request: Request, response: Response) =>
  reply(response, service.list(accountOf(response), request.query));
export const create = async (request: Request, response: Response) =>
  reply(response, service.create(accountOf(response), request.body));
export const postpone = async (request: Request, response: Response) =>
  reply(response, service.postpone(accountOf(response), request.body));
export const recordFocus = async (request: Request, response: Response) =>
  reply(response, service.recordFocus(accountOf(response), request.body));
export const update = async (request: Request, response: Response) =>
  reply(response, service.update(accountOf(response), sessionId(request), request.body));
export const saveEvidence = async (request: Request, response: Response) =>
  reply(response, service.saveEvidence(accountOf(response), sessionId(request), request.body));
export const remove = async (request: Request, response: Response) =>
  reply(response, service.remove(accountOf(response), sessionId(request)));
