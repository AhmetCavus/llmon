import type { Request, Response } from "express";
import { accountOf } from "../platform/access.js";
import { clientAddress } from "../platform/rateLimit.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./account.service.js";

/** Turns account requests into service calls: the session's account, the body, the address. */

// Reachable without a session.
export const login = async (request: Request, response: Response) =>
  reply(response, service.login(request.body, clientAddress(request)));
export const options = async (_request: Request, response: Response) =>
  reply(response, service.accountOptions());
export const requestRecovery = async (request: Request, response: Response) =>
  reply(response, service.requestRecovery(request.body, clientAddress(request)));
export const resetPassword = async (request: Request, response: Response) =>
  reply(response, service.resetPassword(request.body, clientAddress(request)));

// The signed-in person's own account.
export const info = async (_request: Request, response: Response) =>
  reply(response, service.accountInfo(accountOf(response)));
export const changePassword = async (request: Request, response: Response) =>
  reply(response, service.changePassword(accountOf(response), request.body));
export const setupTwoFactor = async (request: Request, response: Response) =>
  reply(response, service.setupTwoFactor(accountOf(response), request.body));
export const enableTwoFactor = async (request: Request, response: Response) =>
  reply(response, service.enableTwoFactor(accountOf(response), request.body));
export const disableTwoFactor = async (request: Request, response: Response) =>
  reply(response, service.disableTwoFactor(accountOf(response), request.body));
export const deleteOwnAccount = async (request: Request, response: Response) =>
  reply(response, service.deleteOwnAccount(accountOf(response), request.body));
