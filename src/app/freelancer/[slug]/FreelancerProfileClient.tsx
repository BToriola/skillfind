"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiArrowLeft,
  PiArrowUpRight,
  PiCheck,
  PiMapPin,
  PiPencilSimple,
  PiPlayCircle,
  PiPlus,
  PiSealCheckFill,
  PiShareNetwork,
  PiStar,
  PiWhatsappLogo,
} from "react-icons/pi";
import { Freelancer } from "@/types";
import { supabase } from "@/utils/supabase";
import { useAuth } from "@/context/AuthContext";
import toast from "react-hot-toast";
import PortfolioSection from "@/components/PortfolioSection";
import { formatPricing, formatWhatsApp, getCategoryColor, getInitials, safeExternalUrl, formatLocation, whatsAppIntro } from "@/utils/helpers";
import StarRating from "@/components/StarRating";
import CategoryIcon from "@/components/CategoryIcon";
import Logo from "@/components/Logo";
import { logContactTap } from "@/utils/contactTracking";
import {
  inputClass,
  buttonDark,
  buttonGhost,
  buttonPrimary,
  buttonSecondary,
  cardClass,
  insetClass,
  pageClass,
} from "@/styles/ui";

type Review = {
  id: string;
  reviewer_id: string;
  rating: number;
  comment: string;
  created_at: string;
};

function BioText({ bio }: { bio: string }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = bio.length > 220;
  return (
    <div>
      <p className="text-sm text-slate-600 leading-[1.85]">
        {isLong && !expanded ? bio.slice(0, 220) + "…" : bio}
      </p>
      {isLong && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-xs text-brand hover:text-brand-deep font-semibold mt-2 bg-transparent border-none cursor-pointer p-0"
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}

// A single-word skill produces one chip that just repeats the headline, so
// callers check the count and skip the whole section rather than rendering
// a "Core Skills" heading with nothing under it.
function splitSkills(skill: string) {
  return skill
    .split(/[,/]/)
    .map(s => s.trim())
    .filter(Boolean);
}

function SkillChips({ chips }: { chips: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5 mt-3">
      {chips.map(chip => (
        <span
          key={chip}
          className="text-xs bg-paper border border-line text-slate-700 px-2.5 py-1 rounded-full font-medium"
        >
          {chip}
        </span>
      ))}
    </div>
  );
}

export default function FreelancerProfileClient({
  freelancer,
  job = null,
  searchId = null,
}: {
  freelancer: Freelancer;
  /** The request the client searched for, if they arrived from a search. */
  job?: string | null;
  /** The search that led here, if any — attached to a WhatsApp tap. */
  searchId?: string | null;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [copied, setCopied] = useState(false);

  const { bg, text } = getCategoryColor(freelancer.category);
  const badgeColor = `${bg} ${text}`;
  const isOwnProfile = user?.id === freelancer.user_id;
  const canReview = user && !isOwnProfile && !userReview;
  // The viewer's own review is shown separately above the list, so the list
  // holds everyone else's. "No reviews yet" must test ALL reviews, not this
  // list — testing the list showed "No reviews yet · Be the first" directly
  // under the viewer's own, only review.
  const otherReviews = reviews.filter(r => r.reviewer_id !== user?.id);
  const skillChips = splitSkills(freelancer.skill);
  const portfolioUrl = safeExternalUrl(freelancer.portfolio);
  const videoUrl = safeExternalUrl(freelancer.video_intro);

  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  const fetchReviews = useCallback(async () => {
    Promise.resolve().then(() => setLoadingReviews(true));
    const { data } = await supabase
      .from("reviews")
      // No profiles(email) embed: reviewers are shown anonymously, and the
      // embed sent every reviewer's email to every visitor's browser.
      .select("*")
      .eq("freelancer_id", freelancer.id)
      .order("created_at", { ascending: false });

    const all = data || [];
    setReviews(all);
    if (user) {
      setUserReview(all.find(r => r.reviewer_id === user.id) || null);
    }
    setLoadingReviews(false);
  }, [freelancer.id, user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchReviews();
  }, [fetchReviews]);

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (rating === 0) { toast.error("Please tap a star to rate"); return; }
    if (!comment.trim()) { toast.error("Please write a short review"); return; }

    setSubmitting(true);
    const { error } = await supabase.from("reviews").insert([{
      freelancer_id: freelancer.id,
      reviewer_id: user.id,
      rating,
      comment: comment.trim(),
    }]);

    if (error) { toast.error("Failed to submit. Try again."); setSubmitting(false); return; }
    toast.success("Review submitted successfully");
    setRating(0);
    setComment("");
    setShowReviewForm(false);
    await fetchReviews();
    setSubmitting(false);
  }

  async function handleDeleteReview() {
    if (!userReview) return;
    await supabase.from("reviews").delete().eq("id", userReview.id);
    setUserReview(null);
    await fetchReviews();
  }

  function handleCopyLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }


  // Shared entrance for every panel: a short rise, staggered by `delay`.
  const enter = (delay = 0) => ({
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3, delay },
  });

  return (
    <div className={pageClass}>

      {/* Navbar — same flat bar as the homepage: paper, hairline, no shadow. */}
      <nav className="sticky top-0 z-40 bg-paper/90 backdrop-blur-md border-b border-line">
        <div className="max-w-5xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Logo />
          <div className="flex items-center gap-4">
            {/* max-sm:hidden, not hidden + sm:inline-flex: buttonGhost already
                sets inline-flex, which outranks a bare `hidden`. */}
            <button onClick={() => router.push("/")} className={`${buttonGhost} max-sm:hidden`}>
              <PiArrowLeft size={16} aria-hidden="true" /> Back to directory
            </button>
            <button onClick={handleCopyLink} className={`${buttonSecondary} h-9 px-3.5`}>
              {copied
                ? <><PiCheck size={16} className="text-brand" aria-hidden="true" /> Link copied</>
                : <><PiShareNetwork size={16} aria-hidden="true" /> Share</>}
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-5 sm:px-6 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-5 lg:gap-8 items-start">

          {/* ── LEFT — who they are, what they charge, how to reach them ──
              Left-aligned rather than centred, matching the homepage's
              editorial layout; a centred avatar-name-badge stack is the
              default profile template every directory ships with. */}
          <motion.aside {...enter()} className="lg:sticky lg:top-24">
            <div className={`${cardClass} p-6 flex flex-col`}>

              {freelancer.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={freelancer.avatar_url}
                  alt={freelancer.name}
                  className="w-24 h-24 rounded-2xl object-cover"
                />
              ) : (
                <div className={`w-24 h-24 rounded-2xl flex items-center justify-center font-bold text-3xl font-bricolage ${badgeColor}`}>
                  {getInitials(freelancer.name)}
                </div>
              )}

              <p className="flex items-center gap-1.5 mt-5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                <CategoryIcon category={freelancer.category} size={15} className={text} />
                {freelancer.category}
              </p>

              <h1 className="font-bricolage font-bold text-2xl text-ink leading-tight tracking-tight mt-2">
                {freelancer.skill}
              </h1>

              <p className="flex items-center gap-1.5 mt-2 text-sm font-semibold text-ink">
                {freelancer.name}
                {freelancer.is_verified && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                    <PiSealCheckFill size={16} aria-hidden="true" /> Verified
                  </span>
                )}
              </p>
              <p className="flex items-center gap-1 mt-1 text-sm text-slate-500">
                <PiMapPin size={15} className="shrink-0" aria-hidden="true" />
                {formatLocation(freelancer.city, freelancer.state)}
              </p>

              {/* Rating */}
              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-line">
                <StarRating rating={avgRating ? Math.round(Number(avgRating)) : 0} size={17} readonly />
                <p className="text-sm text-slate-500">
                  {avgRating ? (
                    <><span className="font-semibold text-ink">{avgRating}</span> · {reviews.length} review{reviews.length !== 1 ? "s" : ""}</>
                  ) : "No reviews yet"}
                </p>
              </div>

              {/* Rate — text-2xl, not the old 3xl: ranges like
                  "₦50,000 – ₦250,000/project" wrapped onto two lines at 3xl. */}
              <div className={`${insetClass} px-4 py-3 mt-4`}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Rate</p>
                <p className="font-bricolage font-bold text-2xl text-brand leading-tight mt-0.5">
                  {formatPricing(freelancer.rate_type, freelancer.rate_min, freelancer.rate_max, freelancer.rate, freelancer.category)}
                </p>
              </div>

              {/* Primary CTA — the WhatsApp mark says where the tap goes. */}
              <a
                href={formatWhatsApp(freelancer.whatsapp, whatsAppIntro(job))}
                // A freelancer checking their own button isn't a client.
                onClick={() => { if (!isOwnProfile) logContactTap(freelancer.id, "profile", searchId); }}
                target="_blank"
                rel="noreferrer"
                className={`${buttonPrimary} w-full h-13 text-[15px] mt-4`}
              >
                <PiWhatsappLogo size={21} aria-hidden="true" />
                Contact on WhatsApp
              </a>

              {(portfolioUrl || videoUrl || isOwnProfile) && (
                <div className="flex flex-col gap-2 mt-2">
                  {portfolioUrl && (
                    <a href={portfolioUrl} target="_blank" rel="noreferrer" className={`${buttonSecondary} w-full`}>
                      Visit website <PiArrowUpRight size={16} aria-hidden="true" />
                    </a>
                  )}
                  {videoUrl && (
                    <a href={videoUrl} target="_blank" rel="noreferrer" className={`${buttonSecondary} w-full`}>
                      <PiPlayCircle size={18} aria-hidden="true" /> Watch intro video
                    </a>
                  )}
                  {isOwnProfile && (
                    <button onClick={() => router.push("/profile")} className={`${buttonDark} w-full`}>
                      <PiPencilSimple size={16} aria-hidden="true" /> Edit my profile
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.aside>

          {/* ── RIGHT — the evidence: about, skills, work, reviews ── */}
          <div className="flex flex-col gap-5 min-w-0">

            <motion.section {...enter(0.05)} className={`${cardClass} p-6`}>
              <h2 className="font-bricolage font-bold text-lg text-ink mb-3">About</h2>
              <BioText bio={freelancer.bio} />
            </motion.section>

            {skillChips.length > 1 && (
              <motion.section {...enter(0.08)} className={`${cardClass} p-6`}>
                <h2 className="font-bricolage font-bold text-lg text-ink">Core skills</h2>
                <SkillChips chips={skillChips} />
              </motion.section>
            )}

            <motion.div {...enter(0.1)}>
              <PortfolioSection freelancerId={freelancer.id} canEdit={isOwnProfile} category={freelancer.category} skill={freelancer.skill} />
            </motion.div>

            {/* Reviews */}
            <motion.section {...enter(0.15)} className={`${cardClass} p-6`}>
              <div className="flex items-center justify-between gap-4 mb-5">
                <h2 className="font-bricolage font-bold text-lg text-ink">
                  Reviews{reviews.length > 0 && <span className="text-slate-500 font-normal text-sm"> ({reviews.length})</span>}
                </h2>
                {canReview && (
                  <button onClick={() => setShowReviewForm(!showReviewForm)} className={`${buttonSecondary} h-9 px-3.5`}>
                    {showReviewForm ? "Cancel" : <><PiPlus size={15} aria-hidden="true" /> Write a review</>}
                  </button>
                )}
                {!user && (
                  <button onClick={() => router.push("/auth")} className={buttonGhost}>
                    Sign in to review
                  </button>
                )}
              </div>

              <AnimatePresence>
                {showReviewForm && canReview && (
                  <motion.form
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleSubmitReview}
                    className="overflow-hidden"
                  >
                    <div className={`${insetClass} p-4 mb-5 flex flex-col gap-3`}>
                      <div>
                        <p className="text-xs font-medium text-slate-600 mb-2">Tap to rate</p>
                        <StarRating rating={rating} onRate={setRating} readonly={false} size={24} />
                      </div>
                      <textarea
                        value={comment}
                        onChange={e => setComment(e.target.value)}
                        rows={3}
                        aria-label="Your review"
                        placeholder="How was your experience working with this freelancer?"
                        className={inputClass}
                      />
                      <button type="submit" disabled={submitting} className={`${buttonPrimary} w-full`}>
                        {submitting ? "Submitting…" : "Submit review"}
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {userReview && (
                <div className={`${insetClass} p-4 mb-4`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-ink mb-1">Your review</p>
                      <StarRating rating={userReview.rating} readonly />
                    </div>
                    <button
                      onClick={handleDeleteReview}
                      className="text-xs font-semibold text-red-600 hover:text-red-700 bg-transparent border-none cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                  <p className="text-sm text-slate-600 mt-2">{userReview.comment}</p>
                </div>
              )}

              {loadingReviews ? (
                <div className="flex flex-col gap-3">
                  {[1, 2].map(i => (
                    <div key={i} className="animate-pulse border border-line rounded-xl p-4">
                      <div className="w-24 h-3 bg-slate-100 rounded mb-2" />
                      <div className="w-full h-3 bg-slate-100 rounded mb-1" />
                      <div className="w-3/4 h-3 bg-slate-100 rounded" />
                    </div>
                  ))}
                </div>
              ) : reviews.length === 0 ? (
                <div className="text-center py-8 flex flex-col items-center">
                  <PiStar className="text-slate-300 mb-3" size={32} aria-hidden="true" />
                  <p className="text-sm font-medium text-ink mb-1">No reviews yet</p>
                  <p className="text-xs text-slate-500">
                    {user && !isOwnProfile
                      ? "Be the first to leave a review"
                      : "Reviews help freelancers get hired faster"}
                  </p>
                </div>
              ) : otherReviews.length > 0 && (
                <div className="flex flex-col gap-3">
                  {otherReviews
                    .map((review, i) => (
                      <motion.div
                        key={review.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="border border-line rounded-xl p-4"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <p className="text-xs font-semibold text-ink mb-1">Client</p>
                            <StarRating rating={review.rating} readonly />
                          </div>
                          <span className="text-xs text-slate-500">
                            {new Date(review.created_at).toLocaleDateString("en-NG", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mt-2 leading-relaxed">{review.comment}</p>
                      </motion.div>
                    ))}
                </div>
              )}
            </motion.section>

          </div>
        </div>
      </div>
    </div>
  );
}
