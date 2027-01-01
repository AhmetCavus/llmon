import { Router } from "express";
import * as controller from "./sessions.controller.js";

/** The learning sessions of the signed-in learner's current and next week. */
export const sessionRoutes = Router();

sessionRoutes.get("/", controller.list);
sessionRoutes.post("/", controller.create);
sessionRoutes.post("/postpone", controller.postpone);
sessionRoutes.post("/focus", controller.recordFocus);
sessionRoutes.put("/:id", controller.update);
sessionRoutes.put("/:id/evidence", controller.saveEvidence);
sessionRoutes.delete("/:id", controller.remove);
