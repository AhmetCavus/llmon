import { Router } from "express";
import * as controller from "./plans.controller.js";

/** Building a plan for a learning goal: preview (often a model job), then apply. */
export const planRoutes = Router();

planRoutes.post("/preview", controller.preview);
planRoutes.get("/jobs/:jobId", controller.job);
planRoutes.delete("/jobs/:jobId", controller.cancelJob);
planRoutes.post("/apply", controller.apply);
