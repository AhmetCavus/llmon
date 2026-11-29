import { Router } from "express";
import * as controller from "./experience.controller.js";

/** The signed-in learner's experience entries and CV import; every query is scoped to them. */
export const experienceRoutes = Router();

experienceRoutes.get("/", controller.list);
experienceRoutes.post("/", controller.create);
experienceRoutes.post("/import", controller.startImport);
experienceRoutes.post("/import/apply", controller.applyImport);
experienceRoutes.get("/import/:id", controller.importJob);
experienceRoutes.delete("/import/:id", controller.cancelImport);
experienceRoutes.put("/:id", controller.update);
experienceRoutes.delete("/:id", controller.remove);
