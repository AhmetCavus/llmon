import { Router } from "express";
import * as controller from "./questions.controller.js";

/** The signed-in learner's questions and their quiz answers. */
export const questionRoutes = Router();

questionRoutes.get("/", controller.list);
questionRoutes.post("/", controller.create);
questionRoutes.post("/suggestions", controller.suggestQuestions);
questionRoutes.get("/suggestions/:jobId", controller.questionsJob);
questionRoutes.delete("/suggestions/:jobId", controller.cancelQuestions);
questionRoutes.post("/false-answers", controller.suggestFalseAnswers);
questionRoutes.get("/false-answers/:jobId", controller.falseAnswersJob);
questionRoutes.delete("/false-answers/:jobId", controller.cancelFalseAnswers);
questionRoutes.put("/:id", controller.update);
questionRoutes.delete("/:id", controller.remove);
questionRoutes.post("/:id/review", controller.review);
