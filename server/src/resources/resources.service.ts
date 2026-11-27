import type { Resource } from "@llmon/shared";
import type { Account } from "../platform/access.js";
import { notFound } from "../platform/errors.js";
import * as repository from "./resources.repository.js";

/** The resources and certificates the learner kept from plan suggestions. */
export async function list(account: Account): Promise<Resource[]> {
  return repository.list(account.id);
}

export async function remove(account: Account, id: string): Promise<{ id: string }> {
  if (!(await repository.remove(account.id, id))) {
    throw notFound();
  }
  return { id };
}
