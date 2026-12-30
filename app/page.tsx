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
      setResult(data); setSource(input); setText(input); setSpans([]); setCopied(""); setChosen({}); setReply(""); setTab("Review");
      if (!keep) { setEdits({}); setPicks({}); }
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not analyse. Your text is still here, so try again.");
    } finally { setBusy(false); }
  }

  const copy = async (name: string, value: string) => {
    try { await navigator.clipboard.writeText(value); setCopied(name); } catch { setError("Copy failed. Select the text and copy it."); }
  };

  const marked = () => {
    const out: React.ReactNode[] = []; let at = 0;
    [...spans].sort((a, b) => a.start - b.start).forEach((s, i) => {
      if (s.start < at) return;
      out.push(source.slice(at, s.start), <mark key={i}>{source.slice(s.start, s.end)}</mark>); at = s.end;
    });
    return [...out, source.slice(at)];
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
  const count = (s: string) => SLOTS.filter(k => slotStatus(items, k) === s).length;

  return (
    <main className="mx-auto max-w-6xl p-5">
      <Welcome open={guide} onClose={closeGuide} onDemo={() => setText(SAMPLES["Vague request"])} />
      <div className="flex justify-between items-start gap-3">
        <div><h1>ScopeProof</h1><p className="text-sm">A BriefReady project</p></div>
        <button className="plain" onClick={() => setGuide(true)}>How it works</button>
      </div>
      <p className="mb-3">Paste one client request. Nothing counts as confirmed without the client’s words.</p>
      <label htmlFor="req">Client request</label>
      <textarea id="req" rows={5} maxLength={5000} value={text} onChange={e => setText(e.target.value)} />
      <p className="text-sm">Your text is sent to Google’s Gemini. Do not paste confidential details.</p>
      <div className="flex gap-3 mt-2">
        <button onClick={() => analyze()} disabled={busy || !text.trim()}>{busy ? "Analysing…" : "Analyse request"}</button>
        <select aria-label="Load a sample request" value="" onChange={e => setText(SAMPLES[e.target.value])}>
          <option value="" disabled>Load a sample…</option>
          {Object.keys(SAMPLES).map(k => <option key={k}>{k}</option>)}
        </select>
        <button className="plain" onClick={clear}>Clear</button>
      </div>
      {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
      {result && (
        <>
          {!full && <div role="alert" className="item unclear mt-4"><b>The AI analysis did not run.</b> {result.why} Nothing was analysed or confirmed.</div>}
          <nav className="tabs" aria-label="Steps">
            {["Review", "Brief", "Ask the client"].map(t => <button key={t} aria-current={tab === t ? "step" : undefined} onClick={() => setTab(t)}>{t}</button>)}
          </nav>

          {tab === "Review" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="lg:sticky lg:top-4 self-start">
                <h2>Original request</h2>
                <div className="source">{marked()}</div>
                <h2>Coverage map</h2>
                <ul>{result.sentences.map(s => {
                  const used = items.some(i => i.spans.some(p => p.start < s.end && p.end > s.start));
                  return <li key={s.id}><button className="plain text-left" onClick={() => setSpans([s])}>{!full ? "Not analysed" : used ? "✓ Used" : "○ Not used"}: {s.text}</button></li>;
                })}</ul>
              </section>
              <section>
                <h2>What the client said</h2>
                {full && <p className="mb-2">Checklist: {count("confirmed")} confirmed, {count("unclear")} unclear, {count("missing")} missing</p>}
                {items.map(i => (
                  <div key={i.id} className={`item ${i.status}`}>
                    <button className="plain text-left" onClick={() => setSpans(i.spans)}>{i.status === "confirmed" ? "Confirmed" : "Unclear"}{i.polarity === "exclude" ? " (excluded)" : ""}: {i.claim}</button>
                    <p className="text-sm">{i.spans.map(p => `“${source.slice(p.start, p.end)}”`).join(" and ")}</p>
                    {i.reason && <p className="text-sm">{i.reason}</p>}
                  </div>
                ))}
                {full && <p>Missing: {SLOTS.filter(s => slotStatus(items, s) === "missing").map(s => LABEL[s]).join(", ") || "nothing on the checklist"}</p>}
                {result.log.length > 0 && <details className="mt-4"><summary>Checks log ({result.log.length})</summary><ul>{result.log.map((l, n) => <li key={n}>{l.claim}: {l.reason}</li>)}</ul></details>}
              </section>
            </div>
          )}

          {tab === "Brief" && (
            <section>
              <h2>Editable brief</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {brief.map(f => (
                  <div key={f.key}>
                    <label htmlFor={f.key}>{f.label}{f.key in edits && " (added by you)"}</label>
                    {f.key in edits && <button className="plain ml-2" onClick={() => { const next = { ...edits }; delete next[f.key]; setEdits(next); }}>Revert</button>}
                    <textarea id={f.key} rows={Math.max(2, f.value.split("\n").length)} value={edits[f.key] ?? f.value} onChange={e => setEdits({ ...edits, [f.key]: e.target.value })} />
                  </div>
                ))}
              </div>
              <div className="flex gap-3 mt-3">
                <button onClick={() => copy("brief", briefText())}>{copied === "brief" ? "Brief copied" : "Copy brief"}</button>
                <button onClick={download}>Download brief</button>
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
    </main>
  );
}
