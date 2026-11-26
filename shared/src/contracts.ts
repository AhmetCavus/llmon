import { z } from "zod";

export const identifier = z.string().regex(/^[a-f0-9]{24}$/i, "invalid_id");
export const isoTimestamp = z.string().datetime({ offset: true });

export const removedSchema = z.object({ id: identifier });

/** Yappio's password rule, mirrored so forms can explain it before submitting. */
export const PASSWORD_RULE = {
  minLength: 8,
  maxLength: 72,
  minSpecialCharacters: 2,
} as const;

export function passwordProblems(password: string): ("length" | "special")[] {
  const problems: ("length" | "special")[] = [];
  if (password.length < PASSWORD_RULE.minLength || password.length > PASSWORD_RULE.maxLength) {
    problems.push("length");
  }
  if ((password.match(/[^a-zA-Z0-9]/g) ?? []).length < PASSWORD_RULE.minSpecialCharacters) {
    problems.push("special");
  }
  return problems;
}
