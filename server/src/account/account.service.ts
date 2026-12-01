import type { AccountInfo } from "@llmon/shared";
import type { Account } from "../platform/access.js";

/**
 * Who is signed in, from the access token; the sites read the role from here. Signing in,
 * passwords, second factors, recovery and deleting the account live in yappio-auth.
 */
export function accountInfo(account: Account): AccountInfo {
  return { id: account.id, name: account.name, email: account.email, role: account.role };
}
