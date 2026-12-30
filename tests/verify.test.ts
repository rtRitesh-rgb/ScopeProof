import { expect, test } from "vitest";
import { locate, split, verify } from "../lib/verify";
import type { RawItem } from "../lib/types";

const item = (quote: string, extra: Partial<RawItem> = {}): RawItem => ({ category: "feature", slot: "features", claim: "x", status: "confirmed", polarity: "include", evidence: [{ sentenceId: "s1", quote }], question: "", conflictGroup: "", ...extra });
const run = (text: string, i: RawItem) => verify(text, split(text), [i]);

test("abbreviations do not split a sentence", () => expect(split("Budget approx. $2.5k.")).toHaveLength(1));
test("finds a quote despite case and curly quotes", () => expect(locate("We DON’T need it", "don't need")).toEqual({ start: 3, end: 13 }));
test("rejects an invented quote", () => expect(run("Need a site.", item("online shop")).log).toHaveLength(1));
test("demotes a negated include", () => expect(run("We don't need payments.", item("don't need payments")).items[0].status).toBe("unclear"));
test("demotes a hedge", () => expect(run("Maybe a blog later.", item("Maybe a blog later")).items[0].status).toBe("unclear"));
