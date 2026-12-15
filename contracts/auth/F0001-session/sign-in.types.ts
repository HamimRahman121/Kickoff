import { z } from "zod";
export const signInSchema = z.strictObject({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(12).max(128),
});
export type Credentials = z.infer<typeof signInSchema>;
