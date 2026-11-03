"use client";

import { useState, Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, signUp, resetPassword, signInWithGoogle, setUserType } from "@/utils/auth";
import { supabase } from "@/utils/supabase";
import { landingAfterSignIn } from "@/utils/landing";
import { motion, AnimatePresence } from "framer-motion";
import { PiArrowRight, PiCircleNotch, PiEnvelopeSimple, PiMagnifyingGlass, PiToolbox } from "react-icons/pi";
import toast from "react-hot-toast";
import AuthShell, { AuthStatus } from "@/components/AuthShell";
import PasswordInput from "@/components/PasswordInput";
import { inputClass, buttonPrimary, buttonSecondary, hintClass, labelClass } from "@/styles/ui";

const linkButton = "font-semibold text-brand hover:text-brand-deep bg-transparent border-none cursor-pointer p-0 transition-colors";

// Shared crossfade between the role picker, the reset-sent note and each form mode.
const swap = {
  initial: { opacity: 0, x: 12 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -12 },
  transition: { duration: 0.2 },
};

type Mode = "login" | "signup" | "forgot" | "role";

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>(
    searchParams.get("mode") === "login" ? "login" :
    searchParams.get("mode") === "forgot" ? "forgot" :
    searchParams.get("mode") === "role" ? "role" : "signup"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [checkingHash, setCheckingHash] = useState(false);

  useEffect(() => {
    // If hash contains access_token it's implicit flow fallback
    // Show loading and wait for supabase to process it
    if (window.location.hash.includes("access_token")) {
      setCheckingHash(true);
      // Give supabase time to process the hash
      setTimeout(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
          if (session) {
            window.history.replaceState(null, "", window.location.pathname);
            router.push("/");
          } else {
            setCheckingHash(false);
          }
        });
      }, 500);
    }
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    if (mode === "forgot") {
      const { error } = await resetPassword(email);
      if (error) { toast.error(error.message); setLoading(false); return; }
      setResetSent(true);
      setLoading(false);
      return;
    }

    if (mode === "signup") {
      const { error } = await signUp(email, password, fullName, businessName);
      if (error) { toast.error(error.message); setLoading(false); return; }

      // After signup, ask the user what role they are
      setMode("role");
      setLoading(false);
      return;
    }

    if (mode === "login") {
      const { data, error } = await signIn(email, password);
      if (error) { toast.error(error.message); setLoading(false); return; }

      // Same decision as the Google callback (utils/landing.ts). This used to
      // send anyone without a listing to "Create your profile" — including
      // clients, on every sign-in.
      const [{ data: listing }, { data: profile }] = await Promise.all([
        supabase.from("freelancers").select("id").eq("user_id", data.user!.id).maybeSingle(),
        supabase.from("profiles").select("*").eq("id", data.user!.id).maybeSingle(),
      ]);
      const path = landingAfterSignIn({ hasListing: !!listing, userType: profile?.user_type });
      // The role screen lives on this page; switch to it rather than navigate.
      if (path === "/auth?mode=role") { setMode("role"); setLoading(false); return; }
      router.push(path);
      router.refresh();
      return;
    }
  }

  function switchMode(newMode: Mode) {
    setMode(newMode);
    setResetSent(false);
    setFullName("");
    setBusinessName("");
  }


  // Show loading instead of flashing signup form
  if (checkingHash) {
    return (
      <AuthShell>
        <AuthStatus icon={<PiCircleNotch size={24} className="animate-spin" />} title="Signing you in…" />
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      {/* AnimatePresence mode="wait" crossfades between the role picker, the
          reset-sent screen and the main form — including switches between
          login/signup/forgot, since each is keyed by mode. */}
      <AnimatePresence mode="wait">
        {mode === "role" ? (
          <motion.div key="role" {...swap} className="flex flex-col gap-3">
            <div className="mb-2">
              <h1 className="font-bricolage text-2xl font-bold text-ink tracking-tight mb-1">
                How will you use SkillFind?
              </h1>
              <p className="text-sm text-slate-500">This helps us give you the right experience</p>
            </div>

            {[
              {
                key: "freelancer",
                icon: <PiToolbox size={24} />,
                title: "I'm a freelancer",
                body: "List my skills and get discovered by clients across Nigeria",
                go: async () => {
                  const { data: { user } } = await supabase.auth.getUser();
                  if (user) await setUserType(user.id, "freelancer");
                  router.push("/register?welcome=true");
                },
              },
              {
                key: "client",
                icon: <PiMagnifyingGlass size={24} />,
                title: "I'm looking to hire",
                body: "Find and contact skilled Nigerian professionals",
                go: async () => {
                  const { data: { user } } = await supabase.auth.getUser();
                  if (user) await setUserType(user.id, "client");
                  router.push("/");
                },
              },
            ].map(o => (
              <button
                key={o.key}
                onClick={o.go}
                className="group w-full p-4 border border-line hover:border-ink rounded-2xl text-left bg-white cursor-pointer transition-colors flex items-center gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <span className="w-12 h-12 rounded-xl bg-paper border border-line flex items-center justify-center shrink-0 text-ink group-hover:bg-ink group-hover:text-sun group-hover:border-ink transition-colors">
                  {o.icon}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-bricolage font-bold text-ink">{o.title}</span>
                  <span className="block text-sm text-slate-500 mt-0.5">{o.body}</span>
                </span>
                <PiArrowRight size={18} className="text-slate-400 group-hover:text-ink transition-colors shrink-0" aria-hidden="true" />
              </button>
            ))}
          </motion.div>
        ) : resetSent ? (
          <motion.div key="reset-sent" {...swap}>
            <AuthStatus icon={<PiEnvelopeSimple size={24} />} title="Check your email">
              <p className="text-sm text-slate-500">We sent a password reset link to</p>
              <p className="text-sm font-semibold text-ink mt-1 mb-6 break-all">{email}</p>
            </AuthStatus>
            <button
              onClick={() => { switchMode("login"); setResetSent(false); }}
              className={`${buttonPrimary} w-full`}
            >
              Back to sign in
            </button>
          </motion.div>
        ) : (
          <motion.div key={mode} {...swap}>
            <h1 className="font-bricolage text-2xl font-bold text-ink tracking-tight mb-1">
              {mode === "signup" ? "Create your account" : mode === "login" ? "Welcome back" : "Reset your password"}
            </h1>
            <p className="text-sm text-slate-500 mb-8">
              {mode === "signup" ? "Free to join — no bidding, no commission" :
               mode === "login" ? "Sign in to manage your profile" :
               "Enter your email and we'll send you a reset link"}
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">

              {/* 1. Google — always first */}
              {mode !== "forgot" && (
                <>
                  <button
                    type="button"
                    disabled={googleLoading}
                    onClick={async () => {
                      setGoogleLoading(true);
                      await signInWithGoogle();
                    }}
                    className={`${buttonSecondary} w-full font-medium`}
                  >
                    {googleLoading ? (
                      <><PiCircleNotch size={16} className="animate-spin" aria-hidden="true" /> Redirecting to Google…</>
                    ) : (
                      <>
                        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                          <path fill="#4285F4" d="M16.51 8H8.98v3h4.3c-.18 1-.74 1.48-1.6 2.04v2.01h2.6a7.8 7.8 0 0 0 2.38-5.88c0-.57-.05-.66-.15-1.18z"/>
                          <path fill="#34A853" d="M8.98 17c2.16 0 3.97-.72 5.3-1.94l-2.6-2a4.8 4.8 0 0 1-7.18-2.54H1.83v2.07A8 8 0 0 0 8.98 17z"/>
                          <path fill="#FBBC05" d="M4.5 10.52a4.8 4.8 0 0 1 0-3.04V5.41H1.83a8 8 0 0 0 0 7.18z"/>
                          <path fill="#EA4335" d="M8.98 4.18c1.17 0 2.23.4 3.06 1.2l2.3-2.3A8 8 0 0 0 1.83 5.4L4.5 7.49a4.77 4.77 0 0 1 4.48-3.3z"/>
                        </svg>
                        Continue with Google
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-3" aria-hidden="true">
                    <div className="flex-1 h-px bg-line" />
                    <span className="text-xs text-slate-500">or with email</span>
                    <div className="flex-1 h-px bg-line" />
                  </div>
                </>
              )}

              {/* 2. Signup-only fields */}
              {mode === "signup" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="full-name" className={labelClass}>Full name</label>
                    <input
                      id="full-name" type="text" value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      placeholder="e.g. Babatunde Adenrele" required autoComplete="name"
                      className={inputClass}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="business-name" className={labelClass}>
                      Business name <span className="text-slate-500 font-normal">(optional)</span>
                    </label>
                    <input
                      id="business-name" type="text" value={businessName}
                      onChange={e => setBusinessName(e.target.value)}
                      placeholder="e.g. Adenrele Studios" autoComplete="organization"
                      aria-describedby="business-name-hint"
                      className={inputClass}
                    />
                    <p id="business-name-hint" className={hintClass}>Leave blank if you&apos;re an individual freelancer</p>
                  </div>
                </>
              )}

              {/* 3. Email */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="email" className={labelClass}>Email address</label>
                <input
                  id="email" type="email" value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com" required autoComplete="email"
                  className={inputClass}
                />
              </div>

              {/* 4. Password */}
              {mode !== "forgot" && (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="password" className={labelClass}>Password</label>
                    {mode === "login" && (
                      <button type="button" onClick={() => switchMode("forgot")} className={`${linkButton} text-xs`}>
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <PasswordInput
                    id="password"
                    value={password}
                    onChange={setPassword}
                    placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
                    minLength={mode === "signup" ? 8 : undefined}
                    required
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  />
                </div>
              )}

              {/* 5. Submit */}
              <button type="submit" disabled={loading} className={`${buttonPrimary} w-full mt-1`}>
                {loading ? (
                  <><PiCircleNotch size={16} className="animate-spin" aria-hidden="true" /> Please wait…</>
                ) : (
                  <>
                    {mode === "signup" ? "Create account" : mode === "login" ? "Sign in" : "Send reset link"}
                    <PiArrowRight size={16} aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            {/* Mode switcher */}
            <p className="text-center text-sm text-slate-500 mt-6">
              {mode === "signup" && <>Already have an account?{" "}<button onClick={() => switchMode("login")} className={linkButton}>Sign in</button></>}
              {mode === "login" && <>Don&apos;t have an account?{" "}<button onClick={() => switchMode("signup")} className={linkButton}>Sign up free</button></>}
              {mode === "forgot" && <>Remember your password?{" "}<button onClick={() => switchMode("login")} className={linkButton}>Sign in</button></>}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthShell>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={
      <AuthShell>
        <AuthStatus icon={<PiCircleNotch size={24} className="animate-spin" />} title="Loading…" />
      </AuthShell>
    }>
      <AuthContent />
    </Suspense>
  );
}
