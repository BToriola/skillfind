import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/utils/rateLimit";
import { groqChat } from "@/utils/groq";
import { CATEGORIES, NIGERIAN_STATES } from "@/constants";
import { getVocabulary } from "@/constants/vocabulary";

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  const limit = rateLimit(ip, {
    scope: "smart-search",
    maxRequests: 30,
    windowMs: 10 * 60 * 1000,
  });

  if (!limit.allowed) {
    const resetInMinutes = Math.ceil(limit.resetIn / 1000 / 60);
    return NextResponse.json(
      { error: `Too many searches. Please wait ${resetInMinutes} minutes.` },
      { status: 429 }
    );
  }

  const { query } = await req.json();

  if (!query || !query.trim()) {
    return NextResponse.json({
      keywords: [],
      category: "All",
      state: "All States",
      explanation: "",
    });
  }

  try {
    const content = await groqChat({
      maxTokens: 200,
      jsonMode: true,
      messages: [
        {
          role: "system",
          content: `You are the search understanding layer for SkillFind, a Nigerian freelancer directory.
Given a client's plain-language request, extract structured search intent.

Categories (pick exactly one by its exact name, or "All"; examples in brackets):
${CATEGORIES.map(c => `- ${c} (${getVocabulary(c).examples})`).join("\n")}
- All
States (pick exactly one if mentioned, or "All States"): ${NIGERIAN_STATES.join(", ")}, All States

Respond ONLY with valid JSON, no prose, in this exact shape:
{"keywords": ["word1","word2"], "category": "CategoryName", "state": "StateName", "explanation": "one short friendly sentence explaining what you searched for"}

"keywords" are matched against how freelancers describe THEMSELVES in their title and bio, not against the client's wording. Return 2–5 words or short phrases a freelancer doing this job would write about themselves: the trade name first, then close synonyms. Leave out words about the client's own business, event or situation.
Examples:
- "Logo for my restaurant" → ["graphic designer","logo","brand identity"]  (not "restaurant")
- "Fix my generator in Lekki" → ["generator","electrician","technician"]
- "Tailor in Ibadan for aso-ebi" → ["tailor","fashion designer","aso-ebi"]
- "Maths tutor for my JSS3 son" → ["tutor","mathematics","teacher"]  (not "son")
"explanation" should read naturally and be shown to the user (e.g. "Looking for logo designers in Lagos").`,
        },
        {
          role: "user",
          content: query,
        },
      ],
    });

    const parsed = JSON.parse(content || "{}");

    return NextResponse.json({
      // Strings only, capped: the model's reply is untrusted input to the
      // matcher and to the search log, whose keywords column allows 10.
      keywords: Array.isArray(parsed.keywords)
        ? parsed.keywords.filter((k: unknown): k is string => typeof k === "string" && !!k.trim()).map((k: string) => k.trim().slice(0, 40)).slice(0, 6)
        : [query],
      category: CATEGORIES.includes(parsed.category) ? parsed.category : "All",
      state: NIGERIAN_STATES.includes(parsed.state) ? parsed.state : "All States",
      explanation: typeof parsed.explanation === "string" ? parsed.explanation : "",
    });
  } catch (err) {
    console.error("smart-search failed:", err);
    return NextResponse.json({
      keywords: [query],
      category: "All",
      state: "All States",
      explanation: "",
    });
  }
}
