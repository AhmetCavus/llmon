import type { Role } from "@llmon/shared";
import * as accounts from "../account/account.repository.js";
import AccountSecurityModel from "../models/accountSecurity.model.js";
import { Profiles, type ProfileRecord } from "../platform/yappio.js";

/** What the admin panel reads and changes: account data and totals, never learning content. */

export const findProfile = accounts.findProfile;
export const removeAccount = accounts.removeAccount;

export function profileRoles(): Promise<ProfileRecord[]> {
  return Profiles.model.find().select("role").lean<ProfileRecord[]>();
}

export function listProfiles(): Promise<ProfileRecord[]> {
  return Profiles.model
    .find()
    .select("username email role")
    .sort({ _id: -1 })
    .limit(2000)
    .lean<ProfileRecord[]>();
}

export async function setRole(id: string, role: Role): Promise<void> {
  await Profiles.model.updateOne({ _id: id }, { $set: { role } });
}

/** Signs the account out everywhere; its next login picks up a changed role. */
export async function endSessions(id: string): Promise<void> {
  await accounts.saveSecurity(id, { sessionsValidFrom: new Date() });
}

export function countTwoFactorAccounts(): Promise<number> {
  return AccountSecurityModel.model.countDocuments({ totpEnabledAt: { $ne: null } });
}

export async function twoFactorOwners(owners: string[]): Promise<string[]> {
  const rows = await AccountSecurityModel.model.distinct("ownerId", {
    ownerId: { $in: owners },
    totpEnabledAt: { $ne: null },
  });
  return rows.map(String);
}

/** Latest successful sign-in per account, recorded by llmon's own login. */
export async function lastSignIns(owners: string[] | null): Promise<Map<string, Date>> {
  const rows = await AccountSecurityModel.model
    .find({ ...(owners ? { ownerId: { $in: owners } } : {}), lastSignInAt: { $ne: null } })
    .select("ownerId lastSignInAt")
    .lean<{ ownerId: string; lastSignInAt: Date }[]>();
  return new Map(rows.map((row) => [row.ownerId, row.lastSignInAt]));
}
