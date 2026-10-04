"use client";
import Link from "next/link";
import { Freelancer } from "@/types";
import { getInitials, formatPricing, getCategoryColor, formatLocation } from "@/utils/helpers";
import { PiArrowUpRight, PiFolders, PiMapPin, PiSealCheckFill } from "react-icons/pi";
import CategoryIcon from "@/components/CategoryIcon";

// Job first, person second. A client scanning the grid is looking for "who
// does logos" before "who is Chidi", so the skill leads and the name sits
// lower down as the answer to it.
//
// Flat on purpose: hover darkens the border and nudges the arrow. No drop
// shadow and no lift — those read as generic template chrome, and a lifted
// card in a dense grid overlaps its neighbours' borders.
const cardClass =
  "group h-full w-full text-left bg-white border border-line hover:border-ink rounded-2xl p-5 flex flex-col cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export default function FreelancerCard({ freelancer, onClick }: { freelancer: Freelancer; onClick: () => void }) {
  const { bg, text } = getCategoryColor(freelancer.category);

  const hasLocation = !!freelancer.state?.trim();
  const hasBio = !!freelancer.bio?.trim();
  const projectCount = freelancer.portfolio_count ?? 0;

  const body = (
    <>
      {/* Eyebrow: category, tinted only on the glyph so the grid stays calm
          instead of turning into a row of rainbow pills. */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className="flex items-center gap-1.5 min-w-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
          <CategoryIcon category={freelancer.category} size={15} className={`${text} shrink-0`} />
          <span className="truncate">{freelancer.category}</span>
        </span>
        {freelancer.is_verified && (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-blue-700 shrink-0">
            <PiSealCheckFill size={15} aria-hidden="true" /> Verified
          </span>
        )}
      </div>

      <h3 className="font-bricolage font-bold text-[19px] text-ink leading-snug tracking-tight line-clamp-2">
        {freelancer.skill}
      </h3>

      <p className={`mt-2 text-sm leading-relaxed line-clamp-2 flex-1 ${hasBio ? "text-slate-500" : "text-slate-300 italic"}`}>
        {hasBio ? freelancer.bio : "No bio added yet"}
      </p>

      {/* Person */}
      <div className="flex items-center gap-3 mt-5">
        {freelancer.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={freelancer.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover shrink-0" />
        ) : (
          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${bg} ${text}`}>
            {getInitials(freelancer.name)}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink truncate">{freelancer.name}</p>
          {hasLocation && (
            <p className="text-xs text-slate-500 flex items-center gap-1 min-w-0">
              <PiMapPin size={12} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{formatLocation(freelancer.city, freelancer.state)}</span>
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-3 pt-4 mt-4 border-t border-line">
        <span className="text-sm font-bold text-brand truncate">
          {formatPricing(freelancer.rate_type, freelancer.rate_min, freelancer.rate_max, freelancer.rate)}
        </span>
        <span className="flex items-center gap-3 shrink-0 text-xs text-slate-500">
          {projectCount > 0 && (
            <span className="flex items-center gap-1" aria-label={`${projectCount} project${projectCount === 1 ? "" : "s"} in portfolio`}>
              <PiFolders size={14} aria-hidden="true" />
              {projectCount} {projectCount === 1 ? "project" : "projects"}
            </span>
          )}
          <PiArrowUpRight
            size={16}
            aria-hidden="true"
            className="text-slate-400 group-hover:text-ink group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition"
          />
        </span>
      </div>
    </>
  );

  // A real link whenever there's a page to go to, so clients can open
  // several profiles in tabs and compare. Legacy rows with no slug fall back
  // to the modal, as before, via a keyboard-operable div.
  if (freelancer.slug) {
    return (
      <Link href={`/freelancer/${freelancer.slug}`} className={cardClass}>
        {body}
      </Link>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); }
      }}
      className={cardClass}
    >
      {body}
    </div>
  );
}
