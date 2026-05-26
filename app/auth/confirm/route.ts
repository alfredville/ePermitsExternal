import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * /auth/confirm
 *
 * Supabase redirects here after the user clicks the email verification link.
 * The URL contains ?token_hash=...&type=signup (OTP flow) OR
 * a fragment with #access_token=...&refresh_token=... (PKCE / implicit flow).
 *
 * We handle the token_hash / OTP case here server-side, then redirect to /login.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;

  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as "signup" | "invite" | "magiclink" | "recovery" | "email_change" | "email" | null;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  if (!token_hash || !type) {
    // Missing params — redirect to login with error
    return NextResponse.redirect(`${siteUrl}/login?error=invalid_confirmation_link`);
  }

  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component context — safe to ignore
          }
        },
      },
    }
  );

  const { error } = await supabase.auth.verifyOtp({ token_hash, type });

  if (error) {
    console.error("[auth/confirm] verifyOtp error:", error.message);
    return NextResponse.redirect(
      `${siteUrl}/login?error=${encodeURIComponent(error.message)}`
    );
  }

  // Sign the user out immediately so they land on the login page unauthenticated
  // (they verified their email — now they should log in)
  await supabase.auth.signOut();

  return NextResponse.redirect(`${siteUrl}/login?verified=1`);
}
