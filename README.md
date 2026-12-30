# ScopeProof (a BriefReady project)

# ScopeProof

**Turn vague client project requests into verified, quote-backed briefs, deliverables checklists, and prioritised follow-up questions.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-scopeproof--xi.vercel.app-000000?style=flat-square&logo=vercel)](https://scopeproof-xi.vercel.app/)
[![Team](https://img.shields.io/badge/Team-Revera_BT-blue?style=flat-square)](#participant--contribution)
[![Round](https://img.shields.io/badge/Hackathon-Round_2_Submission-success?style=flat-square)](#hackathon-timeline)

---

## Overview

ScopeProof takes a single messy or ambiguous client request and converts it into three structured, actionable views:

1. **Review** — Side-by-side comparison of the original client message and the structured extraction, with every item labeled **Confirmed**, **Unclear**, or **Missing** and anchored to exact client quotes.
2. **Brief** — An editable project brief and deliverables checklist where manual changes are clearly tagged `added by you` with full revert, copy, and download support.
3. **Ask the client** — Prioritised clarification questions (including two-readings choices for vague wording), ready to export as a direct message or a Google Form script.

Built as a solo entry (**Revera BT — Ritesh Kumar Yadav**) for the BriefReady problem statement, ScopeProof prioritizes epistemic discipline: **it never invents scope, rejects fabricated quotes, and refuses to confirm items when the AI API fails.**

---

## Live Links

| Item | Link |
| :--- | :--- |
| **Working Product** | [https://scopeproof-xi.vercel.app/](https://scopeproof-xi.vercel.app/) |
| **Source Code** | [https://github.com/rtRitesh-rgb/ScopeProof](https://github.com/rtRitesh-rgb/ScopeProof) |

---

## Completed Features (Round 2)

- **Side-by-side original request and structured review** — Displays the raw client message alongside the structured analysis so every claim can be verified directly against the source wording.
- **Verified Gemini extraction with Zod validation** — Extracts deliverables, features, constraints, timeline, and responsibilities via server-side Gemini API structured JSON output (`live Gemini check: passed`).
- **Confirmed, Unclear, and Missing labels** — Separates settled requirements from ambiguous statements using exact client quotes, paired with a built-in website decision checklist to catch unmentioned scope gaps.
- **Deterministic evidence & conflict gate** — Rejects invented quotes, flags hedges and negations, runs a demotion-only second verification pass on `Confirmed` items, and detects contradicting statements.
- **Coverage map & click-to-highlight** — Tracks every sentence as used or unused so nothing is silently dropped, and highlights exact source phrases when clicking any extracted item.
- **Editable brief & checklist** — Allows direct edits tagged `added by you`, with revert, copy, download, and browser-saved draft persistence.
- **Prioritised client questions** — Orders open gaps, offers two-readings interpretations (plus *"Something else"*) for common vague terms without altering item status, and exports as a message or Google Form script.
- **Resilient re-analysis** — Includes a reply box to paste client answers and re-analyse, backed by retries, a configurable backup model, clear error reasons, and a zero-confirmation rules-only fallback mode.

---

## Technology & Architecture

| Layer | Details |
| :--- | :--- |
| **Frontend / Framework** | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| **AI & Models** | Server-side Gemini API with structured JSON output (configurable main & backup models) |
| **Validation & Testing** | Zod 4, Vitest 4 |
| **Storage & Privacy** | No database; drafts persist in local browser storage until cleared. Privacy notice shown before sending text to Gemini. |
| **Deployment** | Vercel (API key kept strictly server-side; 5,000-character input cap; per-instance rate limiting) |
| **Optional Integration** | Google Forms (no account connection required; exports a runnable script) |

### 3-Pass Verification Pipeline

```text
Client Request (≤ 5,000 chars)
  → 1. Sentence Split & Gemini Structured Extraction (with exact quotes)
  → 2. Zod 4 Schema Validation
  → 3. Deterministic Code Check (reject invented quotes, apply hedge/negation/conflict rules)
  → 4. Demotion-Only Gemini Support Pass (re-checks Confirmed items; can only demote, never promote)
  → 5. Output Assembly (Review | Brief | Ask the client tabs)
