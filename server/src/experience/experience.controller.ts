import type { Request, Response } from "express";
import { z } from "zod";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as cvImport from "./cvImport.service.js";
import * as service from "./experience.service.js";

/** Turns experience and CV import requests into service calls for the signed-in learner. */

const entryId = (request: Request) => String(request.params.id);
const jobId = (request: Request) => z.string().uuid().parse(request.params.id);

export const list = async (_request: Request, response: Response) =>
  reply(response, service.list(accountOf(response)));
export const create = async (request: Request, response: Response) =>
  reply(response, service.create(accountOf(response), request.body));
export const update = async (request: Request, response: Response) =>
  reply(response, service.update(accountOf(response), entryId(request), request.body));
export const remove = async (request: Request, response: Response) =>
  reply(response, service.remove(accountOf(response), entryId(request)));

// CV import: the browser sends extracted text; the model reads it in a background job.
export const startImport = async (request: Request, response: Response) =>
  reply(response, cvImport.start(accountOf(response), request.body));
export const applyImport = async (request: Request, response: Response) =>
  reply(response, cvImport.apply(accountOf(response), request.body));
export const importJob = async (request: Request, response: Response) =>
  reply(response, cvImport.job(accountOf(response), jobId(request)));
export const cancelImport = async (request: Request, response: Response) =>
  reply(response, cvImport.cancel(accountOf(response), jobId(request)));
