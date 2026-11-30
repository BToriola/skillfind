"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useAdmin } from "@/hooks/useAdmin";
import { signOut } from "@/utils/auth";
import { getFreelancers, getUserFreelancerProfile, getPortfolioCount } from "@/utils/storage";
import { supabase } from "@/utils/supabase";
import { newSearchId } from "@/utils/contactTracking";
import { ALL_CATEGORIES, ALL_STATES, matchFreelancers, MatchQuery } from "@/utils/matching";
import { Freelancer } from "@/types";
import { getProfileStrength, ProfileStrength } from "@/utils/profileStrength";
import { CATEGORIES, NIGERIAN_STATES } from "@/constants";
import FreelancerCard from "@/components/FreelancerCard";
import ProfileModal from "@/components/ProfileModal";
import CategoryIcon from "@/components/CategoryIcon";
import Logo from "@/components/Logo";
import {
  PiArrowRight,
  PiCaretDown,
  PiCircleNotch,
  PiInfo,
  PiList,
  PiMagnifyingGlass,
  PiMapPin,
  PiPlus,
  PiSignOut,
  PiSquaresFour,
  PiUserCircleDashed,
  PiX,
} from "react-icons/pi";
import { motion, AnimatePresence } from "framer-motion";


// Real requests in the words clients actually use. Clicking one runs it, so
// they double as a demo of what the search understands — a place, a trade,
// an occasion — without a line of explanatory copy.
const EXAMPLE_QUERIES = [
  "Tailor in Ibadan for aso-ebi",
  "Fix my generator in Lekki",
  "Logo for my restaurant",
  "Wedding photographer in Enugu",
  "Maths tutor in Abuja",
];

// Records what was asked and how well the directory answered (007). Fire
// and forget: a failed insert (a network blip, say) must never get in the
// way of the search itself.
//
// search_id links this search to any WhatsApp taps it leads to (009).
function logSearch(query: string, keywords: string[], q: MatchQuery, result: { total: number; strong: number }, source: "ai" | "fallback", searchId: string | null) {
  supabase.from("search_requests").insert({
    query: query.slice(0, 300),
    keywords: keywords.slice(0, 10),
    category: q.category !== ALL_CATEGORIES ? q.category : (q.hintCategory ?? null),
    state: q.state === ALL_STATES ? null : q.state,
    result_count: result.total,
    strong_count: result.strong,
    source,
    search_id: searchId,
  }).then(({ error }) => { if (error) console.warn("search log skipped:", error.message); });
}

export default function HomeClient() {
  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const router = useRouter();
  const [freelancers, setFreelancers] = useState<Freelancer[]>([]);
  const [loadingFreelancers, setLoadingFreelancers] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [state, setState] = useState(ALL_STATES);
  const [selected, setSelected] = useState<Freelancer | null>(null);
  const [hasProfile, setHasProfile] = useState(false);
  const [showProfileNudge, setShowProfileNudge] = useState(false);
  const [strength, setStrength] = useState<ProfileStrength | null>(null);
  // Dismiss lasts for this visit only — deliberately not persisted, so an
  // unfinished profile gets asked about again next time they come back.
  const [strengthNudgeDismissed, setStrengthNudgeDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // AI search
  const [aiQuery, setAiQuery] = useState("");
  const [aiSearching, setAiSearching] = useState(false);
  const [aiExplanation, setAiExplanation] = useState("");
  // Said out loud when smart matching couldn't run, instead of quietly
  // showing plain results as if they were the AI's answer.
  const [searchNote, setSearchNote] = useState("");
  // The request that produced the current results, as typed. Kept apart from
  // aiQuery (the live text box) so editing the box doesn't change the brief
  // the cards carry through to WhatsApp.
  const [activeQuery, setActiveQuery] = useState("");
  // Random id for the current search; carried to profiles so a WhatsApp tap
  // can be counted against the search that found that freelancer.
  const [activeSearchId, setActiveSearchId] = useState<string | null>(null);
  // The AI's category guess for the current request. Ranking only — the
  // chips (and the hard filter behind them) stay on what the visitor chose.
  const [aiCategory, setAiCategory] = useState<string | null>(null);

  useEffect(() => {
    function onScroll() { setScrolled(window.scrollY > 8); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    getFreelancers().then((data) => {
      setFreelancers(data);
      setLoadingFreelancers(false);
    });
    if (user) {
      getUserFreelancerProfile(user.id).then(async profile => {
        setHasProfile(!!profile);
        if (!profile) { setShowProfileNudge(true); return; }
        const count = await getPortfolioCount(profile.id);
        setStrength(getProfileStrength(profile, count));
      });
    }
  }, [user]);

  // Matching rules live in utils/matching.ts so the grid and the search log
  // agree on what counted as a match.
  const matches = matchFreelancers(freelancers, { search, category, state, hintCategory: aiCategory });
  const strongMatches = matches.filter(m => m.strong);
  const weakMatches = matches.filter(m => !m.strong);
  const filtered = matches.map(m => m.freelancer);

  const isFiltering = !!search || category !== ALL_CATEGORIES || state !== ALL_STATES || !!aiCategory;

  // Newest freelancers with a real photo — initials would defeat the point of
  // putting people on the first screen. The row hides itself below three.
  // ISO timestamps sort correctly as plain strings.
  const faces = freelancers
    .filter(f => !!f.avatar_url)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 6);

  function clearAll() {
    setSearch("");
    setCategory(ALL_CATEGORIES);
    setState(ALL_STATES);
    setAiQuery("");
    setAiExplanation("");
    setSearchNote("");
    setActiveQuery("");
    setActiveSearchId(null);
    setAiCategory(null);
  }

  async function runSearch(query: string) {
    const q = query.trim();
    if (!q) return;

    setAiQuery(q);
    setActiveQuery(q);
    const searchId = newSearchId();
    setActiveSearchId(searchId);
    setAiSearching(true);
    setAiExplanation("");
    setSearchNote("");

    try {
      const res = await fetch("/api/smart-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      const keywords: string[] | null =
        Array.isArray(data.keywords) && data.keywords.length ? data.keywords : null;

      if (!res.ok || !keywords) {
        // A 429 comes back with no keywords. Previously that set the search to
        // "" and showed everyone — the query vanished without a word. Fall
        // back to matching what they typed, and say so.
        applySearch(q, { search: q, category: ALL_CATEGORIES, state: ALL_STATES, hintCategory: null }, q.split(/\s+/), "fallback", searchId);
        setSearchNote("Smart matching is busy right now — showing plain keyword results instead.");
      } else {
        applySearch(q, {
          search: keywords.join(" "),
          // The AI's category is a hint (see matching.ts); a new AI search
          // also resets any chip, since the request now describes the job.
          category: ALL_CATEGORIES,
          hintCategory: data.category && data.category !== "All" ? data.category : null,
          state: data.state || ALL_STATES,
        }, keywords, "ai", searchId);
        setAiExplanation(data.explanation || "");
      }
    } catch {
      // Fall back to a plain keyword search — never leave the user stuck.
      applySearch(q, { search: q, category, state, hintCategory: null }, q.split(/\s+/), "fallback", searchId);
      setSearchNote("Couldn't reach smart matching — showing plain keyword results instead.");
    }

    setAiSearching(false);


    if (window.innerWidth < 768) {
      document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // Sets the filters and logs the outcome, computed with the same matcher
  // the grid will render with. Skipped while listings are still loading: an
  // empty list would log every early search as "nobody fits".
  function applySearch(raw: string, next: MatchQuery, keywords: string[], source: "ai" | "fallback", searchId: string | null) {
    setSearch(next.search);
    setCategory(next.category);
    setState(next.state);
    setAiCategory(next.hintCategory ?? null);
    if (freelancers.length === 0) return;
    const result = matchFreelancers(freelancers, next);
    logSearch(raw, keywords, next, { total: result.length, strong: result.filter(m => m.strong).length }, source, searchId);
  }

  function pickCategory(c: string) {
    setCategory(c);
    setAiCategory(null);
    setAiExplanation("");
  }

  function pickState(s: string) {
    setState(s);
    setAiExplanation("");
  }

  // One grid, rendered for strong and weaker matches alike. Reasons and the
  // request only travel with a card while a search or filter is active.
  function renderGrid(list: typeof matches) {
    return (
      <motion.div
        layout
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        initial="hidden"
        animate="visible"
        variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.04 } } }}
      >
        {/* popLayout removes an exiting card from the grid immediately so the
            remaining cards can reflow into its space, rather than sitting in
            an empty gap until the fade-out finishes. */}
        <AnimatePresence mode="popLayout">
          {list.map(({ freelancer: f, reasons }) => (
            <motion.div
              key={f.id}
              layout
              className="h-full"
              variants={{
                hidden: { opacity: 0, y: 16 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.25 } },
              }}
              exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
            >
              <FreelancerCard
                freelancer={f}
                onClick={() => setSelected(f)}
                reasons={isFiltering ? reasons : undefined}
                job={activeQuery || undefined}
                searchId={activeSearchId ?? undefined}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    );
  }

  const chipBase = "shrink-0 flex items-center gap-1.5 h-9 px-3.5 rounded-full border text-sm font-medium transition-colors cursor-pointer";
  const chipIdle = "bg-white border-line text-slate-700 hover:border-ink";
  const chipActive = "bg-ink border-ink text-paper";

  return (
    <div className="min-h-screen bg-paper text-ink">

      {/* Navbar — a hairline appears once the page scrolls under it. No drop
          shadow: the border is enough to separate it, and stays crisp. */}
      <nav className={`sticky top-0 z-20 bg-paper/90 backdrop-blur-md border-b transition-colors duration-200 ${scrolled ? "border-line" : "border-transparent"}`}>
        <div className="max-w-6xl mx-auto px-5 md:px-6 h-16 flex items-center justify-between">
          <Logo />

          {/* Desktop Nav Items */}
          <div className="hidden md:flex items-center gap-5">
            {user ? (
              <>
                {hasProfile ? (
                  <button onClick={() => router.push("/profile")}
                    className="text-sm font-semibold text-ink hover:text-brand bg-transparent border-none cursor-pointer transition-colors">
                    Edit profile
                  </button>
                ) : (
                  <button onClick={() => router.push("/register")}
                    className="bg-brand hover:bg-brand-deep text-white text-sm font-semibold h-9 px-4 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 border-none">
                    <PiPlus size={16} aria-hidden="true" /> List your skills
                  </button>
                )}
                {isAdmin && (
                  <button
                    onClick={() => router.push("/admin")}
                    className="text-xs font-semibold border border-red-200 text-red-700 hover:bg-red-50 h-8 px-3 rounded-lg transition-colors cursor-pointer bg-transparent"
                  >
                    Admin
                  </button>
                )}
                <button onClick={async () => { await signOut(); router.refresh(); }}
                  className="text-sm text-slate-500 hover:text-ink transition-colors cursor-pointer bg-transparent border-none flex items-center gap-1.5">
                  <PiSignOut size={17} aria-hidden="true" /> Sign out
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => router.push("/auth?mode=login")}
                  className="text-sm font-semibold text-slate-600 hover:text-ink bg-transparent border-none cursor-pointer transition-colors"
                >
                  Sign in
                </button>
                <button
                  onClick={() => router.push("/auth")}
                  className="bg-ink hover:bg-brand-deep text-paper text-sm font-semibold h-9 px-4 rounded-lg transition-colors cursor-pointer border-none"
                >
                  Join free
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            className="md:hidden w-10 h-10 -mr-2 flex items-center justify-center text-ink bg-transparent border-none cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-brand"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <PiX size={24} /> : <PiList size={24} />}
          </button>
        </div>

        {/* Mobile Dropdown */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden overflow-hidden bg-paper border-t border-line"
            >
              <div className="flex flex-col px-5 py-4 gap-2">
                {user ? (
                  <>
                    {hasProfile ? (
                      <button onClick={() => { router.push("/profile"); setMobileMenuOpen(false); }}
                        className="w-full text-left font-semibold text-ink bg-transparent border-none py-2.5 cursor-pointer">
                        Edit profile
                      </button>
                    ) : (
                      <button onClick={() => { router.push("/register"); setMobileMenuOpen(false); }}
                        className="w-full bg-brand text-white font-semibold h-11 rounded-lg flex items-center justify-center gap-2 border-none cursor-pointer">
                        <PiPlus size={16} aria-hidden="true" /> List your skills
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        onClick={() => { router.push("/admin"); setMobileMenuOpen(false); }}
                        className="w-full text-left font-semibold text-red-700 bg-transparent border-none py-2.5 cursor-pointer"
                      >
                        Admin dashboard
                      </button>
                    )}
                    <button onClick={async () => { await signOut(); router.refresh(); setMobileMenuOpen(false); }}
                      className="w-full text-left font-semibold text-slate-500 bg-transparent border-none py-2.5 cursor-pointer flex items-center gap-2">
                      <PiSignOut size={17} aria-hidden="true" /> Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => { router.push("/auth?mode=login"); setMobileMenuOpen(false); }}
                      className="w-full text-left font-semibold text-ink bg-transparent border-none py-2.5 cursor-pointer"
                    >
                      Sign in
                    </button>
                    <button
                      onClick={() => { router.push("/auth"); setMobileMenuOpen(false); }}
                      className="w-full bg-ink text-paper font-semibold h-11 rounded-lg border-none cursor-pointer"
                    >
                      Join free
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {showProfileNudge && !hasProfile && user && (
        <div className="bg-ink text-paper px-5 md:px-6 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 flex-wrap">
            <p className="text-sm">
              Takes 2 minutes — list your skills and start getting found by clients today.
            </p>
            <button
              onClick={() => router.push("/register")}
              className="bg-brand hover:bg-green-600 text-white font-semibold text-xs h-8 px-4 rounded-lg transition-colors cursor-pointer border-none flex items-center gap-1.5"
            >
              Complete my profile <PiArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* The other half of the same problem: they've registered, so the banner
          above no longer fires, but the listing is still half-empty. Names the
          single highest-value gap rather than saying "finish your profile". */}
      {hasProfile && strength && !strength.isComplete && !strengthNudgeDismissed && (
        <div className="bg-ink text-paper px-5 md:px-6 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 flex-wrap">
            <p className="text-sm">
              Your profile is <span className="font-bold text-sun">{strength.percent}% complete</span>
              {strength.topMissing && ` — ${strength.topMissing.cta.toLowerCase()}`}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => router.push("/profile")}
                className="bg-brand hover:bg-green-600 text-white font-semibold text-xs h-8 px-4 rounded-lg transition-colors cursor-pointer border-none flex items-center gap-1.5"
              >
                Finish my profile <PiArrowRight size={14} aria-hidden="true" />
              </button>
              <button
                onClick={() => setStrengthNudgeDismissed(true)}
                aria-label="Dismiss"
                className="w-8 h-8 flex items-center justify-center text-paper/50 hover:text-paper bg-transparent border-none cursor-pointer transition-colors"
              >
                <PiX size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hero — left-aligned and editorial rather than the centred
          badge/headline/two-buttons stack. The search is the hero's subject,
          not an accessory under it, so it runs the full container width:
          people type whole sentences here, and a short box truncates them. */}
      <header className="max-w-6xl mx-auto px-5 md:px-6 pt-10 md:pt-20 pb-10 md:pb-14">
        <div className="flex items-end justify-between gap-10">
          <div className="max-w-3xl">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-brand">
              <span className="w-2 h-2 rounded-full bg-sun" aria-hidden="true" />
              Nigeria&apos;s freelancer directory
            </p>
            {/* Capped at 64px on desktop so "We'll find who can do it." holds
                on one line beside the stats — at 72px it orphaned "it.".
                text-balance handles the narrower breakpoints. */}
            {/* leading 1.06, not tighter: the marigold stroke sits under each
                line, and on a phone it needs the gap to clear the next line. */}
            <h1 className="font-bricolage font-extrabold text-ink tracking-[-0.035em] leading-[1.06] text-[40px] sm:text-[56px] lg:text-[64px] mt-4 text-balance">
              Tell us what you need.<br />
              <span className="text-brand">We&apos;ll find <span className="brush-underline">who can do it</span>.</span>
            </h1>
          </div>

          {/* Proof points sit opposite the headline on wide screens — they
              give the right-hand side a reason to exist instead of leaving it
              empty. Below lg there isn't room, and the result count in the
              directory header carries the one that matters. */}
          <dl className="hidden lg:grid grid-cols-3 gap-8 pb-2 shrink-0">
            {[
              { value: loadingFreelancers ? "—" : `${freelancers.length}+`, label: "Professionals" },
              { value: "36", label: "States + FCT" },
              { value: "₦0", label: "Commission" },
            ].map(s => (
              // dt must come first in the markup; flex-col-reverse puts the
              // number on top visually without breaking the term/value pairing.
              <div key={s.label} className="border-l border-line pl-4 flex flex-col-reverse">
                <dt className="text-xs text-slate-500 mt-1">{s.label}</dt>
                <dd className="font-bricolage font-bold text-3xl text-ink tracking-tight">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Search. Flat by design: a 1.5px border that goes to full ink on
            focus is the whole focus treatment — no glow ring, no shadow. */}
        <form
          onSubmit={e => {
            e.preventDefault();
            // Pressed with nothing typed: point them at the field rather than
            // greying the button out — a disabled primary action is the first
            // thing every visitor would otherwise see, and it reads as broken.
            if (!aiQuery.trim()) { document.getElementById("job-search")?.focus(); return; }
            runSearch(aiQuery);
          }}
          className="mt-8 md:mt-12"
          role="search"
        >
          <label htmlFor="job-search" className="sr-only">Describe the job you need done</label>
          <div className="flex items-center gap-2 bg-white border-[1.5px] border-ink/15 focus-within:border-ink rounded-2xl pl-4 md:pl-6 pr-2 h-16 md:h-19 transition-colors">
            <PiMagnifyingGlass size={22} className="text-slate-400 shrink-0" aria-hidden="true" />
            <input
              id="job-search"
              value={aiQuery}
              onChange={e => setAiQuery(e.target.value)}
              placeholder="What do you need done?"
              autoComplete="off"
              className="flex-1 min-w-0 h-full bg-transparent border-none outline-none text-base md:text-lg text-ink placeholder:text-slate-400"
            />
            {aiQuery && !aiSearching && (
              <button
                type="button"
                onClick={clearAll}
                aria-label="Clear search"
                className="w-9 h-9 shrink-0 flex items-center justify-center rounded-lg text-slate-400 hover:text-ink bg-transparent border-none cursor-pointer transition-colors"
              >
                <PiX size={18} />
              </button>
            )}
            <button
              type="submit"
              disabled={aiSearching}
              className="shrink-0 h-12 md:h-14.5 px-4 md:px-7 rounded-xl bg-brand hover:bg-brand-deep disabled:cursor-wait text-white font-semibold text-sm md:text-base flex items-center gap-2 border-none cursor-pointer transition-colors"
            >
              {aiSearching ? (
                <>
                  <PiCircleNotch size={18} className="animate-spin" aria-hidden="true" />
                  <span className="hidden sm:inline">Matching…</span>
                </>
              ) : (
                <>
                  <span className="hidden sm:inline">Find matches</span>
                  <PiArrowRight size={18} aria-hidden="true" />
                </>
              )}
              <span className="sr-only sm:hidden">{aiSearching ? "Matching" : "Find matches"}</span>
            </button>
          </div>
        </form>

        {/* Example queries — run on click. Bleeds to the screen edge on mobile
            so the row reads as scrollable rather than cut off. */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0">
          <span className="text-xs font-medium text-slate-500 shrink-0 mr-1">Try</span>
          {EXAMPLE_QUERIES.map(q => (
            <button
              key={q}
              type="button"
              onClick={() => runSearch(q)}
              disabled={aiSearching}
              className="shrink-0 h-8 px-3 rounded-full border border-line hover:border-ink bg-transparent text-[13px] text-slate-700 hover:text-ink cursor-pointer transition-colors disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Faces + freelancer pitch share one row on desktop. min-h reserves
            the avatar row's height so the hero doesn't jump when data lands. */}
        <div className="mt-10 min-h-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          {faces.length >= 3 ? (
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2.5 shrink-0">
                {faces.map(f => (
                  <Link
                    key={f.id}
                    href={f.slug ? `/freelancer/${f.slug}` : "#directory"}
                    aria-label={`View ${f.name}'s profile`}
                    title={f.name}
                    // border-paper, not a ring: rings are box-shadows in
                    // Tailwind, and this page is shadow-free on purpose.
                    className="relative block w-10 h-10 rounded-full border-2 border-paper overflow-hidden bg-line hover:z-10 hover:-translate-y-0.5 transition-transform focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.avatar_url!} alt="" className="w-full h-full object-cover" />
                  </Link>
                ))}
              </div>
              {/* Count, not first names: some listings are businesses, so
                  "Meet Damilola, Beads…" took "Beads" from "Beads and Brain
                  Abacus Academy". Names live on each avatar's tooltip. */}
              <p className="text-sm text-slate-600">
                <span className="font-semibold text-ink">{freelancers.length} professionals</span> across Nigeria, and counting
              </p>
            </div>
          ) : (
            <span />
          )}

          {!user && (
            <p className="text-sm text-slate-500">
              Are you a freelancer?{" "}
              <button
                onClick={() => router.push("/auth")}
                className="font-semibold text-ink underline underline-offset-4 decoration-sun decoration-2 hover:decoration-ink bg-transparent border-none cursor-pointer p-0 transition-colors"
              >
                List your skills free
              </button>{" "}
              — no bidding, no commission.
            </p>
          )}
        </div>
      </header>

      {/* Directory */}
      <section id="directory" className="border-t border-line">
        <div className="max-w-6xl mx-auto px-5 md:px-6 pt-6">

          {/* Toolbar: categories as a scrolling chip row, location on the
              right. These were hidden behind "Or refine manually ▼"; they're
              one tap each, and seeing the trades listed tells a visitor what
              this directory covers before they type anything. */}
          <div className="flex items-center gap-3">
            <div
              className="flex-1 min-w-0 flex gap-2 overflow-x-auto no-scrollbar mask-[linear-gradient(to_right,black_calc(100%-48px),transparent)] pr-10"
              role="group"
              aria-label="Filter by category"
            >
              <button
                type="button"
                onClick={() => pickCategory(ALL_CATEGORIES)}
                aria-pressed={category === ALL_CATEGORIES}
                className={`${chipBase} ${category === ALL_CATEGORIES ? chipActive : chipIdle}`}
              >
                <PiSquaresFour size={16} aria-hidden="true" className={category === ALL_CATEGORIES ? "text-sun" : undefined} /> All
              </button>
              {CATEGORIES.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => pickCategory(category === c ? ALL_CATEGORIES : c)}
                  aria-pressed={category === c}
                  className={`${chipBase} ${category === c ? chipActive : chipIdle}`}
                >
                  <CategoryIcon category={c} size={16} className={category === c ? "text-sun" : undefined} /> {c}
                </button>
              ))}
            </div>

            <div className="relative shrink-0">
              <PiMapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" aria-hidden="true" />
              <label htmlFor="state-filter" className="sr-only">Filter by state</label>
              <select
                id="state-filter"
                value={state}
                onChange={e => pickState(e.target.value)}
                className={`h-9 pl-8 pr-8 rounded-full border text-sm font-medium appearance-none cursor-pointer outline-none transition-colors focus-visible:border-ink ${state !== ALL_STATES ? "bg-ink border-ink text-paper" : "bg-white border-line text-slate-700 hover:border-ink"}`}
              >
                <option value={ALL_STATES}>Anywhere</option>
                {NIGERIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <PiCaretDown size={14} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${state !== ALL_STATES ? "text-paper" : "text-slate-500"}`} aria-hidden="true" />
            </div>
          </div>

          {/* Result header — doubles as the AI's read-back of what it
              understood, so a wrong interpretation is visible at a glance. */}
          <div id="results" className="flex items-center justify-between gap-4 mt-7 mb-4 scroll-mt-20 min-h-8">
            <p className="text-sm text-slate-600" aria-live="polite">
              {aiExplanation && (
                <span className="text-ink font-medium">{aiExplanation} · </span>
              )}
              {loadingFreelancers
                ? "Loading professionals…"
                : `${filtered.length} ${filtered.length === 1 ? "professional" : "professionals"}`}
            </p>
            {isFiltering && (
              <button
                onClick={clearAll}
                className="shrink-0 flex items-center gap-1 text-sm font-semibold text-ink hover:text-brand bg-transparent border-none cursor-pointer transition-colors"
              >
                <PiX size={14} aria-hidden="true" /> Clear all
              </button>
            )}
          </div>

          {searchNote && (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 mb-4">
              {searchNote}
            </p>
          )}
        </div>

        {/* Grid */}
        <main className="max-w-6xl mx-auto px-5 md:px-6 pb-20">
          {loadingFreelancers ? (
            // Skeleton mirrors the card's real structure and the grid's
            // breakpoints, so nothing reflows when the cards land.
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white border border-line rounded-2xl p-5 flex flex-col animate-pulse">
                  <div className="w-24 h-3 rounded bg-slate-100" />
                  <div className="w-3/4 h-5 rounded bg-slate-100 mt-4" />
                  <div className="w-full h-3 rounded bg-slate-100 mt-4" />
                  <div className="w-5/6 h-3 rounded bg-slate-100 mt-2" />
                  <div className="flex items-center gap-3 mt-6">
                    <div className="w-9 h-9 rounded-full bg-slate-100" />
                    <div className="flex flex-col gap-1.5">
                      <div className="w-24 h-3 rounded bg-slate-100" />
                      <div className="w-16 h-2.5 rounded bg-slate-100" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-4 mt-4 border-t border-line">
                    <div className="w-24 h-4 rounded bg-slate-100" />
                    <div className="w-14 h-3 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="border border-dashed border-ink/20 rounded-2xl py-16 px-6 text-center"
            >
              <PiUserCircleDashed size={44} className="mx-auto text-slate-300" aria-hidden="true" />
              <h3 className="font-bricolage font-bold text-xl text-ink mt-4">No one matches that yet</h3>
              <p className="text-sm text-slate-500 mt-2 max-w-sm mx-auto">
                Try describing the job more broadly, or search across all of Nigeria instead of one state.
                {activeQuery && " We've noted your request — it tells us which professionals to invite next."}
              </p>
              <button
                onClick={clearAll}
                className="mt-6 h-10 px-5 rounded-lg bg-ink hover:bg-brand-deep text-paper text-sm font-semibold border-none cursor-pointer transition-colors"
              >
                Show everyone
              </button>
            </motion.div>
          ) : (
            <div className="flex flex-col gap-8">
              {/* Nothing truly fits, but the filters left some people: say
                  so plainly instead of presenting them as matches. */}
              {activeQuery && strongMatches.length === 0 && (
                <div className="flex gap-3 items-start bg-white border border-line rounded-2xl px-4 py-3.5">
                  <PiInfo size={20} className="text-ink shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-sm text-slate-600">
                    <span className="font-semibold text-ink">No strong match for this request yet.</span>{" "}
                    These are the closest professionals we have. We&apos;ve noted your request — it tells
                    us which professionals to invite next.
                  </p>
                </div>
              )}

              {strongMatches.length > 0 && renderGrid(strongMatches)}

              {weakMatches.length > 0 && (
                <div>
                  {strongMatches.length > 0 && (
                    <div className="flex items-center gap-3 mb-4" role="separator">
                      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500 shrink-0">
                        Not an exact match{category !== ALL_CATEGORIES ? ` · also in ${category}` : ""}
                      </span>
                      <span className="flex-1 h-px bg-line" aria-hidden="true" />
                    </div>
                  )}
                  {renderGrid(weakMatches)}
                </div>
              )}
            </div>
          )}
        </main>
      </section>

      <AnimatePresence>
        {selected && <ProfileModal freelancer={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </div>
  );
}
