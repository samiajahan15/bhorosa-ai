export const LIMITS = [
  'No live AI key is set, so every agent runs in Practice mode: text rules and templates.',
  'Demo roles are simulated in the browser. Real sign-in with server-side access control is needed before real data.',
  'Data lives only in this browser. There is no database, file upload or document scanning (OCR). Evidence is a sample placeholder.',
  'Practice mode reads English contracts with common wording only. Other wording shows as Not found.',
  'Notices are drafts only. Nothing is ever sent by email or message.',
  'Bangla covers navigation, the home screen and Purchase Gate results. Other screens are in English and the Bangla needs a native-speaker review.',
  'The API limit of 20 requests a minute is best-effort and held in one server instance.',
  'If live AI is turned on, Guard checks that numbers exist in the engine facts, not that each number is used in the right place.',
  'Hosting region: the API function runs in Vercel region iad1 (US East), per the deployment record; static files are served by Vercel’s CDN. No certification is claimed.',
  'Signed-out visitor check: Not executed by the builder.',
  'Inputs for planning (150 suppliers, 900 documents, 12 hours a week, US$10,000 late cost) are assumptions to validate in pilots.',
];
export const STATUS = [
  ['Rules engine R-01 to R-11', 'Live', 'Tested code in the browser and server'], ['Purchase Gate, scores, renewals', 'Live', 'On sample data'],
  ['Contract reader and drafts', 'Sandbox', 'Practice mode text rules'], ['Live AI model', 'Sandbox', 'Code path exists, not tested with a key'],
  ['Roles and approvals', 'Sandbox', 'Simulated in the browser'], ['Real sign-in and database', 'Planned', 'Needed before real data'],
  ['Document upload and OCR', 'Planned', ''], ['Email and WhatsApp reminders', 'Planned', ''], ['Country packs', 'Planned', ''],
];
export const CLAIMS = [
  { id: 'F1', title: 'Duplicate-safe onboarding', to: '/app/onboarding?demo=officer', where: '/app/onboarding', act: 'click "Load sample: Padma Trim Ltd", then "Check supplier"', see: '"Blocked: same BIN as V-021 Padma Trims" with rule R-10 and a list of missing documents' },
  { id: 'F2', title: 'Evidence-based questionnaire', to: '/app/questionnaire/V-021?demo=officer', where: '/app/questionnaire/V-021', act: 'click "Attach sample evidence" on Q4', see: 'score changes from 85 to 93 with the reason' },
  { id: 'F3', title: 'Explainable risk score', to: '/app/vendors/V-014', where: '/app/vendors/V-014', act: 'click "What if: fire licence renewed"', see: '54 on Hold becomes 46 with no Hold, and five factor bars showing what changed' },
  { id: 'F4', title: 'Purchase Gate', to: '/app/gate?demo=officer&po=PO-1042', where: '/app/gate', act: 'choose PO-1042 (V-014, US$18,000), click "Check this order"', see: '"Blocked", the expired fire licence and date, rule R-03, the fix, and V-009 as a safer option' },
  { id: 'F5', title: 'Contract reader', to: '/app/contracts', where: '/app/contracts', act: 'click "Load Karnaphuli sample", then "Read contract"', see: 'end date, 90-day notice, 31 Dec 2026 notice date, missing audit right, each with the source sentence, and a warning for a hidden instruction in the text' },
  { id: 'F6', title: 'Renewal tracker', to: '/app/renewals?demo=officer', where: '/app/renewals', act: 'click "Draft notice" on V-007', see: '"5 days left" and a draft letter in the review queue marked "Not sent"' },
  { id: 'F7', title: 'Supplier analytics', to: '/app/analytics', where: '/app/analytics', act: 'click "Compare true cost" for dyeing', see: 'V-009 is cheaper at US$2.52 against US$2.57, saving US$2,000 on 40,000 kg' },
  { id: 'F8', title: 'Ask Bhorosa', to: '/app/ask', where: '/app/ask', act: 'click "Why is V-014 on hold?"', see: 'an answer citing R-03 with dates, confidence, a "Why?" panel and a live or practice label' },
  { id: 'F9', title: 'Human approval with audit trail', to: '/admin/reviews?demo=director', where: '/admin/reviews', act: 'reject item RV-003 with a reason', see: 'status changes and the same decision appears at the top of /audit' },
];
