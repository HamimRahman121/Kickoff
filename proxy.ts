import { NextRequest, NextResponse } from "next/server";
import { sessionCookie } from "@/modules/auth/constants/session";
// The session is opaque. The server page checks the database before any admin query.
export function proxy(request: NextRequest) {
  const token = request.cookies.get(sessionCookie)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token))
    return NextResponse.redirect(new URL("/auth/signin", request.url));
  const res = NextResponse.next();
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
export const config = { matcher: ["/admin/:path*"] };
