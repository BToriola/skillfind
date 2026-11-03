"use client";

import { CATEGORIES } from "@/constants";
import { getVocabulary } from "@/constants/vocabulary";
import CategoryIcon from "@/components/CategoryIcon";

type Props = {
  value: string;
  onChange: (category: string) => void;
  /** Error element's id, read out when the group is focused. */
  errorId?: string;
  invalid?: boolean;
};

// "What do you do?" as tiles rather than a dropdown. It's the first question
// on signup because the answer decides the wording of everything after it,
// and a baker scanning icons with "Cakes, small chops, catering…" underneath
// finds themselves faster than in a closed list of category names.
//
// Real radio inputs, visually hidden: the browser supplies the group
// semantics, arrow-key movement and form behaviour for free.
export default function CategoryPicker({ value, onChange, errorId, invalid }: Props) {
  return (
    <fieldset aria-describedby={errorId} aria-invalid={invalid || undefined}>
      <legend className="font-bricolage font-bold text-lg text-ink mb-1">What do you do?</legend>
      <p className="text-xs text-slate-500 mb-3">
        Pick the closest match — you can change it later. We&apos;ll use your trade&apos;s own words from here on.
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {CATEGORIES.map(c => {
          const selected = value === c;
          return (
            <label
              key={c}
              className={`relative flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
                selected ? "bg-ink border-ink text-paper" : `bg-white hover:border-ink ${invalid ? "border-red-300" : "border-line"}`
              }`}
            >
              <input
                type="radio"
                name="category"
                value={c}
                checked={selected}
                onChange={() => onChange(c)}
                className="sr-only"
              />
              <CategoryIcon category={c} size={20} className={`shrink-0 mt-0.5 ${selected ? "text-sun" : "text-ink"}`} />
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-tight">
                  {c === "Other" ? "Something else" : c}
                </span>
                <span className={`text-[11px] leading-snug mt-0.5 line-clamp-2 ${selected ? "text-paper/70" : "text-slate-500"}`}>
                  {getVocabulary(c).examples}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
