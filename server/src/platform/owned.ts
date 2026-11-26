import { identifier } from "@llmon/shared";
import { notFound } from "./errors.js";

/**
 * The query for one record of the signed-in account. Every repository builds its lookups
 * with this, so a record of another account (or an invalid id) answers exactly like a
 * record that does not exist.
 */
export function ownedRecord(ownerId: string, id: unknown): { _id: string; ownerId: string } {
  const parsed = identifier.safeParse(id);
  if (!parsed.success) {
    throw notFound();
  }
  return { _id: parsed.data, ownerId };
}
