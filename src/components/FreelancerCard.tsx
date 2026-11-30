"use client";
import Link from "next/link";
import { Freelancer } from "@/types";
import { getInitials, formatPricing, getCategoryColor, formatLocation } from "@/utils/helpers";
import { PiArrowUpRight, PiCheck, PiFolders, PiMapPin, PiSealCheckFill } from "react-icons/pi";
import CategoryIcon from "@/components/CategoryIcon";
import { workCount } from "@/constants/vocabulary";

// Job first, person second. A client scanning the grid is looking for "who
// does logos" before "who is Chidi", so the skill leads and the name sits
// lower down as the answer to it.
//
// Flat on purpose: hover darkens the border and nudges the arrow. No drop
// shadow and no lift — those read as generic template chrome, and a lifted
// card in a dense grid overlaps its neighbours' borders.
function profileHref(slug: string, job?: string, searchId?: string) {
  const params = new URLSearchParams();
  if (job) params.set("job", job);
  if (job && searchId) params.set("sid", searchId);
  const qs = params.toString();
  return `/freelancer/${slug}${qs ? `?${qs}` : ""}`;
}

const cardClass =
  "group h-full w-full text-left bg-white border border-line hover:border-ink rounded-2xl p-5 flex flex-col cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

type Props = {
  freelancer: Freelancer;
  onClick: () => void;
  /** Why this listing came up for the current search. Only passed while a
   *  search or filter is active — browsing the whole grid has no "why". */
  reasons?: string[];
  /** The request as the client typed it. Carried to the profile as ?job= so
   *  the WhatsApp message there opens with the brief already written. */
  job?: string;
  /** The current search's id, so a WhatsApp tap on the profile counts against it. */
  searchId?: string;
};

export default function FreelancerCard({ freelancer, onClick, reasons, job, searchId }: Props) {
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

      {/* Why this match — sits directly under the skill, where the eye lands
          after reading what they do. The bio drops to one line to make room,
          so a searched grid stays as compact as a browsed one. */}
      {reasons && reasons.length > 0 && (
        <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-brand-deep">
          <PiCheck size={13} className="shrink-0" aria-hidden="true" />
          <span className="sr-only">Why this match: </span>
          {reasons.map((r, i) => (
            <span key={r} className="flex items-center gap-2">
              {i > 0 && <span className="text-slate-300" aria-hidden="true">·</span>}
              {r}
            </span>
          ))}
        </p>
      )}

      <p className={`mt-2 text-sm leading-relaxed flex-1 ${reasons?.length ? "line-clamp-1" : "line-clamp-2"} ${hasBio ? "text-slate-500" : "text-slate-300 italic"}`}>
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
          {formatPricing(freelancer.rate_type, freelancer.rate_min, freelancer.rate_max, freelancer.rate, freelancer.category)}
        </span>
        <span className="flex items-center gap-3 shrink-0 text-xs text-slate-500">
          {projectCount > 0 && (
            <span className="flex items-center gap-1" aria-label={`${workCount(freelancer.category, projectCount)} on their profile`}>
              <PiFolders size={14} aria-hidden="true" />
              {workCount(freelancer.category, projectCount)}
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
      <Link href={profileHref(freelancer.slug, job, searchId)} className={cardClass}>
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
