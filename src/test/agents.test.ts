import { describe, expect, it } from 'vitest';
import { guard } from '../lib/agents/guard';
import { Answer, run } from '../lib/agents/run';
import { runEvals } from '../lib/evals';
import handler from '../../api/orchestrator';

const good = { answer: 'V-014 is on hold because its fire licence expired on 15 Dec 2026.', ruleIds: ['R-03'], confidence: 'high', nextStep: 'Request renewed fire licence' };
const facts = 'expired on 15 Dec 2026';

describe('Guard', () => {
  it('accepts a correct answer', () => expect(guard(good, Answer, facts).pass).toBe(true));
  it('rejects a bad schema', () => expect(guard({ answer: 1 }, Answer, facts).pass).toBe(false));
  it('rejects a fake rule ID', () => expect(guard({ ...good, ruleIds: ['R-99'] }, Answer, facts).pass).toBe(false));
  it('rejects a changed number', () => expect(guard({ ...good, answer: 'It expired on 16 Dec 2026.' }, Answer, facts).pass).toBe(false));
  it('rejects a guarantee word', () => expect(guard({ ...good, answer: 'We guarantee this supplier.' }, Answer, facts).pass).toBe(false));
  it('rejects an unmasked phone', () => expect(guard({ ...good, nextStep: 'Call 01712345678' }, Answer, facts).pass).toBe(false));
});

describe('orchestrator', () => {
  it('rejects a contract finding whose sentence is not in the text', async () => {
    const live = async () => JSON.stringify({ findings: [{ field: 'Audit right', value: 'Yes', sourceSentence: 'The Buyer may audit.', ruleId: 'R-08' }], missing: [], suspiciousText: [], confidence: 'high' });
    const r = await run({ task: 'contract', text: 'Nothing about that here.', role: 'officer' }, live);
    expect(r.output.findings).toEqual([]);
  });
  it('falls back to a safe answer and review when a live model changes a number', async () => {
    const live = async () => JSON.stringify({ ...good, answer: 'Risk is 99.' });
    const r = await run({ task: 'ask', text: 'Why is V-014 on hold?', vendorId: 'V-014', role: 'officer' }, live);
    expect([r.guard.pass, !!r.needsReview]).toEqual([false, true]);
  });
  it('all 10 saved AI cases pass in Practice mode', async () => {
    const results = await runEvals();
    expect(results.filter((r) => !r.pass)).toEqual([]);
    expect(results).toHaveLength(10);
  });
  it('API rejects input over 6,000 characters and limits requests', async () => {
    const call = async (body: unknown) => {
      const res = { statusCode: 0, setHeader() {}, end() {} };
      await handler({ method: 'POST', body } as never, res as never);
      return res.statusCode;
    };
    expect(await call({ task: 'ask', text: 'x'.repeat(6001), role: 'officer' })).toBe(400);
    for (let i = 0; i < 19; i++) await call({ task: 'ask', text: 'hold', role: 'officer' });
    expect(await call({ task: 'ask', text: 'hold', role: 'officer' })).toBe(429);
  });
});
