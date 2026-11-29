import { Router } from "express";
import * as controller from "./model.controller.js";

export const modelRoutes = Router();

modelRoutes.get("/status", controller.status);
