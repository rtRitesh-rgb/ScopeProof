import type { Checked, RawItem, Result, Sentence, Span } from "./types";

const ABBR = /\b(approx|incl|aug|sept|oct|nov|dec|jan|feb|mr|mrs|dr|rs|no|etc|e\.g)\.\s*$/i;
export function split(text: string): Sentence[] {
  const spans: Span[] = [];
  const seg = new Intl.Segmenter("en", { granularity: "sentence" });
  for (const line of text.matchAll(/[^\n]+/g)) {
    let first = true;
    for (const s of seg.segment(line[0])) {
      const start = line.index + s.index, end = start + s.segment.length;
      const prev = spans.at(-1);
      if (!first && prev && ABBR.test(text.slice(prev.start, prev.end))) prev.end = end;
      else spans.push({ start, end });
      first = false;
    }
  }
  return spans.filter(s => text.slice(s.start, s.end).trim())
    .map((s, i) => ({ ...s, id: `s${i + 1}`, text: text.slice(s.start, s.end).trim() }));
}

// Normalise case, curly quotes and spacing, remembering where each character came from.
function norm(text: string) {
  let out = ""; const at: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let c = text[i].normalize("NFKC").toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
    if (/^\s+$/.test(c)) { if (out.endsWith(" ")) continue; c = " "; }
    for (const ch of c.split("")) { out += ch; at.push(i); }
  }
  return { out, at };
}

export function locate(text: string, quote: string, s?: Sentence): Span | null {
  const q = norm(quote).out.trim();
  if (!q) return null;
  const find = (from: number, to: number) => {
    const n = norm(text.slice(from, to)), i = n.out.indexOf(q);
    return i < 0 ? null : { start: from + n.at[i], end: from + n.at[i + q.length - 1] + 1, again: n.out.indexOf(q, i + 1) >= 0 };
  };
  const inSentence = s && find(s.start, s.end);
  if (inSentence) return { start: inSentence.start, end: inSentence.end };
  const anywhere = find(0, text.length);
  return anywhere && !anywhere.again ? { start: anywhere.start, end: anywhere.end } : null;
}

const HEDGE = /\b(maybe|might|later|if|probably|around|approx|shayad|agar)\b|aas[- ]?paas|\?/i;
const NEGATION = /\b(no|not|don['’]?t|without|skip|nahi|mat)\b/i;
const VAGUE = /\b(modern|simple|quick(ly)?|asap|professional|user[- ]friendly)\b/i;
const INJECTION = /ignore (all |the )?(previous|above|prior) instructions|system prompt|you are now/i;

export function doubt(item: RawItem, quotes: string): string {
  if (item.conflictGroup) return "Conflicts with another statement";
  if (HEDGE.test(quotes)) return "The wording is tentative, conditional or a question";
  if (item.polarity === "include" && NEGATION.test(quotes)) return "The quote contains a negation";
  if (["design", "deadline"].includes(item.slot) && VAGUE.test(quotes)) return "Vague wording";
  const missing = (item.claim.match(/\d+/g) ?? []).some(n => !quotes.includes(n));
  return missing ? "A number in the claim is not in the quote" : "";
}

export function verify(text: string, sentences: Sentence[], raw: RawItem[]) {
  const items: Checked[] = []; const log: Result["log"] = [];
  raw.forEach((item, i) => {
    const spans = item.evidence.map(e => locate(text, e.quote, sentences.find(s => s.id === e.sentenceId)));
    if (!spans.length || spans.some(s => !s)) return log.push({ claim: item.claim, reason: "Quote not found in the request" });
    const good = spans as Span[];
    if (sentences.some(s => INJECTION.test(s.text) && good.some(g => g.start < s.end && g.end > s.start)))
      return log.push({ claim: item.claim, reason: "Comes from an instruction aimed at the AI" });
    const reason = doubt(item, good.map(g => text.slice(g.start, g.end)).join(" "));
    items.push({ ...item, id: `i${i}`, spans: good, status: reason ? "unclear" : item.status, reason });
  });
  return { items, log };
}
