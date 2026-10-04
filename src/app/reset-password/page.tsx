"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase";
import { PiCheckCircle, PiCircleNotch } from "react-icons/pi";
import toast from "react-hot-toast";
import AuthShell, { AuthStatus } from "@/components/AuthShell";
import PasswordInput from "@/components/PasswordInput";
import { buttonPrimary, labelClass } from "@/styles/ui";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);


  useEffect(() => {
    // Listen for the PASSWORD_RECOVERY event from Supabase
    // This fires when the user lands on this page via the reset email link
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) {
        setSessionReady(true);
      }
    });

    // Also check if there's already an active session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setSessionReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) { toast.error("Passwords do not match"); return; }
    if (password.length < 8) { toast.error("Password must be at least 8 characters"); return; }

    setLoading(true);

    const { error } = await supabase.auth.updateUser({ password });

    if (error) { toast.error(error.message); setLoading(false); return; }

    setDone(true);
    setTimeout(() => router.push("/"), 2000);
  }

  return (
    <AuthShell>
      {done ? (
        <AuthStatus icon={<PiCheckCircle size={26} className="text-brand" />} title="Password updated">
          <p className="text-sm text-slate-500">Taking you to the homepage…</p>
        </AuthStatus>

      /* Waiting for session from email link */
      ) : !sessionReady ? (
        <AuthStatus icon={<PiCircleNotch size={24} className="animate-spin" />} title="Verifying your link…">
          <p className="text-sm text-slate-500 mb-5">This only takes a second.</p>
          <p className="text-xs text-slate-500">
            If nothing happens, your link may have expired.{" "}
            <button
              onClick={() => router.push("/auth?mode=forgot")}
              className="font-semibold text-brand hover:text-brand-deep bg-transparent border-none cursor-pointer p-0"
            >
              Request a new one
            </button>
          </p>
        </AuthStatus>

      /* Ready — show the form */
      ) : (
        <>
          <h1 className="font-bricolage text-2xl font-bold text-ink tracking-tight mb-1">Set a new password</h1>
          <p className="text-sm text-slate-500 mb-8">Choose a strong password for your SkillFind account</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="new-password" className={labelClass}>New password</label>
              <PasswordInput
                id="new-password"
                value={password}
                onChange={setPassword}
                placeholder="At least 8 characters"
                required
                autoComplete="new-password"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="confirm-password" className={labelClass}>Confirm password</label>
              <PasswordInput
                id="confirm-password"
                value={confirm}
                onChange={setConfirm}
                placeholder="Repeat your new password"
                required
                autoComplete="new-password"
              />
            </div>

            <button type="submit" disabled={loading} className={`${buttonPrimary} w-full mt-1`}>
              {loading ? <><PiCircleNotch size={16} className="animate-spin" aria-hidden="true" /> Updating password…</> : "Update password"}
            </button>
          </form>
        </>
      )}
    </AuthShell>
  );
}
