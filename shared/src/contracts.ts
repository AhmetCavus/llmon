import { z } from "zod";

export const identifier = z.string().regex(/^[a-f0-9]{24}$/i, "invalid_id");
export const isoTimestamp = z.string().datetime({ offset: true });

export const removedSchema = z.object({ id: identifier });
