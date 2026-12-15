import { z } from "zod";
import { roles } from "@/shared/constants/permissions";
export const userSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.email(),
  role: z.enum(roles),
});
export type SessionUser = z.infer<typeof userSchema>;
