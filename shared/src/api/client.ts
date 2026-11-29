import { z } from "zod";
import type { YappioClient } from "yappio-client";
import { removedSchema } from "../contracts.js";
import {
  accountOptionsSchema,
  accountSchema,
  acknowledgedSchema,
  adminOverviewSchema,
  adminUserSchema,
  loginResultSchema,
  sessionTokenSchema,
  twoFactorEnabledSchema,
  twoFactorSetupSchema,
  type AccountDelete,
  type AdminRoleChange,
  type LoginRequest,
  type PasswordChange,
  type RecoveryRequest,
  type RecoveryReset,
  type TwoFactorDisable,
} from "../account.js";
import {
  briefCreatedSchema,
  briefJobSchema,
  briefSchema,
  briefSummarySchema,
  briefViewSchema,
  type BriefInput,
  type DecisionInput,
  type RequirementInput,
} from "../briefs.js";
import { assistantJobSchema, type AssistantInput } from "../assistant.js";
import { cvImportAppliedSchema, cvImportJobSchema, type CvImportApply } from "../cvImport.js";
import { experienceSchema, type ExperienceInput } from "../experience.js";
import { modelStatusSchema } from "../model.js";
import {
  planAppliedSchema,
  planJobSchema,
  planStartedSchema,
  resourceSchema,
  sessionSchema,
  type PlanApply,
  type PlanPreviewInput,
  type SessionCreate,
  type SessionEvidence,
  type SessionUpdate,
} from "../plans.js";
import { progressSchema, type ProgressUnit } from "../progress.js";
import {
  skillBulkResultSchema,
  skillSchema,
  type SkillBulkDelete,
  type SkillBulkStatus,
  type SkillInput,
} from "../skills.js";

export const API_PREFIX = "/api/llmon";

export class LlmonApiError extends Error {
  constructor(
    public readonly status: number | null,
    public readonly code: string,
    /** Extra fields of the error answer, such as `existingId` for a duplicate. */
    public readonly details: Record<string, unknown> = {},
  ) {
    super(code);
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isNetwork(): boolean {
    return this.status === null;
  }
}

type Schema<T> = z.ZodType<T, z.ZodTypeDef, unknown>;

/** Thin typed boundary over Yappio's REST engine; it keeps auth headers and base URL. */
export class LlmonApi {
  constructor(
    private readonly client: YappioClient,
    private readonly baseUrl: string,
  ) {}

  /** Signs in with password and, when the account uses it, the second factor. */
  login(input: LoginRequest) {
    return this.call("post", "/account/login", loginResultSchema, input);
  }

  accountOptions() {
    return this.call("get", "/account/options", accountOptionsSchema);
  }

  requestRecovery(input: RecoveryRequest) {
    return this.call("post", "/account/recovery", acknowledgedSchema, input);
  }

  resetPassword(input: RecoveryReset) {
    return this.call("post", "/account/recovery/reset", acknowledgedSchema, input);
  }

  account() {
    return this.call("get", "/account", accountSchema);
  }

  changePassword(input: PasswordChange) {
    return this.call("post", "/account/password", sessionTokenSchema, input);
  }

  setupTwoFactor(password: string) {
    return this.call("post", "/account/two-factor/setup", twoFactorSetupSchema, { password });
  }

  enableTwoFactor(code: string) {
    return this.call("post", "/account/two-factor/enable", twoFactorEnabledSchema, { code });
  }

  disableTwoFactor(input: TwoFactorDisable) {
    return this.call("post", "/account/two-factor/disable", sessionTokenSchema, input);
  }

  deleteAccount(input: AccountDelete) {
    return this.call("post", "/account/delete", removedSchema, input);
  }

  adminOverview() {
    return this.call("get", "/admin/overview", adminOverviewSchema);
  }

  adminUsers() {
    return this.call("get", "/admin/users", z.array(adminUserSchema));
  }

  adminSetRole(id: string, input: AdminRoleChange) {
    return this.call("patch", `/admin/users/${id}`, adminUserSchema, input);
  }

  adminResetTwoFactor(id: string) {
    return this.call("post", `/admin/users/${id}/reset-two-factor`, adminUserSchema);
  }

  adminSendRecovery(id: string, locale: "en" | "de") {
    return this.call("post", `/admin/users/${id}/recovery`, acknowledgedSchema, { locale });
  }

  adminDeleteUser(id: string) {
    return this.call("delete", `/admin/users/${id}`, removedSchema);
  }

  modelStatus() {
    return this.call("get", "/model/status", modelStatusSchema);
  }

  experience() {
    return this.call("get", "/experience", z.array(experienceSchema));
  }

  createExperience(input: ExperienceInput) {
    return this.call("post", "/experience", experienceSchema, input);
  }

  updateExperience(id: string, input: ExperienceInput) {
    return this.call("put", `/experience/${id}`, experienceSchema, input);
  }

  deleteExperience(id: string) {
    return this.call("delete", `/experience/${id}`, removedSchema);
  }

  startCvImport(text: string) {
    return this.call("post", "/experience/import", cvImportJobSchema, { text });
  }

  cvImportJob(id: string) {
    return this.call("get", `/experience/import/${id}`, cvImportJobSchema);
  }

  cancelCvImport(id: string) {
    return this.call("delete", `/experience/import/${id}`, z.object({ id: z.string() }));
  }

  applyCvImport(input: CvImportApply) {
    return this.call("post", "/experience/import/apply", cvImportAppliedSchema, input);
  }

  skills() {
    return this.call("get", "/skills", z.array(skillSchema));
  }

  createSkill(input: SkillInput) {
    return this.call("post", "/skills", skillSchema, input);
  }

  updateSkill(id: string, input: SkillInput) {
    return this.call("put", `/skills/${id}`, skillSchema, input);
  }

  deleteSkill(id: string) {
    return this.call("delete", `/skills/${id}`, removedSchema);
  }

  deleteSkills(input: SkillBulkDelete) {
    return this.call("post", "/skills/bulk/delete", skillBulkResultSchema, input);
  }

  setSkillStatus(input: SkillBulkStatus) {
    return this.call("post", "/skills/bulk/status", skillBulkResultSchema, input);
  }

  briefs() {
    return this.call("get", "/briefs", z.array(briefSummarySchema));
  }

  createBrief(input: BriefInput) {
    return this.call("post", "/briefs", briefCreatedSchema, input);
  }

  brief(id: string) {
    return this.call("get", `/briefs/${id}`, briefViewSchema);
  }

  updateBrief(id: string, input: BriefInput) {
    return this.call("put", `/briefs/${id}`, briefSchema, input);
  }

  deleteBrief(id: string) {
    return this.call("delete", `/briefs/${id}`, removedSchema);
  }

  analyseBrief(id: string) {
    return this.call("post", `/briefs/${id}/analyse`, briefJobSchema);
  }

  briefJob(jobId: string) {
    return this.call("get", `/briefs/jobs/${jobId}`, briefJobSchema);
  }

  cancelBriefJob(jobId: string) {
    return this.call("delete", `/briefs/jobs/${jobId}`, z.object({ id: z.string() }));
  }

  saveRequirements(id: string, requirements: RequirementInput[]) {
    return this.call("put", `/briefs/${id}/requirements`, briefSchema, { requirements });
  }

  decide(id: string, requirementId: string, input: DecisionInput) {
    return this.call(
      "put",
      `/briefs/${id}/decisions/${requirementId}`,
      z.object({ brief: briefSchema, skill: skillSchema.nullable() }),
      input,
    );
  }

  /** Starts a plan preview: a model job to follow, or the template preview at once. */
  askAssistant(input: AssistantInput) {
    return this.call("post", "/assistant", assistantJobSchema, input);
  }

  assistantJob(jobId: string) {
    return this.call("get", `/assistant/${jobId}`, assistantJobSchema);
  }

  cancelAssistant(jobId: string) {
    return this.call("delete", `/assistant/${jobId}`, z.object({ id: z.string() }));
  }

  previewPlan(input: PlanPreviewInput) {
    return this.call("post", "/plans/preview", planStartedSchema, input);
  }

  planJob(jobId: string) {
    return this.call("get", `/plans/jobs/${jobId}`, planJobSchema);
  }

  cancelPlanJob(jobId: string) {
    return this.call("delete", `/plans/jobs/${jobId}`, z.object({ id: z.string() }));
  }

  applyPlan(input: PlanApply) {
    return this.call("post", "/plans/apply", planAppliedSchema, input);
  }

  /** The sessions of the week that starts on `monday`, for a learner whose date is `today`. */
  sessions(monday: string, today: string) {
    const query = new URLSearchParams({ week: monday, today });
    return this.call("get", `/sessions?${query}`, z.array(sessionSchema));
  }

  createSession(input: SessionCreate) {
    return this.call("post", "/sessions", sessionSchema, input);
  }

  updateSession(id: string, input: SessionUpdate) {
    return this.call("put", `/sessions/${id}`, sessionSchema, input);
  }

  deleteSession(id: string) {
    return this.call("delete", `/sessions/${id}`, removedSchema);
  }

  /** The evidence of a completed session, in any week; both fields empty clears it. */
  sessionEvidence(id: string, input: SessionEvidence) {
    return this.call("put", `/sessions/${id}/evidence`, sessionSchema, input);
  }

  /** The sessions of a past or current week or month starting on `from`. */
  progress(unit: ProgressUnit, from: string, today: string) {
    const query = new URLSearchParams({ unit, from, today });
    return this.call("get", `/progress?${query}`, progressSchema);
  }

  resources() {
    return this.call("get", "/resources", z.array(resourceSchema));
  }

  deleteResource(id: string) {
    return this.call("delete", `/resources/${id}`, removedSchema);
  }

  private async call<T>(
    method: "get" | "post" | "put" | "patch" | "delete",
    path: string,
    schema: Schema<T>,
    body?: object,
  ): Promise<T> {
    const rest = this.client.rest();
    const url = `${API_PREFIX}${path}`;
    let response: unknown;
    try {
      response =
        method === "get" || method === "delete"
          ? await rest[method](url)
          : await rest[method](url, (body ?? {}) as Record<string, unknown>);
    } catch (error) {
      throw toApiError(error);
    }
    const envelope = z.object({ success: z.literal(true), data: z.unknown() }).safeParse(response);
    if (!envelope.success) {
      throw new LlmonApiError(500, "invalid_response");
    }
    return schema.parse(envelope.data.data);
  }
}

export function toApiError(error: unknown): LlmonApiError {
  if (error instanceof LlmonApiError) {
    return error;
  }
  const parsed = z
    .object({
      response: z.object({
        status: z.number(),
        data: z.object({ error: z.string().optional() }).passthrough().optional(),
      }),
    })
    .safeParse(error);
  if (parsed.success) {
    return new LlmonApiError(
      parsed.data.response.status,
      parsed.data.response.data?.error ?? "request_failed",
      parsed.data.response.data ?? {},
    );
  }
  return new LlmonApiError(null, "network");
}
