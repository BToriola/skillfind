"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PiCircleNotch, PiCoins } from "react-icons/pi";
import toast from "react-hot-toast";
import { PricingValue } from "@/components/PricingFields";
import { inputClass, buttonAi, buttonDark, buttonPrimary, buttonSecondary, hintClass, insetClass } from "@/styles/ui";

type Props = {
  skill: string;
  category: string;
  state: string;
  onApply: (pricing: PricingValue) => void;
};

// One quote from /api/suggest-price. The route picks the two pricing models
// that fit the trade (per item + per event for a caterer, per job + per day
// for an electrician), so the suggester no longer pushes everyone toward
// "hourly" and "per project" regardless of what they do.
type RateOption = {
  rate_type: string;
  label: string;
  min: number;
  max: number | null;
  suffix: string;
};

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export default function AIPriceSuggester({ skill, category, state, onApply }: Props) {
  const [open, setOpen] = useState(false);
  const [experience, setExperience] = useState("");
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<RateOption[]>([]);

  async function handleSuggest() {
    if (!experience.trim()) { toast.error("Please choose your experience level"); return; }
    if (!skill.trim()) { toast.error("Please fill in your skill title first"); return; }

    setLoading(true);
    setOptions([]);

    try {
      const res = await fetch("/api/suggest-price", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skill, category, experience, state }),
      });
      const data = await res.json();
      if (Array.isArray(data.options) && data.options.length) {
        setOptions(data.options);
      } else {
        toast.error(data.error || "Failed to get a suggestion. Try again.");
      }
    } catch {
      toast.error("Something went wrong. Try again.");
    }

    setLoading(false);
  }

  function apply(o: RateOption) {
    onApply({ rate_type: o.rate_type, rate_min: String(o.min), rate_max: o.max != null ? String(o.max) : "" });
    setOpen(false);
    setOptions([]);
  }

  return (
    <div>
      {/* No label here — PricingFields renders "How do you charge?" right
          below this button, and a second label above it just duplicated it. */}
      <div className="flex items-center justify-end mb-1.5">
        <button
          type="button"
          onClick={() => { setOpen(!open); setOptions([]); }}
          aria-expanded={open}
          className={buttonAi}
        >
          <PiCoins size={14} className="text-sun" aria-hidden="true" /> Suggest a rate
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className={`${insetClass} p-4 mb-3 flex flex-col gap-3`}>
              <div>
                <p className="text-sm font-semibold text-ink">What do others charge?</p>
                <p className={hintClass}>A fair market range for your trade and state, to start from.</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="rate-experience" className="text-xs font-medium text-slate-600">Your experience level</label>
                <select
                  id="rate-experience"
                  value={experience}
                  onChange={e => setExperience(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select experience level</option>
                  <option value="beginner (0-1 years)">Beginner (0–1 years)</option>
                  <option value="intermediate (2-4 years)">Intermediate (2–4 years)</option>
                  <option value="experienced (5-7 years)">Experienced (5–7 years)</option>
                  <option value="expert (8+ years)">Expert (8+ years)</option>
                </select>
              </div>

              <AnimatePresence>
                {options.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col gap-2"
                    aria-live="polite"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Suggested rates</p>
                    {options.map((o, i) => (
                      <div key={o.rate_type} className="bg-white border border-line rounded-xl p-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500">{o.label}</p>
                          <p className="text-sm font-bold text-ink">
                            {naira(o.min)}{o.max != null && ` – ${naira(o.max)}`}{o.suffix}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => apply(o)}
                          className={`${i === 0 ? buttonPrimary : buttonSecondary} h-9 px-3 text-xs shrink-0`}
                        >
                          Use this
                        </button>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {options.length === 0 && (
                <button
                  type="button"
                  onClick={handleSuggest}
                  disabled={loading}
                  className={`${buttonDark} w-full h-10`}
                >
                  {loading
                    ? <><PiCircleNotch size={16} className="animate-spin" aria-hidden="true" /> Checking market rates…</>
                    : "Get a suggestion"}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
