import { Router } from "express";
import * as controller from "./briefs.controller.js";

/** The signed-in learner's project briefs, their analysis and review decisions. */
export const briefRoutes = Router();

briefRoutes.get("/", controller.list);
briefRoutes.post("/", controller.create);
briefRoutes.get("/jobs/:jobId", controller.job);
briefRoutes.delete("/jobs/:jobId", controller.cancelJob);
briefRoutes.get("/:id", controller.view);
briefRoutes.put("/:id", controller.update);
briefRoutes.delete("/:id", controller.remove);
briefRoutes.post("/:id/analyse", controller.analyse);
briefRoutes.put("/:id/requirements", controller.saveRequirements);
briefRoutes.put("/:id/decisions/:requirementId", controller.decide);
