import type { Request, Response } from "express";
import { identifier } from "@llmon/shared";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./admin.service.js";

/** Turns admin requests into service calls; the acting administrator comes from the session. */

const userId = (request: Request) => identifier.parse(request.params.id);

export const overview = async (_request: Request, response: Response) =>
  reply(response, service.overview());
export const listUsers = async (_request: Request, response: Response) =>
  reply(response, service.listUsers(accountOf(response)));
export const setRole = async (request: Request, response: Response) =>
  reply(response, service.setRole(accountOf(response), userId(request), request.body));
export const resetTwoFactor = async (request: Request, response: Response) =>
  reply(response, service.resetTwoFactor(accountOf(response), userId(request)));
export const sendRecovery = async (request: Request, response: Response) =>
  reply(response, service.sendRecovery(accountOf(response), userId(request), request.body));
export const deleteUser = async (request: Request, response: Response) =>
  reply(response, service.deleteUser(accountOf(response), userId(request)));
