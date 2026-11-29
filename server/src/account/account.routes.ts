import { Router } from "express";
import * as controller from "./account.controller.js";

/** Reachable without a session: signing in and recovering a forgotten password. */
export const accountPublicRoutes = Router();

accountPublicRoutes.post("/login", controller.login);
accountPublicRoutes.get("/options", controller.options);
accountPublicRoutes.post("/recovery", controller.requestRecovery);
accountPublicRoutes.post("/recovery/reset", controller.resetPassword);

/** The signed-in person's own account. */
export const accountRoutes = Router();

accountRoutes.get("/", controller.info);
accountRoutes.post("/password", controller.changePassword);
accountRoutes.post("/two-factor/setup", controller.setupTwoFactor);
accountRoutes.post("/two-factor/enable", controller.enableTwoFactor);
accountRoutes.post("/two-factor/disable", controller.disableTwoFactor);
accountRoutes.post("/delete", controller.deleteOwnAccount);
