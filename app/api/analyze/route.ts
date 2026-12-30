import { extract, support } from "../../../lib/gemini";
import { split, verify } from "../../../lib/verify";

const hits = new Map<string, number[]>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "local", now = Date.now();
  const recent = (hits.get(ip) ?? []).filter(t => now - t < 60000);
  if (recent.length >= 5) return Response.json({ error: "Too many requests. Wait a minute and try again." }, { status: 429 });
  hits.set(ip, [...recent, now]);

  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text : "";
  if (!text.trim() || text.length > 5000) return Response.json({ error: "Paste between 1 and 5,000 characters." }, { status: 400 });

  const sentences = split(text);
  let why = "The AI reply could not be read.";
  if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL)
    return Response.json({ mode: "rules", sentences, items: [], log: [], why: "GEMINI_API_KEY or GEMINI_MODEL is missing. Add both to .env.local and restart npm run dev." });
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { items, log } = verify(text, sentences, (await extract(sentences)).items);
      return Response.json({ mode: "full", sentences, items: await support(text, items), log });
    } catch (e) {
      const { status, name, message } = e as { status?: number; name?: string; message?: string };
      console.error("Analysis failed:", status, name, message);
      if (status === 404) why = "Gemini could not find the model named in GEMINI_MODEL.";
      else if (status === 400 || status === 401 || status === 403) why = "Gemini rejected the key or request. Check GEMINI_API_KEY and the terminal message.";
      else if (status === 429) why = "Gemini quota reached. Wait, or check your limits in AI Studio.";
      else if (status && status >= 500) why = "Gemini is temporarily unavailable.";
      else if (name === "TimeoutError" || name === "AbortError") why = "Gemini took too long to reply.";
      if (status === 429 || (status ?? 0) >= 500 || name === "TimeoutError" || name === "AbortError") break; // already retried
    }
  }
  return Response.json({ mode: "rules", sentences, items: [], log: [], why });
}
