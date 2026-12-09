import { z } from "zod";

export const reportedConductSchema = z.array(z.object({
  label: z.string(),
  text: z.string(),
}));

export type ReportedConduct = z.infer<typeof reportedConductSchema>;
