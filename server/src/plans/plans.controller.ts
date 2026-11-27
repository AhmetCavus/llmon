import type { Request, Response } from "express";
import { z } from "zod";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./plans.service.js";

/** Turns plan building requests into service calls for the signed-in learner. */

const jobId = (request: Request) => z.string().uuid().parse(request.params.jobId);

export const preview = async (request: Request, response: Response) =>
  reply(response, service.preview(accountOf(response), request.body));
export const job = async (request: Request, response: Response) =>
  reply(response, service.job(accountOf(response), jobId(request)));
export const cancelJob = async (request: Request, response: Response) =>
  reply(response, service.cancel(accountOf(response), jobId(request)));
export const apply = async (request: Request, response: Response) =>
  reply(response, service.apply(accountOf(response), request.body));
