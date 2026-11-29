import type { Request, Response } from "express";
import { z } from "zod";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./assistant.service.js";

/** Turns assistant requests into service calls for the signed-in learner. */

const jobId = (request: Request) => z.string().uuid().parse(request.params.id);

export const ask = async (request: Request, response: Response) =>
  reply(response, service.ask(accountOf(response), request.body));
export const job = async (request: Request, response: Response) =>
  reply(response, service.job(accountOf(response), jobId(request)));
export const cancel = async (request: Request, response: Response) =>
  reply(response, service.cancel(accountOf(response), jobId(request)));
