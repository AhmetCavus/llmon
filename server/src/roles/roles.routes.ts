import { Router } from "express";
import * as controller from "./roles.controller.js";

/** The signed-in learner's roles and the drafts of their requirements. */
export const roleRoutes = Router();

roleRoutes.get("/", controller.list);
roleRoutes.post("/", controller.create);
roleRoutes.post("/drafts", controller.draft);
roleRoutes.get("/drafts/:jobId", controller.draftJob);
roleRoutes.delete("/drafts/:jobId", controller.cancelDraft);
roleRoutes.get("/:id", controller.view);
roleRoutes.put("/:id", controller.update);
roleRoutes.delete("/:id", controller.remove);
