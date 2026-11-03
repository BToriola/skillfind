"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PiCircleNotch, PiPencilSimpleLine } from "react-icons/pi";
import toast from "react-hot-toast";
import { inputClass, buttonAi, buttonDark, hintClass, insetClass, labelClass } from "@/styles/ui";
import { getVocabulary } from "@/constants/vocabulary";

type Props = {
  name: string;
  skill: string;
  state: string;
  /** Words the "top strength" example in the trade's terms. */
  category?: string;
  onGenerated: (bio: string) => void;
};

export default function AIBioGenerator({ name, skill, state, category, onGenerated }: Props) {
  const [open, setOpen] = useState(false);
  const [experience, setExperience] = useState("");
  const [strength, setStrength] = useState("");
  const [loading, setLoading] = useState(false);


  async function handleGenerate() {
    if (!experience.trim() || !strength.trim()) {
      toast.error("Please fill in both fields");
      return;
    }
    if (!name.trim() || !skill.trim()) {
      toast.error("Please fill in your name and skill title first");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/generate-bio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, skill, experience, strength, state }),
      });
      const data = await res.json();
      if (data.bio) {
        onGenerated(data.bio);
        setOpen(false);
        setExperience("");
        setStrength("");
      } else {
        toast.error(data.error || "Failed to generate bio. Try again.");
      }
    } catch {
      toast.error("Something went wrong. Try again.");
    }

    setLoading(false);
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-1.5">
        {/* htmlFor="bio": the textarea this labels lives in the parent form
            and carries id="bio" there. */}
        <label htmlFor="bio" className={labelClass}>
          Professional bio <span className="text-slate-500 font-normal">(optional)</span>
        </label>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className={buttonAi}
        >
          <PiPencilSimpleLine size={14} className="text-sun" aria-hidden="true" /> Write with AI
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
                <p className="text-sm font-semibold text-ink">Answer two quick questions</p>
                <p className={hintClass}>We&apos;ll draft a short bio you can edit before saving.</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="bio-experience" className="text-xs font-medium text-slate-600">Years of experience</label>
                <input
                  id="bio-experience"
                  value={experience}
                  onChange={e => setExperience(e.target.value)}
                  placeholder="e.g. 3 years, 5+ years"
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="bio-strength" className="text-xs font-medium text-slate-600">Your top strength or speciality</label>
                <input
                  id="bio-strength"
                  value={strength}
                  onChange={e => setStrength(e.target.value)}
                  placeholder={getVocabulary(category).strengthPlaceholder}
                  className={inputClass}
                />
              </div>

              <button
                type="button"
                onClick={handleGenerate}
                disabled={loading}
                className={`${buttonDark} w-full h-10`}
              >
                {loading
                  ? <><PiCircleNotch size={16} className="animate-spin" aria-hidden="true" /> Writing your bio…</>
                  : "Write my bio"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
