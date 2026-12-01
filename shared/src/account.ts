import { z } from "zod";

/** Contracts for the signed-in account and the admin panel; accounts live in yappio-auth. */

export const ROLES = ["user", "admin", "root"] as const;
export const roleSchema = z.enum(ROLES);
export type Role = z.infer<typeof roleSchema>;

export const accountSchema = z.object({
  /** The person's `sub` in yappio-auth: an imported 24-character id or a UUID. */
  id: z.string().min(1).max(64),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
});
export type AccountInfo = z.infer<typeof accountSchema>;

export const adminOverviewSchema = z.object({
  /** People with records in llmon; their accounts live in yappio-auth. */
  users: z.number(),
  newUsersThisWeek: z.number(),
  activeUsersThisWeek: z.number(),
  system: z.object({
    version: z.string(),
    /** The configured model ("" when none) and whether it answers right now. */
    model: z.object({ id: z.string(), available: z.boolean() }),
  }),
});
export type AdminOverview = z.infer<typeof adminOverviewSchema>;
