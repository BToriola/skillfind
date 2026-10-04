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

// The route's prompt (src/app/api/suggest-price/route.ts) asks for exactly
// these two labeled lines. Pulling numbers out of each separately — rather
// than always grabbing the hourly one — is what stops the suggester from
// nudging every freelancer toward an hourly rate regardless of what they do.
function parseAmounts(line: string | undefined): { min: string; max: string } | null {
  if (!line) return null;
  const nums = line.match(/[\d,]+/g)?.map(n => parseInt(n.replace(/,/g, ""), 10)) ?? [];
  if (nums.length === 0) return null;
  const max = nums.length > 1 && nums[1] > nums[0] ? nums[1] : null;
  return { min: String(nums[0]), max: max != null ? String(max) : "" };
}

export default function AIPriceSuggester({ skill, category, state, onApply }: Props) {
  const [open, setOpen] = useState(false);
  const [experience, setExperience] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState("");

  async function handleSuggest() {
    if (!experience.trim()) { toast.error("Please enter your experience level"); return; }
    if (!skill.trim()) { toast.error("Please fill in your skill title first"); return; }

    setLoading(true);
    setSuggestion("");

    try {
      const res = await fetch("/api/suggest-price", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skill, category, experience, state }),
      });
      const data = await res.json();
      if (data.suggestion) {
        setSuggestion(data.suggestion);
      } else {
        toast.error(data.error || "Failed to get suggestion. Try again.");
      }
    } catch {
      toast.error("Something went wrong. Try again.");
    }

    setLoading(false);
  }


  return (
    <div>
      {/* No label here — PricingFields renders "How do you charge?" right
          below this button, and a second label above it just duplicated it. */}
      <div className="flex items-center justify-end mb-1.5">
        <button
          type="button"
          onClick={() => { setOpen(!open); setSuggestion(""); }}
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
                <p className={hintClass}>A fair market range for your skill and state, to start from.</p>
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

              {/* Suggestion result */}
              <AnimatePresence>
                {suggestion && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="bg-white border border-line rounded-xl p-4"
                    aria-live="polite"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-2">Suggested rate</p>
                    <p className="text-sm text-ink leading-relaxed whitespace-pre-line">{suggestion}</p>
                    {(() => {
                      const lines = suggestion.split("\n").filter(l => l.trim());
                      const hourly = parseAmounts(lines.find(l => /hourly/i.test(l)));
                      const project = parseAmounts(lines.find(l => /per\s*project/i.test(l)));
                      return (
                        <div className="mt-3 flex gap-2">
                          {hourly && (
                            <button
                              type="button"
                              onClick={() => {
                                onApply({ rate_type: "hourly", rate_min: hourly.min, rate_max: hourly.max });
                                setOpen(false);
                                setSuggestion("");
                              }}
                              className={`${buttonPrimary} flex-1 h-9 px-3 text-xs`}
                            >
                              Use hourly
                            </button>
                          )}
                          {project && (
                            <button
                              type="button"
                              onClick={() => {
                                onApply({ rate_type: "project", rate_min: project.min, rate_max: project.max });
                                setOpen(false);
                                setSuggestion("");
                              }}
                              className={`${buttonSecondary} flex-1 h-9 px-3 text-xs`}
                            >
                              Use per project
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </motion.div>
                )}
              </AnimatePresence>

              {!suggestion && (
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
