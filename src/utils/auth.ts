import { supabase } from "./supabase";

export async function signUp(
  email: string,
  password: string,
  fullName: string,
  businessName: string
) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${siteUrl}/auth?mode=login`,
      data: {
        full_name: fullName,
        business_name: businessName,
      },
    },
  });

  if (error || !data.user) return { data, error };

  // Save extra fields to profiles table
  await supabase
    .from("profiles")
    .update({ full_name: fullName, business_name: businessName })
    .eq("id", data.user.id);

  return { data, error };
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  
  // Wait a moment for session to be stored in cookies
  if (!error && data.session) {
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  return { data, error };
}

export async function signInWithGoogle() {
  const siteUrl = typeof window !== "undefined"
    ? window.location.origin
    : process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${siteUrl}/auth/callback`,
      // "select_account" lets people with several Google accounts choose one.
      // It was "consent" (plus offline access), which forces Google's
      // permission screen on every single sign-in and only matters when the
      // app calls Google APIs on the user's behalf — this app never does.
      queryParams: {
        prompt: "select_account",
      },
    },
  });
  return { data, error };
}

export async function resetPassword(email: string) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== "undefined" ? window.location.origin : "");
  
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl}/reset-password`,
  });
  return { error };
}


export async function signOut() {
  const { error } = await supabase.auth.signOut();
  return { error };
}

export async function getUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function setUserType(userId: string, type: "freelancer" | "client") {
  // The error used to be dropped, which is how "the answer never saves" went
  // unnoticed. Still non-blocking — the person moves on either way — but logged.
  const { error } = await supabase
    .from("profiles")
    .update({ user_type: type })
    .eq("id", userId);
  if (error) console.error("Saving user type failed:", error.message);
  return { error };
}

export async function getUserProfile() {
  const user = await getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  return data;
}