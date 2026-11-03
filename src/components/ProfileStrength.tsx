"use client";

import { motion } from "framer-motion";
import { PiCheck, PiCheckCircle, PiCircle, PiPlus } from "react-icons/pi";
import { Freelancer } from "@/types";
import { getProfileStrength } from "@/utils/profileStrength";
import { getVocabulary } from "@/constants/vocabulary";
import { buttonPrimary, cardClass, insetClass } from "@/styles/ui";

type Props = {
  freelancer: Freelancer;
  portfolioCount: number;
  /** Jumps to the portfolio card and opens the add-work form. */
  onAddProject: () => void;
};

export default function ProfileStrength({ freelancer, portfolioCount, onAddProject }: Props) {
  const { percent, items, topMissing, isComplete } = getProfileStrength(freelancer, portfolioCount);
  const { work } = getVocabulary(freelancer.category);

  // The bar earns green only at 100%. Below that it's the marigold accent:
  // a green bar at 70% would read as "done" when it isn't.
  const barColor = percent >= 100 ? "bg-brand" : "bg-sun";

  if (isComplete) {
    return (
      <div className={`${cardClass} p-5 mb-6 flex items-center gap-3`}>
        <PiCheckCircle size={32} className="text-brand shrink-0" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-ink">Profile 100% complete</p>
          <p className="text-xs text-slate-500">
            You&apos;ll show up ahead of half-finished profiles. Keep your {work.many} fresh.
          </p>
        </div>
      </div>
    );
  }

  const isPortfolioMissing =
    topMissing?.key === "portfolio" || topMissing?.key === "portfolio_more";

  return (
    <div className={`${cardClass} p-5 sm:p-6 mb-6`}>
      <div className="flex items-end justify-between gap-4 mb-2">
        <div>
          <p className="text-sm font-semibold text-ink">Profile strength</p>
          <p className="text-xs text-slate-500">
            Complete profiles get contacted far more often than empty ones
          </p>
        </div>
        <span className="font-bricolage font-bold text-2xl text-ink leading-none shrink-0">
          {percent}%
        </span>
      </div>

      {/* Bar */}
      <div
        className="h-2 w-full bg-paper border border-line rounded-full overflow-hidden mb-4"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Profile strength"
      >
        <motion.div
          className={`h-full rounded-full ${barColor}`}
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>

      {/* Next step */}
      {topMissing && (
        <div className={`${insetClass} p-4 mb-4 flex flex-col sm:flex-row sm:items-center gap-3`}>
          <div className="flex-1">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.08em] mb-0.5">
              Next step
            </p>
            <p className="text-sm text-ink">
              {topMissing.cta}{" "}
              <span className="text-slate-500">
                (+{topMissing.weight}% → {percent + topMissing.weight}%)
              </span>
            </p>
          </div>
          {isPortfolioMissing && (
            <button type="button" onClick={onAddProject} className={`${buttonPrimary} shrink-0`}>
              <PiPlus size={15} aria-hidden="true" /> Add {work.a}
            </button>
          )}
        </div>
      )}

      {/* Checklist */}
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
        {items.map(item => (
          <li key={item.key} className="flex items-center gap-2">
            {item.done ? (
              <PiCheck size={15} className="text-brand shrink-0" aria-label="Done" />
            ) : (
              <PiCircle size={15} className="text-slate-300 shrink-0" aria-label="Not done" />
            )}
            <span className={`text-xs ${item.done ? "text-slate-400 line-through" : "text-slate-600"}`}>
              {item.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
