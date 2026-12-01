import type { Request, Response } from "express";
import { accountOf } from "../platform/access.js";
import { reply } from "../platform/endpoint.js";
import * as service from "./account.service.js";

/** The signed-in person's own account, from the session's token. */
export const info = async (_request: Request, response: Response) =>
  reply(response, service.accountInfo(accountOf(response)));
