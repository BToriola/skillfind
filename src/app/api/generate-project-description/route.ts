import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/utils/rateLimit";
import { groqChat } from "@/utils/groq";
import { CATEGORIES } from "@/constants";
import { getVocabulary } from "@/constants/vocabulary";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || req.headers.get("x-real-ip")
    || "unknown";

  // A freelancer can hold 6 projects and may regenerate a few, so the ceiling
  // is higher here than for a one-off bio.
  const limit = rateLimit(ip, {
    scope: "generate-project-description",
    maxRequests: 10,
    windowMs: 10 * 60 * 1000,
  });

  if (!limit.allowed) {
    const resetInMinutes = Math.ceil(limit.resetIn / 1000 / 60);
    return NextResponse.json(
      {
        description: "",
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
  // All of this lands in a prompt, so it's typed and capped first.
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const title = text(body.title, 150);
  const tools = text(body.tools, 150);
  const skill = text(body.skill, 80);
  const category = CATEGORIES.includes(body.category) ? body.category : "Other";
  // The trade's own word for a piece of work — "past order" for a baker,
  // "look" for a makeup artist — so the description reads like theirs.
  const { work } = getVocabulary(category);

  if (!title) {
    return NextResponse.json(
      { description: "", error: "A title is required" },
      { status: 400 }
    );
  }

  try {
    const description = await groqChat({
      maxTokens: 300,
      messages: [
        {
          role: "system",
          content: "You write short descriptions of past work for Nigerian freelancers and small businesses. You write in first person, plainly and concretely, and you never use buzzwords like 'passionate', 'cutting-edge' or 'guru'. You return ONLY the description text with no extra commentary, no heading and no quotation marks.",
        },
        {
          role: "user",
          content: `Write a short description of ${work.a} for this freelancer's profile:
- What it was: ${title}
- Freelancer's trade: ${skill || "freelancer"} (${category})
- Tools, materials or details: ${tools || "not specified"}

Rules:
- Exactly 2 sentences, in the everyday words someone in this trade would use
- Sentence 1: what the ${work.one} was and what I did
- Sentence 2: the outcome or benefit for the client, kept believable and general
- Never invent specific numbers, percentages, client names or brand names
- First person, past tense
- Return ONLY the description text`,
        },
      ],
    });

    return NextResponse.json({ description });

  } catch (err) {
    console.error("generate-project-description failed:", err);
    return NextResponse.json(
      { description: "", error: err instanceof Error ? err.message : "Failed to generate description" },
      { status: 500 }
    );
  }
}
