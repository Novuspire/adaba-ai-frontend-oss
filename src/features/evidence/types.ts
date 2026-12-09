import { z } from "zod";

import type {
  createEvidenceInputSchema,
  evidenceDeleteSchema,
  evidenceSchema,
  evidenceStatusSchema,
  evidenceVariantSchema,
} from "@/features/evidence/schemas";

export type Evidence = z.infer<typeof evidenceSchema>;
export type EvidenceStatus = z.infer<typeof evidenceStatusSchema>;
export type EvidenceVariant = z.infer<typeof evidenceVariantSchema>;
export type CreateEvidenceInput = z.infer<typeof createEvidenceInputSchema>;
export type EvidenceDeleteResult = z.infer<typeof evidenceDeleteSchema>;
