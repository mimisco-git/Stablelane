import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/server/supabase-admin";
import { sendEmail, welcomeEmail } from "@/lib/server/email";

// Sends the welcome email to the signed-in user only. The recipient comes from the
// verified session, never from the request body, so this cannot be used to email others.
export async function POST(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user?.email) return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });

    // Only for accounts created in the last 15 minutes, so it cannot be replayed.
    const createdAt = new Date(user.created_at).getTime();
    if (!createdAt || Date.now() - createdAt > 15 * 60 * 1000) {
      return NextResponse.json({ ok: true, sent: false, reason: "Not a new account" });
    }

    const meta = (user.user_metadata || {}) as { full_name?: string };
    const displayName = (meta.full_name || user.email.split("@")[0]).slice(0, 80);
    const result = await sendEmail({ to: user.email, ...welcomeEmail(displayName) });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("welcome error:", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
