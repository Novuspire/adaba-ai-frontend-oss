import { z } from "zod";

import type { caseDocumentSchema } from "@/features/documents/schemas";

export type CaseDocument = z.infer<typeof caseDocumentSchema>;
