import { Freelancer } from "@/types";
import { workCount } from "@/constants/vocabulary";

export const ALL_CATEGORIES = "All Categories";
export const ALL_STATES = "All States";

export type MatchQuery = {
  /** Keywords — from the AI's reading of the request, or what was typed. */
  search: string;
  /** A category the visitor chose. Hard filter. */
  category: string;
  state: string;
  /** The AI's guess at a category. Ranks, never filters: a guess of
   *  "Business & Consulting" for "product manager" must not hide the product
   *  managers listed under Technology — which it did when it was a filter. */
  hintCategory?: string | null;
};

export type Match = {
  freelancer: Freelancer;
  /** Keyword relevance. A hit in the skill title counts double. */
  score: number;
  /** A keyword hit, or — when there are no keywords — passing the filters. */
  strong: boolean;
  /** Short, factual reasons shown on the card: "Matches “logo”", "In Lagos". */
  reasons: string[];
};

// "designers" should find "Designer". Trimming a trailing s is crude, but the
// match below is a substring test, so a trimmed stem still hits the full word
// ("glas" is inside "glass") — it only ever widens a match, never breaks one.
export function toTerms(search: string) {
  return search
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map(t => (t.length > 3 && t.endsWith("s") ? t.slice(0, -1) : t));
}

/**
 * The directory's matching rules, in one place so the grid and the search
 * log can never disagree about what counted as a match.
 *
 * - A chosen category and the state are hard filters. The AI's category
 *   guess (hintCategory) only lifts matching listings and widens the pool.
 * - Each keyword is matched on its own across skill, name, city, bio and
 *   category. Joining them into one phrase ("logo branding") matched nobody.
 * - With no category chosen, a listing must hit at least one keyword. With a
 *   category chosen, keywords rank instead of filter: a designer whose bio
 *   never says "logo" still shows under Design, just below the ones who do,
 *   and is marked as not a strong match rather than presented as one.
 *
 * Reasons are built from the listing's own fields, not by asking the AI
 * about each result — that keeps a search to one Groq call on the free tier,
 * and means every reason shown is something the listing actually says.
 *
 * Order within a relevance tier is the input order, which getFreelancers()
 * sets to has_portfolio → is_verified → newest. sort() is stable.
 */
export function matchFreelancers(freelancers: Freelancer[], q: MatchQuery): Match[] {
  const terms = toTerms(q.search);
  const byCategory = q.category !== ALL_CATEGORIES;
  const byState = q.state !== ALL_STATES;
  const hint = q.hintCategory && q.hintCategory !== ALL_CATEGORIES ? q.hintCategory : null;

  return freelancers
    .filter(f => !byCategory || f.category === q.category)
    .filter(f => !byState || f.state === q.state)
    .map(f => {
      const skill = f.skill.toLowerCase();
      const city = (f.city ?? "").toLowerCase();
      const rest = [f.name, f.bio ?? "", f.category].join(" ").toLowerCase();

      let score = 0;
      const matched: string[] = [];
      let cityHit = "";
      for (const t of terms) {
        if (skill.includes(t)) { score += 2; matched.push(t); }
        else if (city.includes(t)) { score += 1; cityHit = f.city!.trim(); }
        else if (rest.includes(t)) { score += 1; matched.push(t); }
      }

      const reasons: string[] = [];
      if (matched.length) reasons.push(`Matches “${matched.slice(0, 2).join("”, “")}”`);
      if (cityHit) reasons.push(`In ${cityHit}`);
      else if (byState) reasons.push(`In ${q.state}`);
      if ((f.portfolio_count ?? 0) > 0) reasons.push(`${workCount(f.category, f.portfolio_count!)} to view`);
      if (f.is_verified) reasons.push("ID checked");

      // Keyword hits decide strength; the hint only nudges order and keeps
      // same-category listings in view as weaker options.
      const inHint = !!hint && f.category === hint;
      return { freelancer: f, score: score + (inHint ? 1 : 0), keywordScore: score, inHint, strong: terms.length === 0 || score > 0, reasons };
    })
    .filter(m => terms.length === 0 || byCategory || m.keywordScore > 0 || m.inHint)
    .sort((a, b) => b.score - a.score)
    .map(m => ({ freelancer: m.freelancer, score: m.score, strong: m.strong, reasons: m.reasons }));
}
