"use client";

import { useEffect, useState } from "react";
import { PiWhatsappLogo } from "react-icons/pi";
import { supabase } from "@/utils/supabase";
import { cardClass } from "@/styles/ui";

// "8 people tapped to contact you this month" on the freelancer's own
// profile page — the clearest reason to come back and keep a listing fresh.
//
// Reads contact_taps (009), which RLS lets a freelancer read for their own
// listing only. If the table isn't there yet, or the read fails, the card
// stays hidden rather than showing a misleading zero.
export default function ContactStat({ freelancerId }: { freelancerId: string }) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    supabase
      .from("contact_taps")
      .select("id", { count: "exact", head: true })
      .eq("freelancer_id", freelancerId)
      .gte("created_at", since)
      .then(({ count, error }) => { if (!error) setCount(count ?? 0); });
  }, [freelancerId]);

  if (count === null) return null;

  return (
    <div className={`${cardClass} p-5 mb-6 flex items-start gap-3`}>
      <PiWhatsappLogo size={26} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        {count > 0 ? (
          <p className="text-sm text-ink">
            <span className="font-bold">{count} {count === 1 ? "person" : "people"}</span> tapped to
            contact you on WhatsApp in the last 30 days.
          </p>
        ) : (
          <p className="text-sm text-ink">No one has tapped to contact you in the last 30 days yet.</p>
        )}
        <p className="text-xs text-slate-500 mt-0.5">
          {count > 0
            ? "This counts taps on your WhatsApp button — not every tap becomes a message."
            : "Share your profile link below, and add photos of your work — listings that show real work appear first in the directory."}
        </p>
      </div>
    </div>
  );
}
