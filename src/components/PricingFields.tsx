"use client";

import { AnimatePresence, motion } from "framer-motion";
import { RATE_TYPES } from "@/constants";
import { rateLabel } from "@/constants/vocabulary";

export type PricingValue = {
  rate_type: string;
  rate_min: string;
  rate_max: string;
};

type Props = {
  value: PricingValue;
  onChange: (next: PricingValue) => void;
  inputClass: string;
  /** Optional error message shown under the amount row. */
  error?: string;
  /** Words the options in the trade's terms — "Per event (catering)"
   *  rather than "Per project". The stored values don't change. */
  category?: string;
};

/**
 * Pricing model + amount, shared by the register and profile forms.
 *
 * Choosing "Negotiable" collapses the amount inputs entirely rather than
 * greying them out — for a plumber or electrician who can't quote before
 * seeing the job, that path is one tap and *fewer* fields than before,
 * which is what keeps this from adding friction for the trades.
 */
export default function PricingFields({ value, onChange, inputClass, error, category }: Props) {
  const isNegotiable = value.rate_type === "negotiable";
  const showAmounts = !!value.rate_type && !isNegotiable;

  function set(patch: Partial<PricingValue>) {
    onChange({ ...value, ...patch });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="rate_type" className="text-sm font-medium text-ink">
          How do you charge? <span className="text-slate-500 font-normal">(Optional)</span>
        </label>
        <select
          id="rate_type"
          name="rate_type"
          value={value.rate_type}
          onChange={e =>
            // Clearing the amounts when switching to Negotiable keeps the
            // form in step with the DB's freelancers_rate_coherent check,
            // which rejects a negotiable row that still carries figures.
            e.target.value === "negotiable"
              ? set({ rate_type: e.target.value, rate_min: "", rate_max: "" })
              : set({ rate_type: e.target.value })
          }
          className={inputClass}
        >
          <option value="">Select pricing</option>
          {RATE_TYPES.map(t => (
            <option key={t.value} value={t.value}>{rateLabel(category, t.value)}</option>
          ))}
        </select>
      </div>

      <AnimatePresence initial={false}>
        {showAmounts && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="rate_min" className="text-xs font-medium text-slate-600">From (₦)</label>
                <input
                  id="rate_min"
                  name="rate_min"
                  value={value.rate_min}
                  onChange={e => set({ rate_min: e.target.value })}
                  inputMode="numeric"
                  placeholder="15,000"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="rate_max" className="text-xs font-medium text-slate-600">
                  To (₦) <span className="text-slate-500 font-normal">optional</span>
                </label>
                <input
                  id="rate_max"
                  name="rate_max"
                  value={value.rate_max}
                  onChange={e => set({ rate_max: e.target.value })}
                  inputMode="numeric"
                  placeholder="30,000"
                  className={inputClass}
                />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Leave &ldquo;To&rdquo; blank if you charge a single flat rate
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isNegotiable && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="text-xs text-slate-500 overflow-hidden"
          >
            Your listing will show <span className="font-semibold text-ink">Negotiable</span> —
            clients will message you for a quote.
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {error && (
          <motion.span
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.15 }}
            className="text-xs text-red-600 overflow-hidden block"
          >
            {error}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
