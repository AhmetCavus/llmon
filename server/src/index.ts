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
// yappio-auth issues the access tokens; this API accepts those for its own resource, its
// public address as registered in yappio-auth's client registry. The issuer is compared as
// an exact string, so it is used as given.
if (!process.env.AUTH_ISSUER || !process.env.LLMON_API_URL) {
  throw new Error("Configure AUTH_ISSUER and LLMON_API_URL.");
}
if (process.env.NODE_ENV === "production" && new URL(process.env.DB_URI).pathname !== "/llmon") {
  throw new Error("Production must use the llmon logical database on shared-mongo.");
}

// The model provider is chosen once; every model task goes through it. Incomplete settings
// leave the model unavailable instead of stopping the API, so manual work keeps going.
{
  const { inferenceSettings, createInferenceProvider, describeSettings, unconfiguredProvider } =
    await import("./platform/inference/config.js");
  const { useInferenceProvider } = await import("./platform/inference/provider.js");
  const { settings, problems } = inferenceSettings(process.env);
  if (settings) {
    useInferenceProvider(createInferenceProvider(settings));
    console.log(`llmon model: ${describeSettings(settings)}`);
  } else {
    useInferenceProvider(unconfiguredProvider(problems));
    console.warn(`llmon model is not configured: ${problems.join("; ")}`);
  }
}

const express = (await import("express")).default;
const { Yappio } = await import("yappio");
const { installBoundaryFirst } = await import("./platform/boundary.js");
const { requireAccount } = await import("./platform/access.js");
const { apiErrors, apiNotFound } = await import("./platform/endpoint.js");
const { accountRoutes } = await import("./account/account.routes.js");
const { deleteOwnedRecords } = await import("./models/owned.js");
const { adminRoutes } = await import("./admin/admin.routes.js");
const { modelRoutes } = await import("./model/model.routes.js");
const { experienceRoutes } = await import("./experience/experience.routes.js");
const { skillRoutes } = await import("./skills/skills.routes.js");
const { briefRoutes } = await import("./briefs/briefs.routes.js");
const { sessionRoutes } = await import("./sessions/sessions.routes.js");
const { resourceRoutes } = await import("./resources/resources.routes.js");
const { planRoutes } = await import("./plans/plans.routes.js");
const { assistantRoutes } = await import("./assistant/assistant.routes.js");
const { progressRoutes } = await import("./progress/progress.routes.js");
const { roleRoutes } = await import("./roles/roles.routes.js");
const { knowledgeRoutes } = await import("./knowledge/knowledge.routes.js");
const { cardRoutes } = await import("./cards/cards.routes.js");
const { questionRoutes } = await import("./questions/questions.routes.js");
const { materialRoutes } = await import("./materials/materials.routes.js");
const skillIndexes = (await import("./skills/skills.repository.js")).ensureIndexes;
const skillDocIndexes = (await import("./skills/docs.repository.js")).ensureIndexes;
const sessionIndexes = (await import("./sessions/sessions.repository.js")).ensureIndexes;
const roleIndexes = (await import("./roles/roles.repository.js")).ensureIndexes;
const knowledgeIndexes = (await import("./knowledge/knowledge.repository.js")).ensureIndexes;
const cardIndexes = (await import("./cards/cards.repository.js")).ensureIndexes;
const questionIndexes = (await import("./questions/questions.repository.js")).ensureIndexes;
const { moveCardQuestions } = await import("./questions/cardQuestions.service.js");
const materialPageIndexes = (await import("./materials/pages.repository.js")).ensureIndexes;
const materialIndexes = (await import("./materials/materials.repository.js")).ensureIndexes;

const app = new Yappio({
  // Sign-in, accounts and second factors live in yappio-auth; the API checks its tokens.
  oauth: {
    issuer: process.env.AUTH_ISSUER,
    audience: process.env.LLMON_API_URL.replace(/\/$/, ""),
    onAccountDeleted: ({ sub }) => deleteOwnedRecords(sub),
  },
  platform: {
    enabled: true,
    appId: "llmon",
    appName: "llmon",
    version: "0.1.0",
    environment: process.env.NODE_ENV ?? "development",
    // Yappio's own profiles no longer sign anyone in; yappio-auth administers the accounts.
    authAdmin: { enabled: false },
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
  const api = express.Router();
  // The session is checked before any body is read. A CV import, a brief, a skill's
  // documentation, a pasted list of cards and the texts of a role draft carry long text, so their bodies may be larger than the default.
  api.use(requireAccount());
  api.use("/experience/import", express.json({ limit: "512kb" }));
  api.use("/briefs", express.json({ limit: "128kb" }));
  api.use("/skills/:id/docs", express.json({ limit: "128kb" }));
  // One page of a note: a JPEG of up to 2 MB as base64.
  api.use("/materials/:id/pages", express.json({ limit: "3mb" }));
  api.use("/cards", express.json({ limit: "512kb" }));
  api.use("/roles/drafts", express.json({ limit: "512kb" }));
  api.use(express.json({ limit: "64kb" }));
  api.use("/account", accountRoutes);
  api.use("/model", modelRoutes);
  api.use("/experience", experienceRoutes);
  api.use("/skills", skillRoutes);
  api.use("/briefs", briefRoutes);
  api.use("/roles", roleRoutes);
  api.use("/knowledge", knowledgeRoutes);
  api.use("/materials", materialRoutes);
  api.use("/cards", cardRoutes);
  api.use("/questions", questionRoutes);
  api.use("/sessions", sessionRoutes);
  api.use("/resources", resourceRoutes);
  api.use("/plans", planRoutes);
  api.use("/progress", progressRoutes);
  api.use("/assistant", assistantRoutes);
  api.use("/admin", requireAccount(true), adminRoutes);
  server.use("/api/llmon", api);
  server.use("/api/llmon", apiNotFound);
  // Express 5 forwards rejected handlers here; one place turns errors into llmon's JSON answers.
  server.use("/api/llmon", apiErrors);
});

await app.start();
await skillIndexes();
await skillDocIndexes();
await sessionIndexes();
await roleIndexes();
await knowledgeIndexes();
await materialIndexes();
await materialPageIndexes();
await cardIndexes();
await questionIndexes();
await moveCardQuestions();
console.log("llmon is running with Yappio.");
