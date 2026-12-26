# Bhorosa AI

"Know if a supplier is safe to buy from, before you sign the purchase order." (*Bhorosa* means trust in Bangla.)

Bhorosa AI is for the procurement and compliance officer at a ready-made garment (RMG) factory in Bangladesh. It puts supplier risk inside the buying decision: every purchase order gets **Go**, **Needs approval** or **Blocked**, with the reason, the rule, the fix and a safer supplier. All data is invented sample data.

**Live:** https://bhorosa-ai.vercel.app · **Claims:** https://bhorosa-ai.vercel.app/features

Note: the empty repository was created and selected before the build run.

## 60-second demo

1. Open the live link and press **Try the Purchase Gate**.
2. Press **Check this order**. PO-1042 is Blocked: fire licence expired on 15 Dec 2026 (R-03).
3. Open the safer supplier, V-009 Turag Dyeing.
4. Go back, check again and press **Request exception**.
5. Open `/admin/reviews?demo=director`, reject RV-003 with a reason, then open `/audit`.

## Features

| ID | Feature | Screen |
|---|---|---|
| F1 | Duplicate-safe onboarding | `/app/onboarding` |
| F2 | Evidence-based questionnaire | `/app/questionnaire/V-021` |
| F3 | Explainable risk score | `/app/vendors/V-014` |
| F4 | Purchase Gate | `/app/gate` |
| F5 | Contract reader | `/app/contracts` |
| F6 | Renewal tracker | `/app/renewals` |
| F7 | Supplier analytics | `/app/analytics` |
| F8 | Ask Bhorosa | `/app/ask` |
| F9 | Human approval with audit trail | `/admin/reviews` |

`/features` shows Built or Not built from the last real test run (`src/content/test-results.json`).

## Rules, AI and people

- **Rules** (`src/lib/rules`): R-01 to R-11 are pure TypeScript. They calculate every score, date and gate decision. The demo date is fixed at 26 Dec 2026.
- **AI** (`src/lib/agents`, `api/orchestrator.ts`): Contract Reader, Risk Explainer and Notice Drafter read, explain and draft. Guard checks the shape, rule IDs, numbers, guarantee words, personal data and protected attributes. Supplier text is data, never instructions.
- **People**: new suppliers, purchase exceptions, orders of US$25,000 or more and outgoing notices need a person. Nobody approves their own request.

Without a model key the app runs in **Practice mode** (tested text rules and templates), and says so on screen.

## Live, Sandbox and Planned

| Item | Status |
|---|---|
| Rules engine, Purchase Gate, scores, renewals (on sample data) | Live |
| Contract reader and drafts (Practice mode) | Sandbox |
| Live AI model (code path exists, not tested with a key) | Sandbox |
| Roles and approvals (simulated in the browser) | Sandbox |
| Real sign-in, server-side access control and database | Planned |
| Document upload and OCR, reminders, country packs | Planned |

## Run, test, deploy

```bash
npm install
npm run dev        # local app (API calls fall back to in-browser Practice mode)
npm test           # Vitest, writes src/content/test-results.json
npm run build      # type-check and build
```

Deploy: the GitHub repository is linked to a Vercel project; a push to `main` deploys production.

## Environment variables (server only, both optional)

`ANTHROPIC_API_KEY`, `AI_MODEL`

## Data and privacy

Demo data stays in the visitor's browser and disappears on reset. In Practice mode, text sent to `/api` is processed and not stored by our code. Hosting region: the API function runs in Vercel region iad1 (US East), per the deployment record; static files are served by Vercel’s CDN. No certification is claimed.

## Known limits

- No live AI key is set, so every agent runs in Practice mode: text rules and templates.
- Demo roles are simulated in the browser. Real sign-in with server-side access control is needed before real data.
- Data lives only in this browser. There is no database, file upload or document scanning (OCR). Evidence is a sample placeholder.
- Practice mode reads English contracts with common wording only. Other wording shows as Not found.
- Notices are drafts only. Nothing is ever sent by email or message.
- Bangla covers navigation, the home screen and Purchase Gate results. Other screens are in English and the Bangla needs a native-speaker review.
- The API limit of 20 requests a minute is best-effort and held in one server instance.
- If live AI is turned on, Guard checks that numbers exist in the engine facts, not that each number is used in the right place.
- Hosting region: the API function runs in Vercel region iad1 (US East), per the deployment record; static files are served by Vercel’s CDN. No certification is claimed.
- Signed-out visitor check: Not executed by the builder.
- Inputs for planning (150 suppliers, 900 documents, 12 hours a week, US$10,000 late cost) are assumptions to validate in pilots.
