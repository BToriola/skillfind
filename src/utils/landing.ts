// Where to send someone right after they sign in. Shared by the Google
// callback (server) and the email sign-in (browser) so the two can't drift —
// they had: Google asked "freelancer or client?" on every sign-in, and email
// sign-in sent clients to "Create your profile" every time.
//
// Pure on purpose: no Supabase client in here, so it's safe to import on
// either side.
export function landingAfterSignIn({
  hasListing,
  userType,
}: {
  hasListing: boolean;
  userType: string | null | undefined;
}): string {
  // A listing settles it, whatever the stored flag says.
  if (hasListing) return "/";
  if (userType === "client") return "/";
  // Said they were a freelancer but never finished the listing.
  if (userType === "freelancer") return "/register?welcome=true";
  // Genuinely unknown — ask once; the answer is saved to profiles.user_type.
  return "/auth?mode=role";
}
