import { Router } from "express";
import * as controller from "./cards.controller.js";

/** The signed-in learner's learning cards and their quiz answers. */
export const cardRoutes = Router();

cardRoutes.get("/", controller.list);
cardRoutes.post("/", controller.create);
cardRoutes.post("/scenes", controller.suggestScenes);
cardRoutes.get("/scenes/:jobId", controller.sceneJob);
cardRoutes.delete("/scenes/:jobId", controller.cancelScenes);
cardRoutes.put("/:id", controller.update);
cardRoutes.delete("/:id", controller.remove);
cardRoutes.post("/:id/review", controller.review);
