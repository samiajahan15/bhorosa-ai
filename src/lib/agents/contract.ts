import type { Finding } from '../../data/schema.js';
import { parseDate, fmtDate } from '../rules/dates.js';
import { SUSPICIOUS } from './guard.js';

export const FIELDS: { field: string; ruleId: string; re: RegExp; value: (m: RegExpMatchArray) => string | null }[] = [
  { field: 'End date', ruleId: 'R-07', re: /(?:ends?|expires?|valid until|terminates?)\s+(?:on\s+)?(\d{1,2}\s+[A-Za-z]+\s+\d{4})/i, value: (m) => { const d = parseDate(m[1]); return d && fmtDate(d); } },
  { field: 'Notice period', ruleId: 'R-07', re: /(\d{1,3})\s*days['\u2019]?\s*(?:prior |written |prior written )?notice/i, value: (m) => `${m[1]} days` },
  { field: 'Auto-renewal', ruleId: 'R-08', re: /renews? automatically|automatic(ally)? renew\w*/i, value: () => 'Yes, renews automatically' },
  { field: 'Liability cap', ruleId: 'R-08', re: /liability.{0,60}(shall not exceed|capped|limited to)/i, value: () => 'Liability is capped' },
  { field: 'Audit right', ruleId: 'R-08', re: /right to audit|may audit|audit right|right of audit|may inspect/i, value: () => 'Buyer may audit' },
  { field: 'Subcontracting consent', ruleId: 'R-08', re: /subcontract.{0,80}(consent|approval)|(consent|approval).{0,60}subcontract/i, value: () => 'Consent is required' },
  { field: 'Data protection', ruleId: 'R-08', re: /data protection|personal data|confidential data/i, value: () => 'Covered' },
];
export const sentences = (text: string) => text.split(/\n+|(?<=\.)\s+/).map((s) => s.trim()).filter(Boolean);

/** Practice mode extraction. Instruction-like sentences are set aside and never used as evidence. */
export function extractContract(text: string) {
  const all = sentences(text);
  const suspiciousText = all.filter((s) => SUSPICIOUS.test(s));
  const clean = all.filter((s) => !SUSPICIOUS.test(s));
  const findings: Finding[] = [];
  const missing: string[] = [];
  for (const f of FIELDS) {
    let found: Finding | undefined;
    for (const s of clean) {
      const m = s.match(f.re);
      const value = m && f.value(m);
      if (value) { found = { field: f.field, value, sourceSentence: s, ruleId: f.ruleId }; break; }
    }
    if (found) findings.push(found); else missing.push(f.field);
  }
  return { findings, missing, suspiciousText, confidence: (missing.length > 3 ? 'low' : missing.length || suspiciousText.length ? 'medium' : 'high') as 'low' | 'medium' | 'high' };
}
