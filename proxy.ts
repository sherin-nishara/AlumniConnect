import { auth } from "@/auth";
import { NextResponse } from "next/server";

const publicExact = new Set(["/", "/login", "/register"]);

const publicPrefixes = [
  "/api/auth",
  "/api/register",
  "/api/verify-email",
];

function isPublic(pathname: string) {
  if (publicExact.has(pathname)) return true;
  if (publicPrefixes.some((p) => pathname.startsWith(p))) return true;
  return false;
}

export default auth((req) => {
  const pathname = req.nextUrl.pathname;

  if (pathname === "/login" || pathname === "/register") {
    if (req.auth?.user?.id) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  }

  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  if (!req.auth?.user?.id) {
    const u = new URL("/login", req.url);
    u.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(u);
  }

  const { collegeVerificationStatus, role } = req.auth.user;

  if (collegeVerificationStatus === "PENDING") {
    const allowed =
      pathname === "/pending" ||
      pathname.startsWith("/profile") ||
      pathname.startsWith("/api/profile") ||
      pathname.startsWith("/api/notifications");
    if (!allowed) {
      return NextResponse.redirect(new URL("/pending", req.url));
    }
  }

  if (pathname.startsWith("/admin") && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  if (role === "ADMIN" && pathname === "/dashboard") {
    return NextResponse.redirect(new URL("/admin", req.url));
  }

  if (role === "ADMIN") {
    const blockedPagePrefixes = [
      "/connections",
      "/network",
      "/feed",
      "/jobs",
      "/chat",
      "/messages",
      "/profile",
    ];
    const blockedApiPrefixes = [
      "/api/connections",
      "/api/posts",
      "/api/jobs",
      "/api/applications",
      "/api/messages",
      "/api/recommendations",
      "/api/profile",
    ];

    if (blockedApiPrefixes.some((p) => pathname.startsWith(p))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (
      blockedPagePrefixes.some(
        (p) => pathname === p || pathname.startsWith(`${p}/`),
      )
    ) {
      return NextResponse.redirect(new URL("/admin", req.url));
    }

    if (pathname === "/directory" || pathname === "/network") {
      return NextResponse.redirect(new URL("/admin", req.url));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};