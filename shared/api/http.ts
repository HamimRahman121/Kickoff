import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { database } from "./database";
import type { PgDatabase } from "drizzle-orm/pg-core";
export type DB = PgDatabase<any>;
export class ApiError extends Error {
  constructor(
    public status: number,
    code: string,
  ) {
    super(code);
  }
}
export function json(value: unknown, status = 200) {
  return NextResponse.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function body(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) throw new ApiError(400, "missing_body");
  const decoder = new TextDecoder();
  let size = 0,
    raw = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 32768) {
      await reader.cancel();
      throw new ApiError(413, "body_too_large");
    }
    raw += decoder.decode(value, { stream: true });
  }
  return JSON.parse(raw + decoder.decode()) as unknown;
}
export const dataSource = { database };
export function endpoint(
  handler: (req: NextRequest, db: DB) => Promise<Response>,
) {
  return async (req: NextRequest) => {
    try {
      if (!["GET", "HEAD"].includes(req.method)) {
        const origin = req.headers.get("origin");
        if (
          (origin &&
            origin !== new URL(process.env.APP_ORIGIN || req.url).origin) ||
          req.headers.get("sec-fetch-site") === "cross-site"
        )
          throw new ApiError(403, "invalid_origin");
        if (
          req.headers
            .get("content-type")
            ?.split(";")[0]
            .trim()
            .toLowerCase() !== "application/json"
        )
          throw new ApiError(415, "json_required");
      }
      return await handler(req, await dataSource.database());
    } catch (e) {
      if (e instanceof ApiError) return json({ error: e.message }, e.status);
      if (e instanceof ZodError)
        return json(
          {
            error: "invalid_input",
            fields: e.issues.map((i) => i.path.join(".")),
          },
          400,
        );
      if (e instanceof SyntaxError) return json({ error: "invalid_json" }, 400);
      console.error(
        "API request failed",
        req.nextUrl.pathname,
        e instanceof Error ? e.name : "unknown",
      );
      return json({ error: "service_unavailable" }, 503);
    }
  };
}
