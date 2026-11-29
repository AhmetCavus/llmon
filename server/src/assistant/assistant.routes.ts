import { Router } from "express";
import * as controller from "./assistant.controller.js";

/** The llmon assistant: one question at a time per learner, answered on the model queue. */
export const assistantRoutes = Router();

assistantRoutes.post("/", controller.ask);
assistantRoutes.get("/:id", controller.job);
assistantRoutes.delete("/:id", controller.cancel);
