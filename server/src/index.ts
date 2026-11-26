import "dotenv/config";

process.env.DB_ENGINE ??= "mongodb";
process.env.MODELDIR ??= "models";
process.env.PORT ??= "4200";
process.env.ENABLE_WEBSOCKET = "false";
process.env.ENABLE_OTP ??= "false";
if (!process.env.DB_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("Configure DB_URI and a JWT_SECRET of at least 32 characters.");
}
if (!process.env.INITIAL_ADMIN_USER || !process.env.INITIAL_ADMIN_PASS) {
  throw new Error("Configure INITIAL_ADMIN_USER and INITIAL_ADMIN_PASS.");
}
if (process.env.NODE_ENV === "production" && new URL(process.env.DB_URI).pathname !== "/llmon") {
  throw new Error("Production must use the llmon logical database on shared-mongo.");
}

const express = (await import("express")).default;
const { Yappio } = await import("yappio");
const { installBoundaryFirst } = await import("./platform/boundary.js");
const { requireAccount } = await import("./platform/access.js");
const { accountPublicRoutes, accountRoutes } = await import("./account/account.routes.js");
const { adminRoutes } = await import("./admin/admin.routes.js");

const app = new Yappio({
  platform: {
    enabled: true,
    appId: "llmon",
    appName: "llmon",
    version: "0.1.0",
    environment: process.env.NODE_ENV ?? "development",
    authAdmin: {
      enabled: true,
      rootAccessSupported: true,
      rootAccessEnabled: true,
      rootResetSupported: false,
      rootResetEnabled: false,
    },
  },
});

app.use((server) => {
  installBoundaryFirst(
    server,
    (process.env.ALLOWED_ORIGINS ?? "https://llmon.yappai.de")
      .split(",")
      .map((origin) => origin.trim().replace(/\/$/, ""))
      .filter(Boolean),
  );
  // Signing in and password recovery work without a session, so they mount first.
  server.use("/api/llmon/account", express.json({ limit: "8kb" }), accountPublicRoutes);
  const api = express.Router();
  api.use(express.json({ limit: "64kb" }), requireAccount());
  api.use("/account", accountRoutes);
  api.use("/admin", requireAccount(true), adminRoutes);
  server.use("/api/llmon", api);
});

await app.start();
console.log("llmon is running with Yappio.");
