// Shared class strings for SkillFind's UI. The colour tokens they use (ink,
// paper, line, brand, brand-deep, sun) are defined once in app/globals.css.
//
// Why this file exists: the same input class was copy-pasted into nine files
// and had already started to drift (some copies lacked resize-none, one lacked
// the placeholder colour). Restyling a form field meant nine edits, and
// missing one left a page quietly off-brand. Import from here instead of
// redefining a style locally.
//
// The visual rule throughout is the homepage's: flat. Focus is shown with an
// ink border plus a 1px outline, never a glow ring. Tailwind's ring-* is a
// box-shadow, which is why none of the classes below use it.

// ── Form fields ──────────────────────────────────────────────────────────────

// appearance-none strips native select/date chrome; resize-none keeps
// textareas from being dragged out of the layout. Both are harmless on a
// plain <input>, which is what lets one class serve every field.
const fieldBase =
  "w-full px-3.5 py-2.5 text-sm text-ink bg-white border rounded-xl outline-none placeholder:text-slate-400 transition-colors appearance-none resize-none disabled:bg-paper disabled:text-slate-400 disabled:cursor-not-allowed";

// The outline sits outside the 1px border, giving a 2px ink edge on focus —
// clearly visible for keyboard users without any shadow.
//
// focus:outline-solid is load-bearing. In Tailwind v4, outline-none (in the
// base) sets --tw-outline-style to none, and focus:outline-1 reads that
// variable — so without it the outline gets its width and colour but stays
// invisible, and keyboard users lose the focus indicator entirely.
export const inputClass =
  `${fieldBase} border-line hover:border-slate-300 focus:border-ink focus:outline-1 focus:outline-solid focus:outline-ink`;

export const inputErrorClass =
  `${fieldBase} border-red-500 focus:border-red-600 focus:outline-1 focus:outline-solid focus:outline-red-600`;

export const labelClass = "text-sm font-medium text-ink";

/** Helper line under a field, e.g. "Helps clients nearby find you first". */
export const hintClass = "text-xs text-slate-500";

export const fieldErrorClass = "text-xs text-red-600";

// ── Buttons ──────────────────────────────────────────────────────────────────

const buttonBase =
  "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** The main action on a screen: Save, Create profile, Find matches. One per view. */
export const buttonPrimary = `${buttonBase} bg-brand hover:bg-brand-deep text-white border-none`;

/** Strong but secondary: Join free, Show everyone. */
export const buttonDark = `${buttonBase} bg-ink hover:bg-brand-deep text-paper border-none`;

/** Cancel, Back, Copy link — sits beside a primary without competing with it. */
export const buttonSecondary = `${buttonBase} bg-white border border-line hover:border-ink text-ink`;

/** Text-only actions in toolbars and headers. */
export const buttonGhost =
  "inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-ink bg-transparent border-none cursor-pointer transition-colors p-0 disabled:opacity-50 disabled:cursor-not-allowed";

/** Destructive actions: Delete profile, Reject. */
export const buttonDanger = `${buttonBase} bg-white border border-red-200 hover:bg-red-50 text-red-700`;

// AI helpers ("Write with AI", "Suggest a price"). Deliberately not purple:
// purple-for-AI is the generic look the homepage moved away from. Brand-neutral
// outline button; callers pair it with an icon tinted text-sun.
export const buttonAi =
  "inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white border border-line hover:border-ink text-xs font-semibold text-ink cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

// ── Surfaces ─────────────────────────────────────────────────────────────────

/** Page background. Every page should start here, not bg-gray-50. */
export const pageClass = "min-h-screen bg-paper text-ink";

/** White panel on paper: forms, profile sections, modals' inner card. */
export const cardClass = "bg-white border border-line rounded-2xl";

/** Recessed area inside a card: an expanded form, a tip, a read-only value. */
export const insetClass = "bg-paper border border-line rounded-xl";
