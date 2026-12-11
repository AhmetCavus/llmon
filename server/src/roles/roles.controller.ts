import type { Request, Response } from "express";
import { z } from "zod";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as drafts from "./draft.service.js";
import * as service from "./roles.service.js";

/** Turns role and draft requests into service calls for the signed-in learner. */

const roleId = (request: Request) => String(request.params.id);
const jobId = (request: Request) => z.string().uuid().parse(request.params.jobId);

export const list = async (_request: Request, response: Response) =>
  reply(response, service.list(accountOf(response)));
export const create = async (request: Request, response: Response) =>
  reply(response, service.create(accountOf(response), request.body));
export const view = async (request: Request, response: Response) =>
  reply(response, service.view(accountOf(response), roleId(request)));
export const update = async (request: Request, response: Response) =>
  reply(response, service.update(accountOf(response), roleId(request), request.body));
export const remove = async (request: Request, response: Response) =>
  reply(response, service.remove(accountOf(response), roleId(request)));

// Drafts: suggested requirements, made on the model queue and held only in the job's result.
export const draft = async (request: Request, response: Response) =>
  reply(response, drafts.start(accountOf(response), request.body));
export const draftJob = async (request: Request, response: Response) =>
  reply(response, drafts.job(accountOf(response), jobId(request)));
export const cancelDraft = async (request: Request, response: Response) =>
  reply(response, drafts.cancel(accountOf(response), jobId(request)));
