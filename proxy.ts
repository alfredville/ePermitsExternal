import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PATHS = [
  "/dashboard",
  "/applications",
  "/new-application",
  "/payments",
  "/notifications",
  "/account",
  "/help",
];

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isProtected = PROTECTED_PATHS.some((path) =>
    pathname.startsWith(path)
  );

  if (isProtected) {
    const sessionCookie = request.cookies.get("session")?.value;
    let sessionUser: { id?: string } | null = null;
    if (sessionCookie) {
      try {
        sessionUser = JSON.parse(sessionCookie);
      } catch {
        sessionUser = null;
      }
    }

    if (!sessionUser?.id) {
      const homeUrl = request.nextUrl.clone();
      homeUrl.pathname = "/home";
      return NextResponse.redirect(homeUrl);
    }
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
