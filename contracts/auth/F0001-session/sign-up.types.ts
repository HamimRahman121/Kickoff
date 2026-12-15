import { z } from "zod";
import { signInSchema } from "./sign-in.types";
export const signUpSchema = signInSchema.extend({
  name: z.string().trim().min(2).max(90),
});
export type Registration = z.infer<typeof signUpSchema>;
