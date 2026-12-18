import { Router } from "express";
import * as controller from "./knowledge.controller.js";

/** The signed-in learner's knowledge items and their links to skills and roles. */
export const knowledgeRoutes = Router();

knowledgeRoutes.get("/", controller.list);
knowledgeRoutes.post("/", controller.create);
knowledgeRoutes.put("/links", controller.setLinks);
knowledgeRoutes.post("/from-skill", controller.fromSkill);
knowledgeRoutes.post("/suggestions", controller.suggest);
knowledgeRoutes.get("/suggestions/:jobId", controller.suggestionJob);
knowledgeRoutes.delete("/suggestions/:jobId", controller.cancelSuggestions);
knowledgeRoutes.put("/:id", controller.update);
knowledgeRoutes.delete("/:id", controller.remove);
knowledgeRoutes.post("/:id/to-skill", controller.toSkill);
