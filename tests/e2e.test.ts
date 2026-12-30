import { expect, test, vi } from "vitest";
vi.mock("@google/genai", () => ({ GoogleGenAI: class { models = { generateContent: async ({ config, contents }: any) => {
  if (config.systemInstruction.startsWith("For each claim")) return { text: JSON.stringify({ results: JSON.parse(contents).claims.map((c: any) => ({ id: c.id, supported: true, reason: "" })) }) };
  const mk = (claim: string, slot: string, sentenceId: string, quote: string, polarity = "include") => ({ category: "feature", slot, claim, status: "confirmed", polarity, evidence: [{ sentenceId, quote }], question: "", conflictGroup: "" });
  return { text: JSON.stringify({ items: [mk("Online payments", "features", "s1", "We don't need online payments", "exclude"), mk("Blog", "features", "s2", "Maybe a blog later"), mk("Photos from client", "content", "s3", "I'll send photos"), mk("Shop", "features", "s1", "online shop")] }) };
} }; } }));
test("full pipeline with a stand-in model", async () => {
  process.env.GEMINI_API_KEY = "x"; process.env.GEMINI_MODEL = "m";
  const { POST } = await import("../app/api/analyze/route");
  const res = await (await POST(new Request("http://x", { method: "POST", body: JSON.stringify({ text: "We don't need online payments. Maybe a blog later. I'll send photos." }) }))).json();
  expect(res.mode).toBe("full");
  expect(res.items.map((i: any) => i.status)).toEqual(["confirmed", "unclear", "confirmed"]);
  expect(res.log).toHaveLength(1);
});
