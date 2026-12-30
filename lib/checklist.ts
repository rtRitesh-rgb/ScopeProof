import { SLOTS, type Checked } from "./types";

export const LABEL: Record<string, string> = { purpose: "Purpose", audience: "Audience", pages: "Pages", features: "Features", content: "Content provider", design: "Design", deadline: "Deadline", budget: "Budget", hosting: "Hosting", revisions: "Revisions", done: "Definition of done", other: "Other details" };
const ASK: Record<string, string> = { purpose: "What should the website achieve?", audience: "Who will use it?", pages: "Which pages do you need?", features: "Which features must be in the first version?", content: "Who will provide the text, images and logo, and by when?", design: "Do you have brand colours or example sites you like?", deadline: "What date must it be live?", budget: "What budget have you set?", hosting: "Do you already have a domain and hosting?", revisions: "How many rounds of changes do you expect?", done: "What must be true for you to call the project finished?" };
const ORDER = ["pages","features","deadline","budget","content","done","design","purpose","audience","hosting","revisions"];

export const READINGS = [
  { re: /\bmodern\b/i, a: "a refreshed visual style", b: "new interactive features" },
  { re: /\bsimple\b/i, a: "only a few pages", b: "a plain visual style" },
  { re: /\b(quickly|quick|asap)\b/i, a: "everything by a set date", b: "a small first version, the rest later" },
  { re: /\bprofessional\b/i, a: "a formal visual style", b: "business information and enquiry options" },
  { re: /\buser[- ]friendly\b/i, a: "easy to find things", b: "easy to use on a phone" },
];

export const slotStatus = (items: Checked[], slot: string) => {
  const own = items.filter(i => i.slot === slot);
  return !own.length ? "missing" : own.some(i => i.status === "unclear") ? "unclear" : "confirmed";
};

export function fields(items: Checked[]) {
  const ok = items.filter(i => i.status === "confirmed");
  const list = (x: Checked[]) => x.map(i => i.claim).join("; ") || "To be confirmed";
  return [
    ...[...SLOTS, "other"].map(s => ({ key: s, label: LABEL[s], value: list(ok.filter(i => i.slot === s && i.polarity === "include")) })),
    { key: "out", label: "Out of scope", value: list(ok.filter(i => i.polarity === "exclude")) },
    { key: "checklist", label: "Deliverables checklist", value: ok.filter(i => i.polarity === "include" && ["deliverable","feature"].includes(i.category)).map(i => `[ ] ${i.claim}`).join("\n") || "To be confirmed" },
  ];
}

export type Ask = { q: string; options: string[]; multi: boolean };

const OPTIONS: Record<string, string[]> = {
  pages: ["Home", "About", "Services", "Contact", "Gallery", "Blog"],
  features: ["Contact form", "WhatsApp button", "Online payments", "Booking", "Customer login", "Search"],
  deadline: ["Within 2 weeks", "Within a month", "Within 3 months", "Flexible"],
  budget: ["I have a fixed amount", "I have a range", "I need an estimate first"],
  content: ["I will provide it", "Please create it", "We will share the work"],
  done: ["Agreed pages are live", "Enquiries reach me", "I approve the final design"],
  design: ["I have a logo and brand colours", "I will share example sites", "Please suggest options"],
  purpose: ["Get enquiries", "Sell products", "Show my work", "Share information"],
  audience: ["Local customers", "Customers across the country", "Other businesses", "Existing members"],
  hosting: ["I have both", "Domain only", "Neither"],
  revisions: ["1 round", "2 rounds", "3 rounds"],
};
const MULTI = ["pages", "features", "done", "purpose", "audience"];

export function questions(items: Checked[]): Ask[] {
  const conflicts = [...new Set(items.map(i => i.conflictGroup).filter(Boolean))].map(g => {
    const claims = items.filter(i => i.conflictGroup === g).map(i => i.claim);
    return { q: `These statements may conflict: "${claims.join('" and "')}". Which should we follow?`, options: claims.length > 1 ? claims : [], multi: false };
  });
  const excluded = items.filter(i => i.polarity === "exclude" && i.status === "confirmed").map(i => i.claim.toLowerCase());
  const rest = ORDER.filter(s => slotStatus(items, s) !== "confirmed").map(s => ({
    q: items.find(i => i.slot === s && i.status === "unclear" && !i.conflictGroup && i.question)?.question || ASK[s],
    options: [...OPTIONS[s].filter(o => !excluded.some(x => x.includes(o.toLowerCase()))), "Not sure yet"],
    multi: MULTI.includes(s),
  }));
  const other = items.filter(i => i.slot === "other" && i.status === "unclear" && !i.conflictGroup && i.question).map(i => ({ q: i.question, options: [], multi: false }));
  return [...conflicts, ...rest, ...other];
}
