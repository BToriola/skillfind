import { supabase } from "./supabase";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A search id arrives from the URL (?sid=), so anything not shaped like
 *  a UUID is dropped rather than written to the database. */
export function cleanSearchId(value: unknown): string | null {
  return typeof value === "string" && UUID.test(value) ? value : null;
}

/** A random id for one search, linking it to any contact taps it leads to.
 *  crypto.randomUUID needs a secure context — fine on https and localhost;
 *  anywhere else the link is simply skipped. */
export function newSearchId(): string | null {
  try { return crypto.randomUUID(); } catch { return null; }
}

/**
 * Records a tap on "Contact on WhatsApp" (009). Fire and forget: called from
 * the button's onClick, and must never delay or block the WhatsApp link —
 * which opens in a new tab, so this page stays alive to finish the insert.
 *
 * One tap per browser, per freelancer, per day. Re-tapping because WhatsApp
 * was slow to open isn't a second client. The mark is set before the insert,
 * so a failed insert isn't retried — undercounting beats double counting.
 */
export function logContactTap(freelancerId: string, source: "profile" | "modal", searchId?: string | null) {
  const key = `sf_tap:${freelancerId}:${new Date().toISOString().slice(0, 10)}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch {
    // Private mode or storage blocked: record it anyway.
  }

  supabase
    .from("contact_taps")
    .insert({ freelancer_id: freelancerId, source, search_id: cleanSearchId(searchId) })
    .then(({ error }) => { if (error) console.warn("contact tap not recorded:", error.message); });
}
