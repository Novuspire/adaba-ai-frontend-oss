import { z } from "zod";
export const profileFields = [
  { name: "country", label: "Country", max: 100 },
  { name: "city", label: "City or locality", max: 100 },
  { name: "professional_title", label: "Professional title", max: 100 },
  {
    name: "practising_jurisdiction",
    label: "Jurisdiction of practice",
    max: 150,
  },
  {
    name: "year_of_call",
    label: "Year of call",
    max: 4,
  },
  { name: "registration_number", label: "SCN number", max: 100 },
] as const;
export const profileInputSchema = z
  .object({
    country: z.string().trim().max(100),
    city: z.string().trim().max(100),
    professional_title: z.string().trim().max(100),
    practising_jurisdiction: z.string().trim().max(150),
    registration_body: z.string().trim().max(150).optional(),
    year_of_call: z.string().trim().refine(value => !value || (/^\d{4}$/.test(value) && Number(value) >= 1900 && Number(value) <= new Date().getFullYear()), "Enter a valid year of call.").default(""),
    registration_number: z.string().trim().max(100),
  })
  .strict();
export const lawyerProfileSchema = profileInputSchema.extend({
  years_of_experience: z.number().int().nonnegative().nullable().optional(),
  status: z.enum(["unverified", "verified"]),
  verified_at: z.string().nullable(),
  missing_fields: z.array(z.string()),
});
export type LawyerProfile = z.infer<typeof lawyerProfileSchema>;
export const lawyerMembersSchema = z.array(
  z.object({
    id: z.uuid(),
    name: z.string(),
    email: z.string(),
    profile: lawyerProfileSchema,
    registered_at: z.string().nullable().default(null),
    profile_updated_at: z.string().nullable().default(null),
    assigned_cases: z.array(z.object({
      id: z.uuid(), case_no: z.string(), alias: z.string().nullable(),
      status: z.enum(["draft", "submitted", "under_review", "lawyer_assigned", "evidence_verified", "court_ready", "closed"]),
    })).default([]),
  }),
);
export type LawyerMember = z.infer<typeof lawyerMembersSchema>[number];
