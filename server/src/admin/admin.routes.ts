import { Router } from "express";
import * as controller from "./admin.controller.js";

/** Mounted behind requireAccount(true): administrators and root only. */
export const adminRoutes = Router();

adminRoutes.get("/overview", controller.overview);
adminRoutes.get("/users", controller.listUsers);
adminRoutes.patch("/users/:id", controller.setRole);
adminRoutes.post("/users/:id/reset-two-factor", controller.resetTwoFactor);
adminRoutes.post("/users/:id/recovery", controller.sendRecovery);
adminRoutes.delete("/users/:id", controller.deleteUser);
