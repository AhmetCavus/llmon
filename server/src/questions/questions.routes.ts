import { Router } from "express";
import * as controller from "./questions.controller.js";

/** The signed-in learner's questions and their quiz answers. */
export const questionRoutes = Router();

questionRoutes.get("/", controller.list);
questionRoutes.post("/", controller.create);
questionRoutes.put("/:id", controller.update);
questionRoutes.delete("/:id", controller.remove);
questionRoutes.post("/:id/review", controller.review);
