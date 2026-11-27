import { Router } from "express";
import * as controller from "./skills.controller.js";

/** The signed-in learner's skill profile. */
export const skillRoutes = Router();

skillRoutes.get("/", controller.list);
skillRoutes.post("/", controller.create);
skillRoutes.put("/:id", controller.update);
skillRoutes.delete("/:id", controller.remove);
