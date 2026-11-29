import { Router } from "express";
import * as controller from "./sessions.controller.js";

/** The learning sessions of the signed-in learner's current week. */
export const sessionRoutes = Router();

sessionRoutes.get("/", controller.list);
sessionRoutes.post("/", controller.create);
sessionRoutes.put("/:id", controller.update);
sessionRoutes.put("/:id/evidence", controller.saveEvidence);
sessionRoutes.delete("/:id", controller.remove);
