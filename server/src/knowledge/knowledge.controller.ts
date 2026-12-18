import type { Request, Response } from "express";
import { z } from "zod";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./knowledge.service.js";
import * as suggestions from "./suggestions.service.js";

/** Turns knowledge requests into service calls for the signed-in learner. */

const itemId = (request: Request) => String(request.params.id);
const jobId = (request: Request) => z.string().uuid().parse(request.params.jobId);

export const list = async (_request: Request, response: Response) =>
  reply(response, service.list(accountOf(response)));
export const create = async (request: Request, response: Response) =>
  reply(response, service.create(accountOf(response), request.body));
export const update = async (request: Request, response: Response) =>
  reply(response, service.update(accountOf(response), itemId(request), request.body));
export const remove = async (request: Request, response: Response) =>
  reply(response, service.remove(accountOf(response), itemId(request)));
export const setLinks = async (request: Request, response: Response) =>
  reply(response, service.setLinks(accountOf(response), request.body));
export const fromSkill = async (request: Request, response: Response) =>
  reply(response, service.fromSkill(accountOf(response), request.body));
export const toSkill = async (request: Request, response: Response) =>
  reply(response, service.toSkill(accountOf(response), itemId(request)));

// Suggested knowledge for a skill, on the model queue.
export const suggest = async (request: Request, response: Response) =>
  reply(response, suggestions.start(accountOf(response), request.body));
export const suggestionJob = async (request: Request, response: Response) =>
  reply(response, suggestions.job(accountOf(response), jobId(request)));
export const cancelSuggestions = async (request: Request, response: Response) =>
  reply(response, suggestions.cancel(accountOf(response), jobId(request)));
