import { Router } from "express";
import * as controller from "./account.controller.js";

/** The signed-in person's own account. */
export const accountRoutes = Router();

accountRoutes.get("/", controller.info);
