import type { Request, Response } from "express";
import { z } from "zod";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as analysis from "./analysis.service.js";
import * as service from "./briefs.service.js";

/** Turns brief, analysis and decision requests into service calls for the signed-in learner. */

const briefId = (request: Request) => String(request.params.id);
const jobId = (request: Request) => z.string().uuid().parse(request.params.jobId);
const requirementId = (request: Request) =>
  z
    .string()
    .regex(/^[a-f0-9]{16}$/)
    .parse(request.params.requirementId);

export const list = async (_request: Request, response: Response) =>
  reply(response, service.summaries(accountOf(response)));
export const create = async (request: Request, response: Response) =>
  reply(response, service.create(accountOf(response), request.body));
export const view = async (request: Request, response: Response) =>
  reply(response, service.view(accountOf(response), briefId(request)));
export const update = async (request: Request, response: Response) =>
  reply(response, service.update(accountOf(response), briefId(request), request.body));
export const remove = async (request: Request, response: Response) =>
  reply(response, service.remove(accountOf(response), briefId(request)));
export const saveRequirements = async (request: Request, response: Response) =>
  reply(response, service.saveRequirements(accountOf(response), briefId(request), request.body));
export const decide = async (request: Request, response: Response) =>
  reply(
    response,
    service.decide(accountOf(response), briefId(request), requirementId(request), request.body),
  );

// Analysis: extraction and matching run as a background job on the model queue.
export const analyse = async (request: Request, response: Response) =>
  reply(response, analysis.start(accountOf(response), briefId(request)));
export const job = async (request: Request, response: Response) =>
  reply(response, analysis.job(accountOf(response), jobId(request)));
export const cancelJob = async (request: Request, response: Response) =>
  reply(response, analysis.cancel(accountOf(response), jobId(request)));
