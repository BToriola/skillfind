import Link from "next/link";

// The one SkillFind mark. It was hand-built in five places and had drifted:
// some green, some ink, some with a 🇳🇬 flag after the wordmark. A real link
// to "/" rather than a button with router.push, so it opens in a new tab and
// reads as navigation to screen readers.
//
// tone="light" inverts it for dark surfaces (the register page's ink panel).
export default function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <Link
      href="/"
      aria-label="SkillFind home"
      className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
    >
      <span className={`w-8 h-8 font-bricolage font-extrabold text-base rounded-lg flex items-center justify-center ${light ? "bg-paper text-ink" : "bg-ink text-paper"}`}>
        S
      </span>
      <span className={`font-bricolage font-bold text-lg tracking-tight ${light ? "text-paper" : "text-ink"}`}>SkillFind</span>
    </Link>
  );
}
