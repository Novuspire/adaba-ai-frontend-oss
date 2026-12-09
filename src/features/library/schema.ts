import { z } from "zod";

export const referenceDetailsSchema = z.object({
  source_title: z.string().trim().min(1).max(200), jurisdiction: z.string().trim().min(1).max(100),
  issue_types: z.array(z.string().trim().min(1).max(80)).min(1).max(4),
  source_version: z.string().trim().min(1).max(100), provision: z.string().trim().max(200).default(""),
  source_type: z.enum(["law", "judgment", "treaty", "guidance", "template", "resource"]).default("law"),
  fictional: z.boolean().default(false),
}).strict();
export type ReferenceDetails = z.infer<typeof referenceDetailsSchema>;
export const emptyReferenceDetails = (title = ""): ReferenceDetails => ({ source_title: title, jurisdiction: "", issue_types: [],
  source_version: "", provision: "", source_type: "law", fictional: false });

export const privateLibraryFilesKey = ["private-library-files"];
