import type { Category, Doc, DocType, Questionnaire, Vendor, Answer } from '../../data/schema.js';
import { DEMO_DATE, addDays, daysFrom, fmtDate } from './dates.js';
export * from './dates.js';

export const roundHalfUp = (x: number) => Math.floor(x + 0.5 + 1e-9);
export const DOC_LABEL: Record<DocType, string> = {
  trade_licence: 'Trade licence', bin_certificate: 'BIN certificate', fire_licence: 'Fire licence',
  group_insurance: 'Group insurance certificate', ecc: 'Environmental clearance certificate (ECC)',
  chemical_declaration: 'Chemical inventory declaration',
};
const NO_EXPIRY: DocType[] = ['bin_certificate', 'chemical_declaration'];
const WET: Category[] = ['dyeing', 'washing'];

/** R-01 */
export function requiredDocs(category: Category): DocType[] {
  const base: DocType[] = ['trade_licence', 'bin_certificate', 'fire_licence', 'group_insurance'];
  return WET.includes(category) ? [...base, 'ecc', 'chemical_declaration'] : base;
}

export type DocState = 'Valid' | 'Expiring' | 'Expired' | 'Missing';
export function docState(type: DocType, doc: Doc | undefined, today = DEMO_DATE): DocState {
  if (!doc || doc.status === 'missing') return 'Missing';
  if (!doc.expiresAt) return NO_EXPIRY.includes(type) ? 'Valid' : 'Missing';
  const left = daysFrom(doc.expiresAt, today);
  if (left < 0) return 'Expired';
  return left <= 30 ? 'Expiring' : 'Valid';
}

export interface DocLine { type: DocType; state: DocState; expiresAt: string | null }
/** R-02 and R-03 */
export function documentRisk(category: Category, docs: Doc[], today = DEMO_DATE) {
  const lines: DocLine[] = requiredDocs(category).map((type) => {
    const doc = docs.find((d) => d.type === type);
    return { type, state: docState(type, doc, today), expiresAt: doc?.expiresAt ?? null };
  });
  const m = lines.filter((l) => l.state === 'Missing' || l.state === 'Expired').length;
  const e = lines.filter((l) => l.state === 'Expiring').length;
  const holds = lines.filter((l) => (l.type === 'fire_licence' || l.type === 'ecc') && (l.state === 'Missing' || l.state === 'Expired'));
  const holdReasons = holds.map((h) =>
    h.state === 'Expired' && h.expiresAt ? `${DOC_LABEL[h.type]} expired on ${fmtDate(h.expiresAt)}` : `${DOC_LABEL[h.type]} is missing`);
  return { C: Math.min(100, 25 * m + 10 * e), m, e, lines, hold: holds.length > 0, holdReasons };
}

export const QUESTIONS = [
  'Fire safety: are exits, extinguishers and drills in place?', 'Wages and hours: are legal wages paid and overtime recorded?',
  'Child and forced labour: are age and free-work checks done?', 'Wastewater: is wastewater treated before release?',
  'Chemicals: is there a restricted-chemicals list (ZDHC MRSL)?', 'Subcontracting: do you ask before subcontracting?',
  'Insurance: is workers\u2019 group insurance active?', 'Data handling: is buyer data kept safe?',
  'Continuity: is there a plan for power or supply breaks?', 'Anti-bribery: is there a written policy?',
  'Grievance channel: can workers report problems safely?', 'Quality system: are AQL inspections recorded?',
];
/** R-04 */
export function questionnaireScore(q: Questionnaire | undefined, today = DEMO_DATE) {
  if (!q) return { score: 0, raw: 0, stale: false, notes: ['No questionnaire answered yet'] };
  const value: Record<Answer, number> = { Yes: 1, Partly: 0.5, No: 0 };
  const notes: string[] = [];
  let points = 0;
  q.answers.forEach((a, i) => {
    const critical = i < 4;
    let v = value[a];
    if (critical && a === 'Yes' && !q.evidence[i]) { v = 0.5; notes.push(`Q${i + 1} is Yes without evidence, so it counts as half`); }
    points += v * (critical ? 3 : 1);
  });
  const raw = (100 * points) / 20;
  const stale = daysFrom(q.completedAt, today) < -365;
  if (stale) notes.push('Answers are older than 12 months, so the score is capped at 50');
  return { score: stale ? Math.min(50, raw) : raw, raw, stale, notes };
}

export type Level = 'Low' | 'Medium' | 'High';
export const levelOf = (r: number): Level => (r >= 60 ? 'High' : r >= 30 ? 'Medium' : 'Low');

export interface Assessment {
  vendorId: string; C: number; D: number; Q: number; S: number; I: number; raw: number; R: number; level: Level;
  hold: boolean; holdReasons: string[]; history: boolean; confidence: 'high' | 'medium' | 'low';
  docs: DocLine[]; questionnaire: ReturnType<typeof questionnaireScore>;
}
export const WEIGHTS = { C: 0.3, D: 0.2, Q: 0.15, S: 0.15, I: 0.2 } as const;
/** R-05 */
export function assess(vendor: Vendor, docs: Doc[], q: Questionnaire | undefined, today = DEMO_DATE): Assessment {
  const d = documentRisk(vendor.category, docs.filter((x) => x.vendorId === vendor.id), today);
  const quest = questionnaireScore(q, today);
  const history = vendor.otd !== null && vendor.defectRate !== null;
  const D = history ? Math.min(100, 2.5 * (100 - vendor.otd!)) : 50;
  const Q = history ? Math.min(100, 10 * vendor.defectRate!) : 50;
  const S = Math.min(100, 2 * vendor.spendShare);
  const I = 100 - quest.score;
  const raw = WEIGHTS.C * d.C + WEIGHTS.D * D + WEIGHTS.Q * Q + WEIGHTS.S * S + WEIGHTS.I * I;
  const R = roundHalfUp(raw);
  const confidence = !history ? 'low' : quest.stale || !q ? 'medium' : 'high';
  return { vendorId: vendor.id, C: d.C, D, Q, S, I, raw, R, level: levelOf(R), hold: d.hold, holdReasons: d.holdReasons, history, confidence, docs: d.lines, questionnaire: quest };
}

export type Decision = 'Go' | 'Needs approval' | 'Blocked';
export const PO_LIMIT = 25000;
export interface GateResult {
  decision: Decision; ruleIds: string[]; reasons: string[]; fix: string; conditions: string[]; saferId: string | null;
}
export function topFactor(a: Assessment) {
  const f = [
    { key: 'Documents', v: a.C * WEIGHTS.C }, { key: 'Delivery', v: a.D * WEIGHTS.D }, { key: 'Quality', v: a.Q * WEIGHTS.Q },
    { key: 'Spend concentration', v: a.S * WEIGHTS.S }, { key: 'Questionnaire', v: a.I * WEIGHTS.I },
  ];
  return f.sort((x, y) => y.v - x.v)[0].key;
}
/** R-06 */
export function saferSupplier(vendor: Vendor, all: Vendor[], assessOf: (v: Vendor) => Assessment): string | null {
  const own = assessOf(vendor);
  const options = all.filter((v) => v.id !== vendor.id && v.category === vendor.category && v.status === 'Active')
    .map((v) => assessOf(v)).filter((a) => !a.hold && a.history).sort((a, b) => a.R - b.R);
  const best = options[0];
  return best && (own.hold || best.R < own.R) ? best.vendorId : null;
}
export function gate(a: Assessment, amount: number, saferId: string | null, exceptionUntil?: string, today = DEMO_DATE): GateResult {
  const exception = !!exceptionUntil && daysFrom(exceptionUntil, today) >= 0;
  if (a.hold && !exception) {
    return { decision: 'Blocked', ruleIds: ['R-03'], reasons: a.holdReasons, conditions: [], saferId,
      fix: 'Upload the renewed document and check it, or ask the director for a 14-day exception.' };
  }
  const reasons: string[] = [];
  if (a.level === 'High') reasons.push(`Risk score is ${a.R}, which is High`);
  if (amount >= PO_LIMIT) reasons.push(`Order is US$${amount.toLocaleString('en-US')}, at or above US$25,000`);
  const conditions: string[] = [];
  if (exception) conditions.push(`Approved exception ends on ${fmtDate(exceptionUntil!)} (R-11)`);
  if (a.level === 'Medium') conditions.push(`Review the top risk factor: ${topFactor(a)}`);
  if (reasons.length) return { decision: 'Needs approval', ruleIds: ['R-06'], reasons, conditions, saferId, fix: 'Send to the director for approval.' };
  return { decision: 'Go', ruleIds: exception ? ['R-06', 'R-11'] : ['R-06'], conditions, saferId,
    reasons: [`No hold. Risk score ${a.R} (${a.level}). Order is below US$25,000.`], fix: conditions.length ? 'Complete the condition below.' : 'Nothing to fix.' };
}

/** R-07 */
export function noticeStatus(endDate: string | null, noticeDays: number | null, today = DEMO_DATE) {
  if (!endDate || noticeDays === null) return { noticeDate: null, daysLeft: null, flag: 'Not found' as const };
  const noticeDate = addDays(endDate, -noticeDays);
  const daysLeft = daysFrom(noticeDate, today);
  return { noticeDate, daysLeft, flag: daysLeft < 0 ? ('Missed' as const) : daysLeft <= 30 ? ('Red' as const) : ('OK' as const) };
}

/** R-09 */
export const trueUnitCost = (price: number, defectRate: number, otd: number, lateCost: number) =>
  price * (1 + defectRate / 100) + (1 - otd / 100) * lateCost;

/** R-10 */
export const normaliseName = (n: string) =>
  n.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\b(ltd|limited)\b/g, ' ').replace(/\s+/g, ' ').trim();
function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}
export function duplicateCheck(candidate: { name: string; bin: string }, vendors: Vendor[]) {
  const bin = candidate.bin.replace(/\D/g, '');
  const sameBin = bin ? vendors.find((v) => v.bin.replace(/\D/g, '') === bin) : undefined;
  const name = normaliseName(candidate.name);
  const similar = vendors.find((v) => {
    const other = normaliseName(v.name);
    return name.length > 3 && distance(name, other) <= 2;
  });
  return { blocked: !!sameBin, sameBin, similar };
}

/** R-11 */
export const EXCEPTION_DAYS = 14;
export const exceptionEnds = (approvedOn = DEMO_DATE) => addDays(approvedOn, EXCEPTION_DAYS);
