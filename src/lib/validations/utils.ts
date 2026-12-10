import type { z } from "zod";

/** First human-readable issue from a failed zod parse. */
export function firstZodError(error: z.ZodError) {
  return error.issues[0]?.message ?? "البيانات المدخلة غير صحيحة.";
}
