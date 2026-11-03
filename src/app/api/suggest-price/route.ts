import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/utils/rateLimit";
import { groqChat } from "@/utils/groq";
import { CATEGORIES } from "@/constants";
import { getVocabulary, rateLabel, rateSuffix } from "@/constants/vocabulary";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || req.headers.get("x-real-ip")
    || "unknown";

  // Allow max 5 requests per 10 minutes per IP, on this route's own budget
  const limit = rateLimit(ip, {
    scope: "suggest-price",
    maxRequests: 5,
    windowMs: 10 * 60 * 1000,
  });

  if (!limit.allowed) {
    const resetInMinutes = Math.ceil(limit.resetIn / 1000 / 60);
    return NextResponse.json(
      {
        options: [],
        error: `Too many requests. Please wait ${resetInMinutes} minute${resetInMinutes > 1 ? "s" : ""} before trying again.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil(limit.resetIn / 1000)),
          "X-RateLimit-Remaining": String(limit.remaining),
        },
      }
    );
  }

  const body = await req.json();
  // Everything below lands in a prompt, so it's typed and capped first.
  const text = (v: unknown, max = 80) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const skill = text(body.skill);
  const experience = text(body.experience);
  const state = text(body.state, 40);
  // The category picks which two pricing models to quote, so it must be a
  // real one — an unknown value falls back to Other's neutral pair.
  const category = CATEGORIES.includes(body.category) ? body.category : "Other";
  const [first, second] = getVocabulary(category).rates.suggest;

  try {
    const content = await groqChat({
      maxTokens: 300,
      jsonMode: true,
      messages: [
        {
          role: "system",
          content: "You are a Nigerian freelance market expert. You suggest fair, realistic rates in Nigerian Naira based on skill, experience and location. You reply with JSON only.",
        },
        {
          role: "user",
          content: `Suggest fair rates for a Nigerian professional:
- Skill/Role: ${skill || "not given"}
- Category: ${category}
- Experience: ${experience || "not given"}
- State: ${state || "not given"}, Nigeria

Quote two pricing models:
- "${first}" means: ${rateLabel(category, first)}
- "${second}" means: ${rateLabel(category, second)}

Reply with ONLY this JSON, amounts as whole Naira numbers (no symbols, no commas):
{"${first}": {"min": 0, "max": 0}, "${second}": {"min": 0, "max": 0}}`,
        },
      ],
    });

    const parsed = JSON.parse(content || "{}");
    // The model's numbers are untrusted: keep only sane, positive ranges.
    const options = [first, second].flatMap(type => {
      const r = parsed?.[type];
      const min = Math.round(Number(r?.min));
      const max = Math.round(Number(r?.max));
      if (!Number.isFinite(min) || min <= 0 || min > 100_000_000) return [];
      return [{
        rate_type: type,
        label: rateLabel(category, type),
        min,
        max: Number.isFinite(max) && max > min && max <= 100_000_000 ? max : null,
        suffix: rateSuffix(category, type),
      }];
    });

    if (options.length === 0) {
      return NextResponse.json({ options: [], error: "Couldn't work out a rate. Try again." }, { status: 502 });
    }
    return NextResponse.json({ options });

  } catch (err) {
    console.error("suggest-price failed:", err);
    return NextResponse.json(
      { options: [], error: err instanceof Error ? err.message : "Failed to get suggestion" },
      { status: 500 }
    );
  }
}
