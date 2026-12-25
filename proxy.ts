import { NextRequest, NextResponse } from "next/server";
import { sessionCookie, adminCookie } from "@/modules/auth/constants/session";
export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/admin/login" || path === "/admin/login/")
    return NextResponse.next();
  const admin = path.startsWith("/admin");
  const token = request.cookies.get(admin ? adminCookie : sessionCookie)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token))
    return NextResponse.redirect(
      new URL(admin ? "/admin/login" : "/auth/signin", request.url),
    );
  const res = NextResponse.next();
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
export const config = { matcher: ["/admin/:path*", "/account/:path*"] };
