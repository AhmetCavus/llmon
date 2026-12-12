import { Router } from "express";
import * as docs from "./docs.controller.js";
import * as controller from "./skills.controller.js";

/** The signed-in learner's skill profile. */
export const skillRoutes = Router();

skillRoutes.get("/", controller.list);
skillRoutes.post("/", controller.create);
skillRoutes.post("/bulk/delete", controller.removeMany);
skillRoutes.post("/bulk/status", controller.setStatus);
skillRoutes.post("/details", controller.suggestDetails);
skillRoutes.get("/details/:jobId", controller.detailsJob);
skillRoutes.delete("/details/:jobId", controller.cancelDetails);
skillRoutes.get("/:id/docs", docs.list);
skillRoutes.post("/:id/docs", docs.create);
skillRoutes.put("/:id/docs/:docId", docs.update);
skillRoutes.delete("/:id/docs/:docId", docs.remove);
skillRoutes.put("/:id", controller.update);
skillRoutes.delete("/:id", controller.remove);
