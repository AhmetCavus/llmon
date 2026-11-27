import type { Request, Response } from "express";
import * as service from "./model.service.js";
import { reply } from "../platform/endpoint.js";

export const status = async (_request: Request, response: Response) =>
  reply(response, service.status());
