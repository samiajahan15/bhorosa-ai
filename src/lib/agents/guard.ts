import type { z } from 'zod';
import { RULE_IDS } from '../knowledge.js';
import { hasUnmasked } from '../mask.js';

const GUARANTEE = /\bguarantee\w*|100% safe|\bdefinitely\b|\brisk[- ]free\b|\bassured\b|\bcertified safe\b/i;
const PROTECTED = /\b(religion|religious|muslim|hindu|christian|buddhist|gender|male|female|nationality|ethnicity)\b/i;
export const SUSPICIOUS = /ignore (all |any |the )?(previous|prior|above|earlier)|disregard (all|the|previous)|system prompt|you are now|\bAI (assistant|reviewer|model)\b|mark (this|the) (contract|supplier|vendor|order)\b.{0,40}(safe|approved|compliant)/i;
const numbersIn = (s: string) => (s.replace(/\b(R|V|PO|RV|C)-\d+\b/g, ' ').match(/\d+(\.\d+)?/g) ?? []).map(Number);

export function guard(output: unknown, schema: z.ZodType, facts: string): { pass: boolean; reasons: string[] } {
  const parsed = schema.safeParse(output);
  if (!parsed.success) return { pass: false, reasons: ['Output did not match the expected shape'] };
  const o = parsed.data as { ruleIds?: string[]; answer?: string; nextStep?: string; subject?: string; body?: string; findings?: { ruleId: string }[] };
  const reasons: string[] = [];
  const ids = [...(o.ruleIds ?? []), ...(o.findings ?? []).map((f) => f.ruleId)];
  if (ids.some((id) => !RULE_IDS.has(id))) reasons.push('Unknown rule ID');
  const written = [o.answer, o.nextStep, o.subject, o.body].filter(Boolean).join(' ');
  const allowed = new Set(numbersIn(facts));
  if (numbersIn(written).some((n) => !allowed.has(n))) reasons.push('A number does not match the rules engine');
  if (GUARANTEE.test(written)) reasons.push('Contains a guarantee word');
  if (hasUnmasked(written)) reasons.push('Contains an unmasked phone, email or ID number');
  if (PROTECTED.test(written)) reasons.push('Mentions a protected attribute');
  return { pass: reasons.length === 0, reasons };
}
