"use client";

import { useState } from "react";
import { PiEye, PiEyeSlash } from "react-icons/pi";
import { inputClass } from "@/styles/ui";

type Props = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minLength?: number;
  required?: boolean;
  /** "current-password" on sign-in, "new-password" on sign-up and reset —
   *  tells password managers whether to fill or to offer a generated one. */
  autoComplete: "current-password" | "new-password";
};

// One password field with a show/hide toggle. It existed three times (sign
// in, and twice on reset) with two bugs in every copy: the toggle had no
// accessible name, so a screen reader announced just "button", and the input
// had no right padding, so a long password ran underneath the eye icon.
export default function PasswordInput({ id, value, onChange, placeholder, minLength, required, autoComplete }: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        minLength={minLength}
        required={required}
        autoComplete={autoComplete}
        className={`${inputClass} pr-11`}
      />
      <button
        type="button"
        onClick={() => setVisible(v => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:text-ink bg-transparent border-none cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-brand"
      >
        {visible ? <PiEyeSlash size={18} /> : <PiEye size={18} />}
      </button>
    </div>
  );
}
