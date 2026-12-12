import type { Request, Response } from "express";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./docs.service.js";

/** Turns requests for a skill's documentation into service calls for the signed-in learner. */

const skillId = (request: Request) => String(request.params.id);
const docId = (request: Request) => String(request.params.docId);

export const list = async (request: Request, response: Response) =>
  reply(response, service.list(accountOf(response), skillId(request)));
export const create = async (request: Request, response: Response) =>
  reply(response, service.create(accountOf(response), skillId(request), request.body));
export const update = async (request: Request, response: Response) =>
  reply(
    response,
    service.update(accountOf(response), skillId(request), docId(request), request.body),
  );
export const remove = async (request: Request, response: Response) =>
  reply(response, service.remove(accountOf(response), skillId(request), docId(request)));
