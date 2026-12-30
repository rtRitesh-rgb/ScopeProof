"use client";
import { useEffect, useRef, useState } from "react";

const STEPS = [
  ["Welcome to ScopeProof", "Turn a vague client request into a project brief you can check. Nothing is marked Confirmed unless the client’s words support it."],
  ["1. Paste and analyse", "Paste one request, or pick a sample, then press Analyse request. Do not paste confidential details, because the text is sent to Google’s Gemini."],
  ["2. Review", "Green items are Confirmed and amber items are Unclear. Click one to highlight the client’s words. The coverage map shows sentences that were not used. Missing lists what nobody said."],
  ["3. Brief", "Edit any field. Your edits are labelled “added by you” and can be reverted. Copy or download the brief when ready."],
  ["4. Ask the client", "Choose questions, then copy a message or a Google Form script. Paste the client’s answers to analyse again. Your work is saved in this browser until you press Clear."],
];

export default function Welcome({ open, onClose, onDemo }: { open: boolean; onClose: () => void; onDemo: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (open) { setStep(0); ref.current?.showModal(); } else ref.current?.close();
  }, [open]);
  const last = step === STEPS.length - 1;
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="guide-title">
      <p className="text-sm">Step {step + 1} of {STEPS.length}</p>
      <h2 id="guide-title">{STEPS[step][0]}</h2>
      <p>{STEPS[step][1]}</p>
      <div className="flex gap-3 mt-4 flex-wrap">
        {step > 0 && <button className="plain" onClick={() => setStep(step - 1)}>Back</button>}
        {!last && <button onClick={() => setStep(step + 1)}>Next</button>}
        {last && <button onClick={() => { onDemo(); onClose(); }}>Try a sample</button>}
        <button className="plain" onClick={onClose}>{last ? "Close" : "Skip"}</button>
      </div>
    </dialog>
  );
}
