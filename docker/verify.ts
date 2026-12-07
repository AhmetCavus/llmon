import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { access, cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";

const root = process.cwd();
const compose = parse(await readFile("docker/docker-compose.yml", "utf8"));
const manifest = parse(await readFile("yappai.host.yaml", "utf8"));
const routing = parse(await readFile("docker/traefik.yml", "utf8"));

const domains: Record<string, string> = {
  web: "llmon.yappai.de",
  admin: "llmon-admin.yappai.de",
  api: "llmon-api.yappai.de",
};
assert.deepEqual(Object.keys(compose.services).sort(), ["admin", "api", "web"]);
assert.equal(compose.networks["dev-proxy"].external, true);
for (const [name, domain] of Object.entries(domains)) {
  const service = compose.services[name];
  const registration = manifest.services.find((entry: { name: string }) => entry.name === name);
  assert.equal(registration.containerName, service.container_name);
  const router = routing.http.routers[`llmon-${name}`];
  assert.equal(router.rule, `Host(\`${domain}\`)`);
  assert.deepEqual(router.entryPoints, ["web"]);
  assert.equal(
    routing.http.services[router.service].loadBalancer.servers[0].url,
    `http://${registration.containerName}:${name === "api" ? "4200" : "80"}`,
  );
  assert.equal(service.labels["traefik.enable"], "false");
  assert.ok(service.healthcheck);
  assert.ok(service.networks.includes("dev-proxy"));
}
assert.equal(manifest.database.name, "llmon");
assert.equal(manifest.database.connectionRef, "shared-mongo");
assert.ok(compose.services.api.environment.DB_URI.includes("DB_URI_DOCKER"));
// The model reaches the API from .env; an Ollama server is reached over dev-proxy.
const apiEnvironment = compose.services.api.environment as Record<string, string>;
assert.ok(apiEnvironment.OLLAMA_URL?.includes("OLLAMA_URL_DOCKER"));
assert.ok(apiEnvironment.OLLAMA_URL?.includes("http://ollama:11434"));
for (const name of [
  "LLM_PROVIDER",
  "LLM_MODEL",
  "LLM_LOCAL_PROTOCOL",
  "LLM_BASE_URL",
  "OLLAMA_MODEL",
]) {
  assert.ok(apiEnvironment[name]?.includes(name), `api environment ${name}`);
}
assert.ok(apiEnvironment.LLM_BASE_URL!.includes("LLM_BASE_URL_DOCKER"));
// llmon chooses no model: Compose passes the operator's setting without a default.
assert.equal(apiEnvironment.OLLAMA_MODEL, "${OLLAMA_MODEL:-}");
assert.equal(apiEnvironment.LLM_MODEL, "${LLM_MODEL:-}");
for (const name of ["OPENAI_API_KEY", "ANTHROPIC_API_KEY", "LLM_API_KEY"]) {
  assert.ok(!(name in apiEnvironment), `${name} must come from .env, not Compose`);
}
assert.deepEqual(compose.services.api.env_file, [
  "../.env",
  // The agents connected in Yappai Host.
  { path: "../../.app-agents/llmon/.env", required: false },
]);
assert.ok(
  manifest.healthChecks.some(
    (check: { url?: string }) => check.url === "http://ollama:11434/api/version",
  ),
);
{
  const example = await readFile(".env.example", "utf8");
  for (const name of [
    "LLM_PROVIDER",
    "LLM_MODEL",
    "LLM_LOCAL_PROTOCOL",
    "LLM_BASE_URL",
    "LLM_BASE_URL_DOCKER",
    "LLM_API_KEY",
    "LLM_MAX_OUTPUT_TOKENS",
    "OPENAI_API_KEY",
    "ANTHROPIC_API_KEY",
    "OLLAMA_URL",
    "OLLAMA_URL_DOCKER",
    "OLLAMA_MODEL",
  ]) {
    assert.match(example, new RegExp(`^${name}=`, "m"), `.env.example lists ${name}`);
  }
  // The example names no model, so the only problem it leaves is choosing one.
  const { parse: parseEnv } = await import("dotenv");
  const { inferenceSettings } = await import("../server/src/platform/inference/config.ts");
  assert.deepEqual(inferenceSettings(parseEnv(example)).problems, [
    "LLM_MODEL (or OLLAMA_MODEL) must name the model to use",
  ]);
  const chosen = inferenceSettings({ ...parseEnv(example), OLLAMA_MODEL: "any-model" });
  assert.partialDeepStrictEqual(chosen.settings, { model: "any-model" });
}
// The public GitHub link is a build setting of the web image.
assert.ok("VITE_PROJECT_GITHUB_URL" in compose.services.web.build.args);
// The API must accept both browser apps, and each image must build its own site.
assert.ok(compose.services.api.environment.ALLOWED_ORIGINS.includes("llmon-admin.yappai.de"));
assert.equal(compose.services.web.build.target, "runtime");
assert.equal(compose.services.admin.build.target, "admin");
console.log("Compose, routers, internal ports, shared Mongo and build settings: passed.");

let hasEnvironment = true;
try {
  await access(path.resolve(root, manifest.composeEnvFile));
} catch {
  hasEnvironment = false;
  console.log("No .env yet: run `npm run setup:environment` before starting llmon in Yoster.");
}
if (hasEnvironment) {
  execFileSync(
    "docker",
    ["compose", "--env-file", ".env", "-f", "docker/docker-compose.yml", "config", "--quiet"],
    {
      stdio: "pipe",
    },
  );
  console.log("docker compose config with the real .env: passed.");
}

const discoveryPath =
  process.env.YOSTER_DISCOVERY_MODULE ||
  path.resolve(root, "../yappai-host/server/src/services/HostingManifestDiscoveryService.ts");
const { HostingManifestDiscoveryService } = await import(pathToFileURL(discoveryPath).href);
const fixtureRoot = await mkdtemp(path.join(tmpdir(), "llmon-yoster-"));
try {
  const fixtureProject = path.join(fixtureRoot, "llmon");
  await mkdir(path.join(fixtureProject, "docker"), { recursive: true });
  await cp("yappai.host.yaml", path.join(fixtureProject, "yappai.host.yaml"));
  await cp("docker/docker-compose.yml", path.join(fixtureProject, "docker/docker-compose.yml"));
  await cp(".env.example", path.join(fixtureProject, ".env"));
  execFileSync(
    "docker",
    ["compose", "--env-file", ".env", "-f", "docker/docker-compose.yml", "config", "--quiet"],
    { cwd: fixtureProject, stdio: "pipe" },
  );
  console.log("docker compose config with .env.example (isolated fixture): passed.");
  const projects = await new HostingManifestDiscoveryService(fixtureRoot).discover();
  assert.equal(projects.length, 1, "Yoster must accept the manifest");
  assert.equal(projects[0].id, "llmon");
  assert.equal(projects[0].database.connectionRef, "shared-mongo");
  console.log("Manifest accepted by Yoster's discovery implementation (isolated fixture).");
} finally {
  await rm(fixtureRoot, { recursive: true, force: true });
}
if (!hasEnvironment) {
  console.log("Real Yoster registration: pending until `npm run setup:environment` creates .env.");
  process.exit(0);
}
const hosted = await new HostingManifestDiscoveryService(path.dirname(root)).discover();
assert.ok(
  hosted.some(
    (project: { id: string; rootPath: string }) =>
      project.id === "llmon" && project.rootPath === root,
  ),
  "llmon must be discoverable from the real hosting root.",
);
console.log("llmon is discoverable from the actual hosting root.");
