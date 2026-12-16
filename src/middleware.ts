import { NextResponse, type NextRequest } from "next/server";
import { isValidDocumentType } from "@/lib/documents/types";

const SESSION_COOKIE_NAMES = [
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
];

function hasSessionCookie(request: NextRequest): boolean {
  return SESSION_COOKIE_NAMES.some((name) => {
    const val = request.cookies.get(name)?.value;
    return Boolean(val && val.trim().length > 0);
  });
}

function hasExpiredMarker(request: NextRequest): boolean {
  return request.cookies.get("bosapp.session_expired")?.value === "1";
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = pathname.startsWith("/app") || pathname.startsWith("/admin");

  if (isProtected && !hasSessionCookie(request)) {
    const loginUrl = new URL("/masuk", request.url);
    loginUrl.searchParams.set(
      "reason",
      hasExpiredMarker(request) ? "expired" : "auth"
    );
    loginUrl.searchParams.set("next", pathname);
    const response = NextResponse.redirect(loginUrl);
    if (hasExpiredMarker(request)) {
      response.cookies.delete("bosapp.session_expired");
    }
    return response;
  }

  // Validasi rute dokumen /app/dokumen/[type] terhadap 10 tipe sah;
  // tipe tak dikenal dialihkan ke /app/dashboard [seksi 8.1]
  if (pathname.startsWith("/app/dokumen/")) {
    const segments = pathname.split("/").filter(Boolean);
    const docType = segments[2];
    if (docType && !isValidDocumentType(docType)) {
      return NextResponse.redirect(new URL("/app/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*", "/admin/:path*"],
};
