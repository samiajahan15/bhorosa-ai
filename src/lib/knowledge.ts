export interface Rule { id: string; title: string; text: string; tags: string[]; source: string }
const src = 'Bhorosa procurement policy (sample)';
export const RULES: Rule[] = [
  { id: 'R-01', title: 'Required documents', text: 'All suppliers need a trade licence, BIN certificate, fire licence and group insurance certificate. Dyeing and washing also need an ECC and a chemical inventory declaration.', tags: ['document', 'documents', 'required', 'need', 'needs', 'licence', 'certificate', 'ecc', 'missing'], source: src },
  { id: 'R-02', title: 'Document risk', text: 'Each missing or expired document adds 25 points and each document expiring within 30 days adds 10, up to 100. A document with no expiry date counts as missing, except the BIN certificate and chemical inventory declaration.', tags: ['expiring', 'expiry', 'document', 'documents', 'paperwork'], source: src },
  { id: 'R-03', title: 'Critical hold', text: 'An expired or missing fire licence, or ECC where required, puts the supplier on Hold whatever the score is.', tags: ['hold', 'blocked', 'block', 'fire', 'licence', 'ecc', 'expired'], source: src },
  { id: 'R-04', title: 'Questionnaire score', text: '12 questions. Q1 to Q4 weigh 3, others 1. A Yes on Q1 to Q4 without evidence counts as half. Answers older than 12 months are stale and capped at 50.', tags: ['questionnaire', 'evidence', 'answer', 'answers', 'question', 'stale'], source: src },
  { id: 'R-05', title: 'Risk score', text: 'Risk = 30% documents, 20% delivery, 15% quality, 15% spend share and 20% questionnaire gap. Low 0 to 29, Medium 30 to 59, High 60 to 100.', tags: ['risk', 'score', 'rating', 'high', 'medium', 'low', 'delivery', 'defect'], source: src },
  { id: 'R-06', title: 'Purchase Gate', text: 'Hold means Blocked. High risk, or an order of US$25,000 or more, needs director approval. Otherwise Go, and Medium adds a condition to review the top risk factor.', tags: ['gate', 'order', 'po', 'purchase', 'approval', 'buy', 'safer'], source: src },
  { id: 'R-07', title: 'Contract notice date', text: 'Notice date is the end date minus the notice days. It is red with 30 days or fewer left and Missed when past.', tags: ['notice', 'renewal', 'renew', 'contract', 'deadline', 'end'], source: src },
  { id: 'R-08', title: 'Contract checks', text: 'Look for end date, notice period, auto-renewal, liability cap, audit right, subcontracting consent and data protection. Missing items show Not found, please review.', tags: ['contract', 'clause', 'audit', 'liability', 'subcontracting', 'data'], source: src },
  { id: 'R-09', title: 'True unit cost', text: 'True cost = price x (1 + defect rate) + late share x late cost per unit.', tags: ['cost', 'price', 'cheaper', 'quote', 'saving'], source: src },
  { id: 'R-10', title: 'Duplicates', text: 'The same BIN is blocked as a duplicate. A similar name gets a warning.', tags: ['duplicate', 'bin', 'same', 'onboard', 'onboarding'], source: src },
  { id: 'R-11', title: 'Separation of duties', text: 'The person who requests an exception cannot approve it. An approved exception ends after 14 days.', tags: ['exception', 'approve', 'requester', 'override', 'duties'], source: src },
];
export const RULE_IDS = new Set(RULES.map((r) => r.id));
export function matchRules(text: string): Rule[] {
  const words = text.toLowerCase().match(/[a-z]+|r-\d\d/g) ?? [];
  return RULES.map((rule) => ({ rule, score: words.filter((w) => rule.tags.includes(w) || w === rule.id.toLowerCase()).length }))
    .filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3).map((x) => x.rule);
}
