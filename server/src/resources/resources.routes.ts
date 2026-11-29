import { Router } from "express";
import * as controller from "./resources.controller.js";

/** The learner's kept learning resources and certificates. */
export const resourceRoutes = Router();

resourceRoutes.get("/", controller.list);
resourceRoutes.delete("/:id", controller.remove);
