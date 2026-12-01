import { Router } from "express";
import * as controller from "./admin.controller.js";

/**
 * Mounted behind requireAccount(true): administrators and root only. People, roles, second
 * factors and recovery are administered by root on yappio-auth.
 */
export const adminRoutes = Router();

adminRoutes.get("/overview", controller.overview);
