"use client";
import { useEffect, useState } from "react";
import Welcome from "./welcome";
import { fields, LABEL, questions, READINGS, slotStatus } from "../lib/checklist";
import { formScript, message } from "../lib/form";
import { SLOTS, type Result, type Span } from "../lib/types";

const SAMPLES: Record<string, string> = {
  "Vague request": "Need a modern website quickly. We don't need online payments. Maybe a blog later. I'll send photos.",
  "Changed mind": "We need Home and Contact pages. Add a blog. Actually scratch that, no blog. No rush, but it must be live before Monday.",
  "Hinglish": "Website modern chahiye, payment gateway zaroori hai, budget 25k ke aas-paas.",
};

export default function Page() {
  const [text, setText] = useState("");
  const [source, setSource] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [spans, setSpans] = useState<Span[]>([]);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [picks, setPicks] = useState<Record<number, string>>({});
  const [copied, setCopied] = useState("");
  const [tab, setTab] = useState("Review");
  const [chosen, setChosen] = useState<Record<string, boolean>>({});

  const [guide, setGuide] = useState(false);
  const [reply, setReply] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem("scopeproof-draft") ?? "null");
      if (d) { setText(d.text); setSource(d.source); setResult(d.result); setEdits(d.edits); setPicks(d.picks); setChosen(d.chosen); }
      if (!localStorage.getItem("scopeproof-seen")) setGuide(true);
    } catch { setGuide(true); }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem("scopeproof-draft", JSON.stringify({ text, source, result, edits, picks, chosen })); } catch { /* saving is optional */ }
  }, [loaded, text, source, result, edits, picks, chosen]);

  const closeGuide = () => { setGuide(false); try { localStorage.setItem("scopeproof-seen", "1"); } catch {} };

  async function analyze(input = text, keep = false) {
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: input }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data); setSource(input); setText(input); setSpans([]); setCopied(""); setChosen({}); setReply(""); setTab("Review"); setFilter("all");
      if (!keep) { setEdits({}); setPicks({}); }
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not analyse. Your text is still here, so try again.");
    } finally { setBusy(false); }
  }

  const copy = async (name: string, value: string) => {
    try { await navigator.clipboard.writeText(value); setCopied(name); } catch { setError("Copy failed. Select the text and copy it."); }
  };

  const items = result?.items ?? [];
  const full = result?.mode === "full";
  const brief = fields(items);
  const readings = READINGS.map((r, i) => ({ ...r, i, word: source.match(r.re)?.[0] })).filter(r => r.word);
  const asks = [
    ...readings.filter(r => picks[r.i]).map(r => ({ q: `When you say "${r.word}", what do you mean?`, options: [r.a, r.b], multi: true })),
    ...questions(items),
  ];
  const picked = asks.filter((x, n) => chosen[x.q] ?? n < 5);
  const briefText = () => brief.map(f => `${f.label}${f.key in edits ? " (added by you)" : ""}: ${edits[f.key] ?? f.value}`).join("\n");
  const download = () => {
    const url = URL.createObjectURL(new Blob([`# Project brief\n\n${briefText().replace(/\n/g, "\n\n")}\n\n## Open questions\n\n${picked.map(x => `- ${x.q}`).join("\n")}\n`], { type: "text/markdown" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "scopeproof-brief.md" });
    link.click(); URL.revokeObjectURL(url);
  };
  const clear = () => { setText(""); setSource(""); setResult(null); setError(""); setEdits({}); setPicks({}); setChosen({}); setReply(""); };
  const addReply = () => {
    const next = `${source}\n${reply.trim()}`;
    if (next.length > 5000) setError("The request and answers together exceed 5,000 characters. Shorten the answers.");
    else analyze(next, true);
  };
  const missing = SLOTS.filter(k => slotStatus(items, k) === "missing");
  const confirmed = items.filter(i => i.status === "confirmed").length;
  const demoted = items.filter(i => i.reason);
  const shown = items.filter(i => filter === "all" || i.status === filter);
  const filled = brief.filter(f => (edits[f.key] ?? f.value) !== "To be confirmed").length;

  // Colour every quoted passage by status, and outline the one the user selected.
  const marked = () => {
    const all = items.flatMap(i => i.spans.map(p => ({ ...p, status: i.status })));
    const cuts = [...new Set([0, source.length, ...[...all, ...spans].flatMap(p => [p.start, p.end])])].sort((a, b) => a - b);
    return cuts.slice(0, -1).map((start, n) => {
      const end = cuts[n + 1], part = source.slice(start, end);
      const inside = (p: Span) => p.start <= start && p.end >= end;
      const own = all.filter(inside), focus = spans.some(inside);
      if (!own.length && !focus) return part;
      const status = own.some(p => p.status === "unclear") ? "unclear" : own.length ? "confirmed" : "plainmark";
      return <mark key={start} className={`${status}${focus ? " focus" : ""}`}>{part}</mark>;
    });
  };

  return (
    <main className="mx-auto max-w-6xl p-5">
      <Welcome open={guide} onClose={closeGuide} onDemo={() => setText(SAMPLES["Vague request"])} />
      <header className="top">
        <div><h1>ScopeProof</h1><p className="text-sm">A BriefReady project</p></div>
        <button className="ghost" onClick={() => setGuide(true)}>How it works</button>
      </header>
      <p className="lead">See what your client really said, and what you still need to ask.</p>
      <div className="card">
        <label htmlFor="req">Client request</label>
        <textarea id="req" rows={4} maxLength={5000} value={text} onChange={e => setText(e.target.value)} placeholder="Paste the client’s message here" />
        <div className="flex justify-between gap-3 text-sm flex-wrap">
          <span>Your text is sent to Google’s Gemini. Do not paste confidential details.</span><span>{text.length} / 5,000</span>
        </div>
        <div className="flex gap-3 mt-2">
          <button onClick={() => analyze()} disabled={busy || !text.trim()}>{busy ? "Analysing…" : "Analyse request"}</button>
          <button className="ghost" onClick={clear}>Clear</button>
        </div>
        {busy && <p role="status" className="mt-2">Reading the request, matching quotes and double-checking confirmed items. This can take up to a minute.</p>}
      </div>
      {!result && !busy && (
        <section>
          <h2>Or run a sample</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {Object.entries(SAMPLES).map(([name, value]) => (
              <button key={name} className="sample" onClick={() => analyze(value)}><b>{name}</b><span>“{value}”</span></button>
            ))}
          </div>
        </section>
      )}
      {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
      {result && (
        <>
          {!full && <div role="alert" className="item unclear mt-4"><b>The AI analysis did not run.</b> {result.why} Nothing was analysed or confirmed.</div>}
          {full && (
            <>
              <div className="tiles">
                {[["confirmed", confirmed, "Confirmed"], ["unclear", items.length - confirmed, "Unclear"]].map(([key, n, label]) => (
                  <button key={key} className={`tile ${key}`} aria-pressed={filter === key} onClick={() => { setFilter(filter === key ? "all" : String(key)); setTab("Review"); }}><b>{n}</b>{label}</button>
                ))}
                <button className="tile missing" onClick={() => setTab("Ask the client")}><b>{missing.length}</b>Missing, ask the client</button>
              </div>
              <details className="card">
                <summary>How this was checked: {items.length} items kept, {demoted.length} marked down, {result.log.length} rejected</summary>
                <p className="mt-2">Each kept item has a quote found in the request. Rules and a second AI check can only lower certainty. Review the results yourself, because these checks can miss things.</p>
                <ul className="list-disc pl-5">
                  {demoted.map(i => <li key={i.id}>{i.claim}: {i.reason}</li>)}
                  {result.log.map((l, n) => <li key={n}>Rejected “{l.claim}”: {l.reason}</li>)}
                </ul>
              </details>
            </>
          )}
          <nav className="tabs" aria-label="Steps">
            {["Review", "Brief", "Ask the client"].map(t => <button key={t} aria-current={tab === t ? "step" : undefined} onClick={() => setTab(t)}>{t}{t === "Brief" ? ` (${filled}/${brief.length} filled)` : t === "Ask the client" ? ` (${picked.length})` : ""}</button>)}
          </nav>

          {tab === "Review" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="lg:sticky lg:top-4 self-start">
                <h2>Original request</h2>
                {full && <p className="text-sm mb-2"><mark className="confirmed">Confirmed</mark> <mark className="unclear">Unclear</mark> Plain text was not used.</p>}
                <div className="source">{marked()}</div>
                <h2>Coverage map</h2>
                <ul>{result.sentences.map(s => {
                  const used = items.some(i => i.spans.some(p => p.start < s.end && p.end > s.start));
                  return <li key={s.id}><button className="plain text-left" onClick={() => setSpans([s])}>{!full ? "Not analysed" : used ? "✓ Used" : "○ Not used"}: {s.text}</button></li>;
                })}</ul>
              </section>
              <section>
                <h2>What the client said</h2>
                {filter !== "all" && <button className="ghost mb-2" onClick={() => setFilter("all")}>Show all items</button>}
                {shown.map(i => (
                  <button key={i.id} className={`item ${i.status}`} onClick={() => setSpans(i.spans)}>
                    <span className="tag">{i.status === "confirmed" ? "Confirmed" : "Unclear"}{i.polarity === "exclude" ? ", excluded" : ""}</span>
                    <b>{i.claim}</b>
                    <span className="quote">{i.spans.map(p => `“${source.slice(p.start, p.end)}”`).join(" and ")}</span>
                    {i.reason && <span className="text-sm">Why: {i.reason}</span>}
                  </button>
                ))}
                {full && <><h2>Nobody said</h2><ul className="chips">{missing.map(k => <li key={k}>{LABEL[k]}</li>)}</ul></>}
              </section>
            </div>
          )}

          {tab === "Brief" && (
            <section>
              <h2>Editable brief</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {brief.map(f => (
                  <div key={f.key}>
                    <label htmlFor={f.key}>{f.label}</label>
                    <span className="tag ml-2">{f.key in edits ? "Added by you" : f.value === "To be confirmed" ? "To be confirmed" : "From client"}</span>
                    {f.key in edits && <button className="plain ml-2" onClick={() => { const next = { ...edits }; delete next[f.key]; setEdits(next); }}>Revert</button>}
                    <textarea id={f.key} rows={Math.max(2, f.value.split("\n").length)} value={edits[f.key] ?? f.value} onChange={e => setEdits({ ...edits, [f.key]: e.target.value })} />
                  </div>
                ))}
              </div>
              <div className="flex gap-3 mt-3">
                <button onClick={() => copy("brief", briefText())}>{copied === "brief" ? "Brief copied" : "Copy brief"}</button>
                <button className="ghost" onClick={download}>Download brief</button>
                <button className="ghost" onClick={() => window.print()}>Print or save as PDF</button>
              </div>
            </section>
          )}

          {tab === "Ask the client" && (
            <section className="max-w-3xl">
              {readings.length > 0 && <h2>Words to pin down</h2>}
              {readings.map(r => (
                <label key={r.i} className="item unclear block">
                  <input type="checkbox" checked={!!picks[r.i]} onChange={e => setPicks({ ...picks, [r.i]: e.target.checked ? "yes" : "" })} /> Ask what “{r.word}” means: {r.a}, {r.b}, or something else
                </label>
              ))}
              <h2>Choose questions ({picked.length} selected)</h2>
              {asks.map((x, n) => (
                <label key={x.q} className="item block">
                  <input type="checkbox" checked={chosen[x.q] ?? n < 5} onChange={e => setChosen({ ...chosen, [x.q]: e.target.checked })} /> {x.q}
                  {x.options.length > 0 && <span className="block text-sm ml-5">Choices: {x.options.join(", ")}</span>}
                </label>
              ))}
              <div className="flex gap-3 mt-3 flex-wrap">
                <button disabled={!picked.length} onClick={() => copy("message", message(picked))}>{copied === "message" ? "Message copied" : "Copy as message"}</button>
                <button disabled={!picked.length} onClick={() => copy("form", formScript(picked))}>{copied === "form" ? "Script copied" : "Copy Google Form script"}</button>
              </div>
              <h2>Client replied?</h2>
              <label htmlFor="reply">Paste the answers with their topic, for example “Pages: Home and Contact”.</label>
              <textarea id="reply" rows={4} value={reply} onChange={e => setReply(e.target.value)} />
              <button disabled={busy || !reply.trim()} onClick={addReply}>{busy ? "Analysing…" : "Add answers and analyse again"}</button>
              <details className="mt-3">
                <summary>How to make the Google Form</summary>
                <ol className="list-decimal pl-5">
                  <li>Open <a className="underline" href="https://script.google.com" target="_blank" rel="noreferrer">script.google.com</a> and start a new project.</li>
                  <li>Replace the code with the copied script and save.</li>
                  <li>Press Run and allow access to your Forms and Sheets.</li>
                  <li>Copy the client link from the log. Test it in a private window before sending.</li>
                  <li>Paste the client’s answers into the “Client replied?” box.</li>
                </ol>
              </details>
            </section>
          )}
        </>
      )}
      <div className="print-only">
        <h1>Project brief</h1>
        {brief.map(f => <p key={f.key}><b>{f.label}{f.key in edits ? " (added by you)" : ""}:</b> {edits[f.key] ?? f.value}</p>)}
        <h2>Open questions</h2>
        <ul>{picked.map(x => <li key={x.q}>{x.q}</li>)}</ul>
      </div>
    </main>
  );
}
