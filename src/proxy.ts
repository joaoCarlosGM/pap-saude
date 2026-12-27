import { betaCommercialEnabled } from "./lib/beta-commercial-availability";
import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { adminBetaOnly, adminBetaPathAllowed } from "./lib/admin-beta-policy";

export function proxy(request: NextRequest) {
  // Never expose the old non-persistent simulation endpoint. In the local
  // synthetic workspace the operational API must also stay unreachable.
  if (/^\/api\/vitrine(?:\/|$)/.test(request.nextUrl.pathname) ||
    (process.env.PAP_R03_LAB && /^\/api\/clinical(?:\/|$)/.test(request.nextUrl.pathname))) {
    return NextResponse.json({error:'NOT_FOUND'}, {status:404,headers:{'Cache-Control':'no-store'}})
  }
  if (!adminBetaOnly(process.env.PAP_ADMIN_BETA_ONLY)) return NextResponse.next();
  const path = request.nextUrl.pathname;
  const health = path === "/api/health" && ["GET", "HEAD"].includes(request.method);
  const expected = process.env.PAP_ADMIN_BETA_PROXY_TOKEN || "";
  const received = request.headers.get("x-pap-beta-proxy-token") || "";
  const trusted = /^[A-Za-z0-9_-]{32,128}$/.test(expected) && /^[A-Za-z0-9_-]{32,128}$/.test(received) && received.length === expected.length && timingSafeEqual(Buffer.from(received), Buffer.from(expected));
  const internalOverride = ["x-middleware-subrequest", "x-middleware-rewrite", "x-middleware-override-headers", "x-invoke-path", "x-invoke-query", "x-matched-path", "next-action"].some(header => request.headers.has(header));
  const approvedEmail = process.env.PAP_BETA_EMAIL_APPROVED === "1" && process.env.PAP_EMAIL_PROVIDER === "resend" && process.env.PAP_EMAIL_EXTERNAL_ENABLED === "1";
  if ((!health && !trusted) || !adminBetaPathAllowed(path, request.method, approvedEmail, betaCommercialEnabled(process.env.PAP_BETA_COMMERCIAL_ENABLED), process.env.PAP_H47_SYNTHETIC_ENABLED === "1") || internalOverride) {
    return NextResponse.json({ error: "ADMIN_BETA_ROUTE_DISABLED" }, { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" } });
  }
  if (path === "/") return NextResponse.redirect(new URL("/login", request.url));
  return NextResponse.next();
}
