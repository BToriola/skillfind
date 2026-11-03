import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/utils/supabase-server";
import { landingAfterSignIn } from "@/utils/landing";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const siteUrl = req.nextUrl.origin;

  if (!code) {
    return NextResponse.redirect(`${siteUrl}/auth?error=no_code`);
  }

  const supabase = await createServerSupabase();

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.session) {
    console.error("Callback error:", error);
    return NextResponse.redirect(`${siteUrl}/auth?error=callback_failed`);
  }

  const user = data.session.user;

  // select("*"), not a named user_type: before migration 008 that column
  // didn't exist, naming it failed the whole query, and the failure was
  // read as "no profile yet" — so every sign-in was treated as the first
  // and asked "freelancer or client?" again. maybeSingle() rather than
  // single(): zero rows is an answer, not an error.
  const [profileRes, listingRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("freelancers").select("id").eq("user_id", user.id).maybeSingle(),
  ]);

  // A failed lookup is not evidence of a new user. Send them home rather
  // than re-asking a question they've probably already answered.
  if (profileRes.error) {
    console.error("Callback profile lookup failed:", profileRes.error);
    return NextResponse.redirect(`${siteUrl}/`);
  }

  // handle_new_user() (001) creates this row at signup; this only covers
  // accounts that predate that trigger.
  if (!profileRes.data) {
    await supabase.from("profiles").insert([{
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name || "",
    }]);
  }

  const path = landingAfterSignIn({
    hasListing: !!listingRes.data,
    userType: profileRes.data?.user_type,
  });
  return NextResponse.redirect(`${siteUrl}${path}`);
}
