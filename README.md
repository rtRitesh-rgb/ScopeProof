# ScopeProof (a BriefReady project)

Turns one client request into a checked, editable brief and a list of questions.

## Run
1. `npm install`
2. Copy `.env.example` to `.env.local` and add a Gemini API key. Check the model name in Google's docs.
3. `npm test`, then `npm run dev`, and open http://localhost:3000

To deploy, push to GitHub, import into Vercel and set the same two variables.

## How it works
Split sentences, extract with Gemini, verify quotes and apply rules in code, run a support check that can only demote, then assemble the brief from confirmed items.

## Limits
Website checklist only. Rules are keyword based and can demote true requirements. Hinglish is untested. The request limit is per server instance. Drafts are saved only in this browser.

## AI disclosure
First version written with Claude; Gemini is used in the product.
