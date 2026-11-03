"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { saveFreelancer, getUserFreelancerProfile } from "@/utils/storage";
import { supabase } from "@/utils/supabase";
import { PiArrowRight, PiCheckCircle, PiCircleNotch, PiHandWaving } from "react-icons/pi";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import AIBioGenerator from "@/components/AIBioGenerator";
import AIPriceSuggester from "@/components/AIPriceSuggester";
import PricingFields from "@/components/PricingFields";
import AuthShell, { AuthStatus } from "@/components/AuthShell";
import Logo from "@/components/Logo";
import CategoryPicker from "@/components/CategoryPicker";
import { getVocabulary } from "@/constants/vocabulary";

import { NIGERIAN_STATES } from "@/constants";
import { parseNairaAmount, toPricingPayload } from "@/utils/helpers";
import { inputClass, inputErrorClass, buttonPrimary, cardClass, hintClass, labelClass, pageClass } from "@/styles/ui";


// Slides the message in/out rather than having it pop the layout instantly —
// used under every validated field below.
function FieldError({ id, message }: { id: string; message?: string }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.span
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.15 }}
          id={id}
          role="alert"
          className="text-xs text-red-600 overflow-hidden block"
        >
          {message}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isWelcome = searchParams.get("welcome") === "true";
  const { user, loading } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [alreadyListed, setAlreadyListed] = useState(false);
  const [checkingProfile, setCheckingProfile] = useState(true);
  const [form, setForm] = useState({
    name: "", skill: "", category: "", state: "", city: "",
    bio: "", rate_type: "", rate_min: "", rate_max: "", whatsapp: "", portfolio: "",
  });
  const [errors, setErrors] = useState<Partial<typeof form>>({});

  // Redirect if not logged in
  useEffect(() => {
    if (!loading && !user) router.push("/auth");
  }, [user, loading, router]);

  // Check if user already has a profile
  useEffect(() => {
    if (user) {
      // Check if already listed
      getUserFreelancerProfile(user.id).then(profile => {
        if (profile) { setAlreadyListed(true); setCheckingProfile(false); return; }
        setCheckingProfile(false);
      });

      // Prefill name from profile
      supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .single()
        .then(({ data }) => {
          if (data?.full_name) {
            setForm(prev => ({ ...prev, name: data.full_name }));
          }
        });
    }
  }, [user]);

  function validate() {
    const e: Partial<typeof form> = {};
    if (!form.name.trim()) e.name = "Required";
    if (!form.skill.trim()) e.skill = "Required";
    if (!form.category) e.category = "Required";
    if (!form.state) e.state = "Required";
    if (!form.city.trim()) e.city = "Required";
    if (!form.whatsapp.trim()) e.whatsapp = "Required";
    // A priced type with no amount would be rejected by the DB's
    // freelancers_rate_coherent check, so catch it here with a real message.
    if (form.rate_type && form.rate_type !== "negotiable") {
      const min = parseNairaAmount(form.rate_min);
      const max = parseNairaAmount(form.rate_max);
      if (min == null) e.rate_min = "Enter an amount, or choose Negotiable";
      else if (max != null && max <= min) e.rate_min = "\u201cTo\u201d must be higher than \u201cFrom\u201d";
    }
    return e;
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }
    if (!user) return;

    setSaving(true);

    const { rate_type, rate_min, rate_max, ...rest } = form;
    const result = await saveFreelancer({
      ...rest,
      ...toPricingPayload({ rate_type, rate_min, rate_max }),
      user_id: user.id,
    });

    if (!result) {
      toast.error("Something went wrong. Please try again.");
      setSaving(false);
      return;
    }

    setSubmitted(true);
    // Straight into the portfolio, not the directory. Registration collects
    // everything except work samples, and a freelancer sent to "/" here has
    // no reason to ever open /profile — which is the only place the portfolio
    // uploader exists. ?new=true scrolls to it and opens the form for them.
    setTimeout(() => router.push("/profile?new=true"), 1600);
  }

  if (loading || checkingProfile) {
    return (
      <AuthShell>
        <AuthStatus icon={<PiCircleNotch size={24} className="animate-spin" />} title="Loading…" />
      </AuthShell>
    );
  }

  if (!user) return null;

  if (alreadyListed) {
    return (
      <AuthShell>
        <AuthStatus icon={<PiHandWaving size={26} />} title="You're already listed">
          <p className="text-sm text-slate-500 mb-6">You already have a profile on SkillFind.</p>
        </AuthStatus>
        <button onClick={() => router.push("/")} className={`${buttonPrimary} w-full`}>
          View the directory <PiArrowRight size={16} aria-hidden="true" />
        </button>
      </AuthShell>
    );
  }

  if (submitted) {
    return (
      <AuthShell>
        <AuthStatus icon={<PiCheckCircle size={26} className="text-brand" />} title="Profile created">
          <p className="text-sm text-slate-500">
            One last step — let&apos;s add your first project. It&apos;s what makes clients choose you.
          </p>
        </AuthStatus>
      </AuthShell>
    );
  }

  // Props for a validated field: red border, and the error wired to the
  // input so a screen reader reads it out when the field is focused.
  // Every placeholder below is worded for the trade picked at the top.
  const vocab = getVocabulary(form.category);

  const field = (name: keyof typeof errors) => ({
    id: name,
    "aria-invalid": !!errors[name] || undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
    className: errors[name] ? inputErrorClass : inputClass,
  });

  return (
    <div className={`${pageClass} flex flex-col lg:flex-row`}>

      {/* Left panel — ink, the same dark used for the homepage banners, with
          the marigold stroke under the second line echoing the homepage
          headline. Sticky on desktop so the pitch stays beside a long form. */}
      <aside className="lg:w-96 lg:min-w-96 bg-ink text-paper px-8 sm:px-10 py-8 lg:py-12 flex flex-col gap-10 lg:justify-between lg:sticky lg:top-0 lg:h-screen">
        <Logo tone="light" />
        <div>
          <h1 className="font-bricolage text-4xl font-extrabold leading-[1.08] tracking-tight mb-4">
            Your skills.<br />
            <span className="brush-underline">Nigeria&apos;s stage.</span>
          </h1>
          <p className="text-paper/60 text-sm leading-relaxed">
            Clients search by skill and area, find your profile, and message you
            directly on WhatsApp. No bidding, no middleman.
          </p>
        </div>
        {/* Was "2,400+ Freelancers" — a hardcoded figure about 90x the real
            count, shown one click away from a homepage that states the true
            number. Replaced with claims that are true for every listing. */}
        <dl className="hidden sm:grid grid-cols-3 gap-4">
          {[
            { value: "₦0", label: "Commission" },
            { value: "36", label: "States + FCT" },
            { value: "Free", label: "Always" },
          ].map(s => (
            <div key={s.label} className="border-l border-paper/15 pl-3 flex flex-col-reverse">
              <dt className="text-paper/50 text-xs mt-0.5">{s.label}</dt>
              <dd className="font-bricolage font-bold text-xl text-paper">{s.value}</dd>
            </div>
          ))}
        </dl>
      </aside>

      {/* Form */}
      <main className="flex-1 px-5 sm:px-8 py-10 flex justify-center">
        <div className="w-full max-w-xl">
          <div className="mb-8">
            <h2 className="font-bricolage text-2xl font-bold text-ink tracking-tight mb-1">Create your profile</h2>
            <p className="text-sm text-slate-500">Takes about 2 minutes</p>
          </div>

          {isWelcome && (
            <div className={`${cardClass} border-l-4 border-l-sun p-4 mb-6`}>
              <p className="text-sm font-semibold text-ink mb-0.5">
                You&apos;re one step away from being found
              </p>
              <p className="text-sm text-slate-600">
                Fill in your details below. Once you&apos;re done, clients across Nigeria can find you and contact you directly.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className={`${cardClass} p-6 sm:p-8 flex flex-col gap-5`}>
            <div>
              <CategoryPicker
                value={form.category}
                onChange={c => { setForm({ ...form, category: c }); setErrors({ ...errors, category: "" }); }}
                errorId={errors.category ? "category-error" : undefined}
                invalid={!!errors.category}
              />
              <FieldError id="category-error" message={errors.category && "Pick what you do"} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="name" className={labelClass}>Full name</label>
                <input name="name" value={form.name} onChange={handleChange} placeholder="e.g. Chidi Okeke" autoComplete="name" {...field("name")} />
                <FieldError id="name-error" message={errors.name} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="skill" className={labelClass}>Skill title</label>
                <input
                  name="skill"
                  value={form.skill}
                  onChange={handleChange}
                  maxLength={60}
                  placeholder={vocab.skillPlaceholder}
                  {...field("skill")}
                />
                <p className={hintClass}>One short title — save the details for your bio below</p>
                <FieldError id="skill-error" message={errors.skill} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="state" className={labelClass}>State</label>
                <select name="state" value={form.state} onChange={handleChange} {...field("state")}>
                  <option value="">Select state</option>
                  {NIGERIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <FieldError id="state-error" message={errors.state} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="city" className={labelClass}>City / area</label>
                <input
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="e.g. Bodija, Ibadan"
                  {...field("city")}
                />
                <p className={hintClass}>Helps clients nearby find and choose you first</p>
                <FieldError id="city-error" message={errors.city} />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <AIBioGenerator
                name={form.name}
                skill={form.skill}
                state={form.state}
                category={form.category}
                onGenerated={(bio) => setForm({ ...form, bio })}
              />
              <textarea
                name="bio"
                value={form.bio}
                onChange={handleChange}
                rows={3}
                placeholder={vocab.bioPlaceholder}
                {...field("bio")}
              />
              <FieldError id="bio-error" message={errors.bio} />
            </div>

            <div className="flex flex-col gap-1.5">
              <AIPriceSuggester
                skill={form.skill}
                category={form.category}
                state={form.state}
                onApply={(pricing) => setForm({ ...form, ...pricing })}
              />
              <PricingFields
                value={{ rate_type: form.rate_type, rate_min: form.rate_min, rate_max: form.rate_max }}
                onChange={(next) => setForm({ ...form, ...next })}
                inputClass={inputClass}
                error={errors.rate_min}
                category={form.category}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="whatsapp" className={labelClass}>WhatsApp number</label>
              <input name="whatsapp" value={form.whatsapp} onChange={handleChange} placeholder="e.g. 08012345678" inputMode="tel" autoComplete="tel" {...field("whatsapp")} />
              <FieldError id="whatsapp-error" message={errors.whatsapp} />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="portfolio" className={labelClass}>
                Website <span className="text-slate-500 font-normal">(optional)</span>
              </label>
              <input id="portfolio" name="portfolio" value={form.portfolio} onChange={handleChange} placeholder="https://yourwebsite.com" inputMode="url" className={inputClass} />
              <p className={hintClass}>You&apos;ll add photos of your work on the next screen</p>
            </div>

            <button type="submit" disabled={saving} className={`${buttonPrimary} w-full h-12 mt-2`}>
              {saving
                ? <><PiCircleNotch size={16} className="animate-spin" aria-hidden="true" /> Saving…</>
                : <>Create my profile <PiArrowRight size={16} aria-hidden="true" /></>}
            </button>

            <p className="text-center text-xs text-slate-500">
              By joining, you agree to our Terms of Service and Privacy Policy.
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={
      <AuthShell>
        <AuthStatus icon={<PiCircleNotch size={24} className="animate-spin" />} title="Loading…" />
      </AuthShell>
    }>
      <RegisterContent />
    </Suspense>
  );
}
