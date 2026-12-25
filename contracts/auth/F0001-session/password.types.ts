import { z } from "zod";
import { signInSchema } from "./sign-in.types";
export const forgotSchema = signInSchema.pick({ email: true });
export const changeSchema = z
  .strictObject({
    currentPassword: signInSchema.shape.password,
    password: signInSchema.shape.password,
  })
  .refine((d) => d.password !== d.currentPassword, {
    message: "Choose a different password.",
  });
export const resetSchema = z.strictObject({
  token: z.string().regex(/^[a-f0-9-]{36}\.\d{13}\.[a-f0-9]{64}$/),
  password: signInSchema.shape.password,
});
