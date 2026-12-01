import type { Request, Response } from "express";
import { reply } from "../platform/endpoint.js";
import * as service from "./admin.service.js";

/** Turns admin requests into service calls. */
export const overview = async (_request: Request, response: Response) =>
  reply(response, service.overview());
