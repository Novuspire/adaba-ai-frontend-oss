import { z } from "zod";

import type {
  createTestimonyInputSchema,
  testimonyDeleteSchema,
  testimonySchema,
  updateTestimonyInputSchema,
} from "@/features/testimony/schemas";

export type Testimony = z.infer<typeof testimonySchema>;
export type CreateTestimonyInput = z.infer<typeof createTestimonyInputSchema>;
export type UpdateTestimonyInput = z.infer<typeof updateTestimonyInputSchema>;
export type TestimonyDeleteResult = z.infer<typeof testimonyDeleteSchema>;
