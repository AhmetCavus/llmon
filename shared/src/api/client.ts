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

export const API_PREFIX = "/api/llmon";

export class LlmonApiError extends Error {
  constructor(
    public readonly status: number | null,
    public readonly code: string,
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
    );
  }
  return new LlmonApiError(null, "network");
}
