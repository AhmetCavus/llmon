import type { Request, Response } from "express";
import { z } from "zod";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./cards.service.js";
import * as scenes from "./scenes.service.js";

/** Turns card requests into service calls for the signed-in learner. */

const cardId = (request: Request) => String(request.params.id);
const jobId = (request: Request) => z.string().uuid().parse(request.params.jobId);

export const list = async (_request: Request, response: Response) =>
  reply(response, service.list(accountOf(response)));
export const create = async (request: Request, response: Response) =>
  reply(response, service.create(accountOf(response), request.body));
export const update = async (request: Request, response: Response) =>
  reply(response, service.update(accountOf(response), cardId(request), request.body));
export const remove = async (request: Request, response: Response) =>
  reply(response, service.remove(accountOf(response), cardId(request)));
export const review = async (request: Request, response: Response) =>
  reply(response, service.review(accountOf(response), cardId(request), request.body));
export const suggestScenes = async (request: Request, response: Response) =>
  reply(response, scenes.start(accountOf(response), request.body));
export const sceneJob = async (request: Request, response: Response) =>
  reply(response, scenes.job(accountOf(response), jobId(request)));
export const cancelScenes = async (request: Request, response: Response) =>
  reply(response, scenes.cancel(accountOf(response), jobId(request)));
