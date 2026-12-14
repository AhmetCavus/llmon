import { Router } from "express";
import * as controller from "./materials.controller.js";

/** The signed-in learner's materials: notes made in Focus or in the Materials view. */
export const materialRoutes = Router();

materialRoutes.get("/", controller.list);
materialRoutes.post("/", controller.create);
materialRoutes.post("/assign", controller.assign);
materialRoutes.put("/:id", controller.update);
materialRoutes.delete("/:id", controller.remove);
materialRoutes.post("/:id/pages", controller.addPage);
materialRoutes.get("/:id/pages/:pageId", controller.pageImage);
materialRoutes.delete("/:id/pages/:pageId", controller.removePage);
