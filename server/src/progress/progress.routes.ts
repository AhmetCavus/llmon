import { Router } from "express";
import * as controller from "./progress.controller.js";

/** The signed-in learner's sessions of a past or current week or month, read-only. */
export const progressRoutes = Router();

progressRoutes.get("/", controller.show);
