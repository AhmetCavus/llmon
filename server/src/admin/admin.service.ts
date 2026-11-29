import { createRequire } from "node:module";
import {
  adminRoleChangeSchema,
  canManageAccount,
  roleSchema,
  type AdminOverview,
  type AdminUser,
  type Role,
} from "@llmon/shared";
import { z } from "zod";
import { clearTwoFactor, sendRecoveryMail } from "../account/account.service.js";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import { cachedAvailability, inference } from "../platform/inference/provider.js";
import { mailConfigured, type ProfileRecord } from "../platform/yappio.js";
import * as repository from "./admin.repository.js";

const WEEK = 7 * 24 * 60 * 60 * 1000;
const version = (createRequire(import.meta.url)("../../package.json") as { version: string })
  .version;

function roleOf(profile: ProfileRecord): Role {
  return roleSchema.catch("user").parse(profile.role);
}

/** Totals only: the panel never shows a learner's skills, plans, sessions or evidence. */
export async function overview(): Promise<AdminOverview> {
  const since = new Date(Date.now() - WEEK);
  const [profiles, twoFactorUsers, signIns] = await Promise.all([
    repository.profileRoles(),
    repository.countTwoFactorAccounts(),
    repository.lastSignIns(null),
  ]);
  return {
    users: profiles.length,
    admins: profiles.filter((profile) => roleOf(profile) !== "user").length,
    twoFactorUsers,
    newUsersThisWeek: profiles.filter((profile) => profile._id.getTimestamp() >= since).length,
    activeUsersThisWeek: [...signIns.values()].filter((last) => last >= since).length,
    system: {
      version,
      mailConfigured: mailConfigured(),
      model: { id: inference().modelId, available: await cachedAvailability() },
    },
  };
}

async function toAdminUsers(actor: Account, profiles: ProfileRecord[]): Promise<AdminUser[]> {
  const owners = profiles.map((profile) => profile._id.toString());
  const [signIns, secured] = await Promise.all([
    repository.lastSignIns(owners),
    repository.twoFactorOwners(owners),
  ]);
  const twoFactor = new Set(secured);
  return profiles.map((profile) => {
    const id = profile._id.toString();
    const role = roleOf(profile);
    return {
      id,
      name: profile.username,
      email: profile.email,
      role,
      twoFactor: twoFactor.has(id),
      createdAt: profile._id.getTimestamp().toISOString(),
      lastActiveAt: signIns.get(id)?.toISOString() ?? null,
      manageable: canManageAccount(actor, { id, role }),
    };
  });
}

export async function listUsers(actor: Account): Promise<AdminUser[]> {
  return toAdminUsers(actor, await repository.listProfiles());
}

async function manageable(actor: Account, id: string): Promise<ProfileRecord> {
  const profile = await repository.findProfile(id);
  if (!profile) {
    throw notFound();
  }
  if (!canManageAccount(actor, { id, role: roleOf(profile) })) {
    throw new LlmonError(403, "not_allowed");
  }
  return profile;
}

function record(actor: Account, action: string, targetId: string): void {
  // Identifiers only; names and addresses do not belong in the server log.
  console.log(`llmon admin action: ${action} by ${actor.id} on ${targetId}`);
}

async function single(actor: Account, id: string): Promise<AdminUser> {
  const profile = await repository.findProfile(id);
  if (!profile) {
    throw notFound();
  }
  const [user] = await toAdminUsers(actor, [profile]);
  if (!user) {
    throw notFound();
  }
  return user;
}

export async function setRole(actor: Account, id: string, input: unknown): Promise<AdminUser> {
  const { role } = adminRoleChangeSchema.parse(input);
  await manageable(actor, id);
  await repository.setRole(id, role);
  // The role is part of the login token, so the account signs in again to pick it up.
  await repository.endSessions(id);
  record(actor, `role:${role}`, id);
  return single(actor, id);
}

/** For someone who lost their authenticator and backup codes. */
export async function resetTwoFactor(actor: Account, id: string): Promise<AdminUser> {
  await manageable(actor, id);
  await clearTwoFactor(id);
  record(actor, "reset-two-factor", id);
  return single(actor, id);
}

export async function sendRecovery(actor: Account, id: string, input: unknown) {
  const { locale } = z.object({ locale: z.enum(["en", "de"]).default("en") }).parse(input);
  const profile = await manageable(actor, id);
  if (!mailConfigured() || !profile.email.includes("@")) {
    throw new LlmonError(409, "mail_unavailable");
  }
  try {
    await sendRecoveryMail(profile, locale);
  } catch {
    throw new LlmonError(502, "mail_failed");
  }
  record(actor, "recovery-mail", id);
  return { ok: true as const };
}

/** Removes the account together with everything it owns. */
export async function deleteUser(actor: Account, id: string) {
  await manageable(actor, id);
  await repository.removeAccount(id);
  record(actor, "delete", id);
  return { id };
}
