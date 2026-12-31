import { z } from "zod";
import type { YappioClient } from "yappio-client";
import { removedSchema } from "../contracts.js";
import { accountSchema, adminOverviewSchema } from "../account.js";
import { sceneJobSchema } from "../cardScenes.js";
import {
  falseAnswersJobSchema,
  questionSuggestJobSchema,
  type FalseAnswersRequest,
  type QuestionSuggestRequest,
} from "../questionSuggestions.js";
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
import { cardSchema, type CardSave, type CardsCreate } from "../cards.js";
import { questionSchema, type QuestionCreate, type QuestionSave } from "../questions.js";
import type { Review } from "../repetition.js";
import { cvImportAppliedSchema, cvImportJobSchema, type CvImportApply } from "../cvImport.js";
import { experienceSchema, type ExperienceInput } from "../experience.js";
import {
  knowledgeItemSchema,
  knowledgeJobSchema,
  type KnowledgeFromSkill,
  type KnowledgeLinks,
  type KnowledgeSave,
  type KnowledgeSuggestRequest,
} from "../knowledge.js";
import {
  materialPageImageSchema,
  materialPageSchema,
  materialSchema,
  materialsAssignedSchema,
  type MaterialAssign,
  type MaterialPageSave,
  type MaterialSave,
} from "../materials.js";
import { modelStatusSchema } from "../model.js";
import {
  planAppliedSchema,
  planJobSchema,
  planStartedSchema,
  resourceSchema,
  sessionSchema,
  type PlanApply,
  type PlanPreviewInput,
  type FreeFocus,
  type SessionCreate,
  type SessionEvidence,
  type SessionPostpone,
  type SessionUpdate,
} from "../plans.js";
import { progressSchema, type ProgressUnit } from "../progress.js";
import {
  roleJobSchema,
  roleSavedSchema,
  skillRoleSchema,
  type RoleDraftRequest,
  type RoleSave,
} from "../roles.js";
import {
  skillBulkResultSchema,
  skillDetailsJobSchema,
  skillSchema,
  type SkillBulkDelete,
  type SkillBulkStatus,
  type SkillDetailsRequest,
  type SkillInput,
} from "../skills.js";
import { skillDocSchema, type SkillDocSave } from "../skillDocs.js";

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

  account() {
    return this.call("get", "/account", accountSchema);
  }

  adminOverview() {
    return this.call("get", "/admin/overview", adminOverviewSchema);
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

  /** A skill's documentation, in the order it was added. */
  skillDocs(skillId: string) {
    return this.call("get", `/skills/${skillId}/docs`, z.array(skillDocSchema));
  }

  createSkillDoc(skillId: string, input: SkillDocSave) {
    return this.call("post", `/skills/${skillId}/docs`, skillDocSchema, input);
  }

  updateSkillDoc(skillId: string, id: string, input: SkillDocSave) {
    return this.call("put", `/skills/${skillId}/docs/${id}`, skillDocSchema, input);
  }

  deleteSkillDoc(skillId: string, id: string) {
    return this.call("delete", `/skills/${skillId}/docs/${id}`, removedSchema);
  }

  /** Starts a model job that suggests an outcome, aliases, milestones and a certification. */
  skillDetails(input: SkillDetailsRequest) {
    return this.call("post", "/skills/details", skillDetailsJobSchema, input);
  }

  skillDetailsJob(jobId: string) {
    return this.call("get", `/skills/details/${jobId}`, skillDetailsJobSchema);
  }

  cancelSkillDetailsJob(jobId: string) {
    return this.call("delete", `/skills/details/${jobId}`, z.object({ id: z.string() }));
  }

  roles() {
    return this.call("get", "/roles", z.array(skillRoleSchema));
  }

  role(id: string) {
    return this.call("get", `/roles/${id}`, skillRoleSchema);
  }

  saveRole(input: RoleSave) {
    return this.call("post", "/roles", roleSavedSchema, input);
  }

  updateRole(id: string, input: RoleSave) {
    return this.call("put", `/roles/${id}`, roleSavedSchema, input);
  }

  removeRole(id: string) {
    return this.call("delete", `/roles/${id}`, removedSchema);
  }

  /** Starts a model job that drafts a role's requirements; the draft is never stored. */
  draftRole(input: RoleDraftRequest) {
    return this.call("post", "/roles/drafts", roleJobSchema, input);
  }

  roleJob(jobId: string) {
    return this.call("get", `/roles/drafts/${jobId}`, roleJobSchema);
  }

  cancelRoleJob(jobId: string) {
    return this.call("delete", `/roles/drafts/${jobId}`, z.object({ id: z.string() }));
  }

  knowledge() {
    return this.call("get", "/knowledge", z.array(knowledgeItemSchema));
  }

  createKnowledge(input: KnowledgeSave) {
    return this.call("post", "/knowledge", knowledgeItemSchema, input);
  }

  updateKnowledge(id: string, input: KnowledgeSave) {
    return this.call("put", `/knowledge/${id}`, knowledgeItemSchema, input);
  }

  deleteKnowledge(id: string) {
    return this.call("delete", `/knowledge/${id}`, removedSchema);
  }

  /** Sets every knowledge item of one skill or role; answers with the items it then has. */
  linkKnowledge(input: KnowledgeLinks) {
    return this.call("put", "/knowledge/links", z.array(knowledgeItemSchema), input);
  }

  /** Turns a skill into a knowledge item; refused while it has sessions, resources or docs. */
  moveSkillToKnowledge(input: KnowledgeFromSkill) {
    return this.call("post", "/knowledge/from-skill", knowledgeItemSchema, input);
  }

  /** Turns a knowledge item into a learning goal. */
  makeKnowledgeSkill(id: string) {
    return this.call("post", `/knowledge/${id}/to-skill`, skillSchema);
  }

  /** Starts a model job that suggests knowledge for a skill; nothing is stored. */
  suggestKnowledge(input: KnowledgeSuggestRequest) {
    return this.call("post", "/knowledge/suggestions", knowledgeJobSchema, input);
  }

  knowledgeJob(jobId: string) {
    return this.call("get", `/knowledge/suggestions/${jobId}`, knowledgeJobSchema);
  }

  cancelKnowledgeJob(jobId: string) {
    return this.call("delete", `/knowledge/suggestions/${jobId}`, z.object({ id: z.string() }));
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

  /** The sessions of the current or next week, which starts on `monday`, for a learner whose date is `today`. */
  sessions(monday: string, today: string) {
    const query = new URLSearchParams({ week: monday, today });
    return this.call("get", `/sessions?${query}`, z.array(sessionSchema));
  }

  createSession(input: SessionCreate) {
    return this.call("post", "/sessions", sessionSchema, input);
  }

  /** Records a finished free focus as a completed session. */
  recordFocus(input: FreeFocus) {
    return this.call("post", "/sessions/focus", sessionSchema, input);
  }

  updateSession(id: string, input: SessionUpdate) {
    return this.call("put", `/sessions/${id}`, sessionSchema, input);
  }

  /** Moves open sessions of this week to next week: all of them, or none when it is full. */
  postponeSessions(input: SessionPostpone) {
    return this.call("post", "/sessions/postpone", z.array(sessionSchema), input);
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

  /** All of the learner's materials, newest first. */
  materials() {
    return this.call("get", "/materials", z.array(materialSchema));
  }

  /** The materials made in one session's Focus, newest first. */
  sessionMaterials(sessionId: string) {
    const query = new URLSearchParams({ sessionId });
    return this.call("get", `/materials?${query}`, z.array(materialSchema));
  }

  createMaterial(input: MaterialSave) {
    return this.call("post", "/materials", materialSchema, input);
  }

  updateMaterial(id: string, input: MaterialSave) {
    return this.call("put", `/materials/${id}`, materialSchema, input);
  }

  deleteMaterial(id: string) {
    return this.call("delete", `/materials/${id}`, removedSchema);
  }

  /** Adds a page at the end of a note. */
  addMaterialPage(id: string, input: MaterialPageSave) {
    return this.call("post", `/materials/${id}/pages`, materialPageSchema, input);
  }

  /** A page's picture: a JPEG, as base64. */
  materialPage(id: string, pageId: string) {
    return this.call("get", `/materials/${id}/pages/${pageId}`, materialPageImageSchema);
  }

  deleteMaterialPage(id: string, pageId: string) {
    return this.call("delete", `/materials/${id}/pages/${pageId}`, removedSchema);
  }

  /** Adds skills and roles to several materials at once. */
  assignMaterials(input: MaterialAssign) {
    return this.call("post", "/materials/assign", materialsAssignedSchema, input);
  }

  /** All of the learner's learning cards, newest first. */
  cards() {
    return this.call("get", "/cards", z.array(cardSchema));
  }

  /** Adds cards, all or none. */
  createCards(input: CardsCreate) {
    return this.call("post", "/cards", z.array(cardSchema), input);
  }

  updateCard(id: string, input: CardSave) {
    return this.call("put", `/cards/${id}`, cardSchema, input);
  }

  deleteCard(id: string) {
    return this.call("delete", `/cards/${id}`, removedSchema);
  }

  /** Asks the assistant for questions for a skill. */
  suggestQuestions(input: QuestionSuggestRequest) {
    return this.call("post", "/questions/suggestions", questionSuggestJobSchema, input);
  }

  questionSuggestJob(jobId: string) {
    return this.call("get", `/questions/suggestions/${jobId}`, questionSuggestJobSchema);
  }

  cancelQuestionSuggestJob(jobId: string) {
    return this.call("delete", `/questions/suggestions/${jobId}`, z.object({ id: z.string() }));
  }

  /** Asks the assistant for false answers to one question. */
  suggestFalseAnswers(input: FalseAnswersRequest) {
    return this.call("post", "/questions/false-answers", falseAnswersJobSchema, input);
  }

  falseAnswersJob(jobId: string) {
    return this.call("get", `/questions/false-answers/${jobId}`, falseAnswersJobSchema);
  }

  cancelFalseAnswersJob(jobId: string) {
    return this.call("delete", `/questions/false-answers/${jobId}`, z.object({ id: z.string() }));
  }

  /** Asks for ideas for the memory line of one card. */
  suggestScenes(input: Pick<CardSave, "term" | "description" | "skillId">) {
    return this.call("post", "/cards/scenes", sceneJobSchema, input);
  }

  sceneJob(jobId: string) {
    return this.call("get", `/cards/scenes/${jobId}`, sceneJobSchema);
  }

  cancelSceneJob(jobId: string) {
    return this.call("delete", `/cards/scenes/${jobId}`, z.object({ id: z.string() }));
  }

  /** Stores one answer; the card comes back with its next date. */
  reviewCard(id: string, input: Review) {
    return this.call("post", `/cards/${id}/review`, cardSchema, input);
  }

  /** The learner's questions, newest first: all of them, or those of one skill. */
  questions(skillId?: string) {
    const query = skillId ? `?${new URLSearchParams({ skillId })}` : "";
    return this.call("get", `/questions${query}`, z.array(questionSchema));
  }

  createQuestion(input: QuestionCreate) {
    return this.call("post", "/questions", questionSchema, input);
  }

  /** Changes a question's text, answers and skill; its date stays. */
  updateQuestion(id: string, input: QuestionSave) {
    return this.call("put", `/questions/${id}`, questionSchema, input);
  }

  deleteQuestion(id: string) {
    return this.call("delete", `/questions/${id}`, removedSchema);
  }

  /** Stores one quiz answer; the question comes back with its next date. */
  reviewQuestion(id: string, input: Review) {
    return this.call("post", `/questions/${id}/review`, questionSchema, input);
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
  // yappio-client has no tokens (signed out, or the refresh was rejected): as an expired session.
  if (error instanceof Error && (error as { code?: unknown }).code === "signed_out") {
    return new LlmonApiError(401, "signed_out");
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
