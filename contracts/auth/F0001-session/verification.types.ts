import { z } from "zod";
import { signUpSchema } from "./sign-up.types";
export const startSchema = signUpSchema.pick({ email: true });
export const verifySchema = signUpSchema
  .omit({ email: true })
  .extend({ token: z.string().regex(/^[a-f0-9]{64}$/) });
export type Verification = z.infer<typeof verifySchema>;
