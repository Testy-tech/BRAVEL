import { z } from "zod";

export const signupRoles = ["client", "lawyer"] as const;
export type SignupRole = (typeof signupRoles)[number];

const email = z.email("Enter a valid email address.").trim().max(254);
const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.");

export const signUpSchema = z
  .object({
    role: z.enum(signupRoles, "Choose how you will use the platform."),
    fullName: z
      .string()
      .trim()
      .min(2, "Enter your full name.")
      .max(200, "Use 200 characters or fewer."),
    email,
    password,
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((value) => value, {
      message: "You must agree to the Terms and Privacy Policy.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });
export type SignUpInput = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
  next: z.string().optional(),
});
export type SignInInput = z.infer<typeof signInSchema>;

export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const updatePasswordSchema = z
  .object({ password, confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });
export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;
