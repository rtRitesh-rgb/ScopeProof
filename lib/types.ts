import { z } from "zod";
export const SLOTS = ["purpose","audience","pages","features","content","design","deadline","budget","hosting","revisions","done"] as const;
export const Item = z.object({
  category: z.enum(["deliverable","feature","constraint","timeline","responsibility"]),
  slot: z.enum([...SLOTS, "other"]),
  claim: z.string(),
  status: z.enum(["confirmed","unclear"]),
  polarity: z.enum(["include","exclude"]),
  evidence: z.array(z.object({ sentenceId: z.string(), quote: z.string() })),
  question: z.string(),
  conflictGroup: z.string(),
});
export const Extraction = z.object({ items: z.array(Item) });
export type RawItem = z.infer<typeof Item>;
export type Span = { start: number; end: number };
export type Checked = RawItem & { id: string; spans: Span[]; reason: string };
export type Sentence = Span & { id: string; text: string };
export type Result = { mode: "full" | "rules"; sentences: Sentence[]; items: Checked[]; log: { claim: string; reason: string }[]; why?: string };
