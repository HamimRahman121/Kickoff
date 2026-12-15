import { existsSync } from "node:fs";
import { connection } from "./database";
import { createAccount } from "@/modules/auth/services/auth-service";
import { signUpSchema } from "@/contracts/auth/F0001-session/sign-up.types";
import { setup } from "./setup";

async function initialize() {
  const mode = process.env.NODE_ENV ?? "development";
  for (const file of [
    `.env.${mode}.local`,
    ".env.local",
    `.env.${mode}`,
    ".env",
  ]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
  const { db, close, local } = await connection(mode === "development");
  try {
    await setup(db);
    if (process.argv[2] === "create-admin") {
      const result = signUpSchema.safeParse({
        name: process.argv[3],
        email: process.argv[4],
        password: process.env.ADMIN_PASSWORD,
      });
      if (!result.success)
        throw Error(
          "Provide a name, email and ADMIN_PASSWORD (12–128 characters).",
        );
      await createAccount(db, result.data, "admin");
      console.log("Admin created.");
      return;
    }
    console.log(
      local
        ? "Local PostgreSQL (PGlite) ready in shared/api/.pgdata."
        : "PostgreSQL inventory and orders ready.",
    );
  } finally {
    await close();
  }
}
initialize().catch((error) => {
  console.error("Database initialization failed:", error.message);
  process.exitCode = 1;
});
