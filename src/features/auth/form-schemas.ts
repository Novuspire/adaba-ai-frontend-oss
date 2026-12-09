import { z } from "zod";

export const loginFormSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const survivorAliasSchema = z.string().trim()
  .max(120, "Keep your alias to 120 characters or fewer.")
  .refine((value) => !/\p{Cc}/u.test(value), "Enter your alias on a single line.");

export const registerFormSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name."),
  lastName: z.string().trim().min(1, "Enter your last name."),
  survivorAlias: survivorAliasSchema.optional(),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must contain at least 6 characters."),
  confirmPassword: z.string().min(1, "Confirm your password."),
  acceptedTerms: z.boolean().refine((accepted) => accepted, {
    message: "Please accept the Privacy Policy and Terms of Service.",
  }),
}).refine((values) => values.password === values.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

export const passwordResetRequestFormSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export const passwordResetConfirmFormSchema = z
  .object({
    otp: z
      .string()
      .trim()
      .min(4, "Enter the verification code from your email.")
      .max(10, "The verification code must not exceed 10 characters."),
    newPassword: z
      .string()
      .min(6, "Password must contain at least 6 characters."),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type RegisterFormValues = z.infer<typeof registerFormSchema>;
export type PasswordResetRequestFormValues = z.infer<
  typeof passwordResetRequestFormSchema
>;
export type PasswordResetConfirmFormValues = z.infer<
  typeof passwordResetConfirmFormSchema
>;
