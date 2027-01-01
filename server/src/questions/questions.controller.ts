import type { Request, Response } from "express";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./questions.service.js";

/** Turns question requests into service calls for the signed-in learner. */

const questionId = (request: Request) => String(request.params.id);

export const list = async (request: Request, response: Response) =>
  reply(response, service.list(accountOf(response), request.query.skillId));
export const create = async (request: Request, response: Response) =>
  reply(response, service.create(accountOf(response), request.body));
export const update = async (request: Request, response: Response) =>
  reply(response, service.update(accountOf(response), questionId(request), request.body));
export const remove = async (request: Request, response: Response) =>
  reply(response, service.remove(accountOf(response), questionId(request)));
export const review = async (request: Request, response: Response) =>
  reply(response, service.review(accountOf(response), questionId(request), request.body));
