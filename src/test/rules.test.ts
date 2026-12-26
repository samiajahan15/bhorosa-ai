import { describe, expect, it } from 'vitest';
import { assess, documentRisk, duplicateCheck, gate, noticeStatus, questionnaireScore, roundHalfUp, trueUnitCost, exceptionEnds, saferSupplier } from '../lib/rules';
import { documents, questionnaires, vendors, ONBOARD_SAMPLE, quotes } from '../seed';
import { can } from '../lib/permissions';
import { projection } from '../lib/business';
import { matchRules } from '../lib/knowledge';
import { mask } from '../lib/mask';

const v = (id: string) => vendors.find((x) => x.id === id)!;
const q = (id: string) => questionnaires.find((x) => x.vendorId === id)!;
const of = (id: string, docs = documents) => assess(v(id), docs, q(id));

describe('section 2 exact cases', () => {
  it('V-014: C 60, D 55, Q 42, S 70, I 40, R 54 Medium and on Hold', () => {
    const a = of('V-014');
    expect([a.C, a.D, Math.round(a.Q), a.S, a.I, a.R, a.level, a.hold]).toEqual([60, 55, 42, 70, 40, 54, 'Medium', true]);
    expect(a.raw).toBeCloseTo(53.8);
  });
  it('V-014 with fire licence renewed: C 35, R 46 Medium, no Hold', () => {
    const a = of('V-014', documents.map((d) => (d.vendorId === 'V-014' && d.type === 'fire_licence' ? { ...d, expiresAt: '2027-12-15' } : d)));
    expect([a.C, a.R, a.level, a.hold]).toEqual([35, 46, 'Medium', false]);
  });
  it('V-009 is 13 Low with questionnaire 90', () => {
    const a = of('V-009');
    expect([a.R, a.level, a.questionnaire.score, a.hold]).toEqual([13, 'Low', 90, false]);
  });
  it('V-021 scores 85, and 93 with evidence on Q4', () => {
    expect(questionnaireScore(q('V-021')).score).toBe(85);
    const with4 = { ...q('V-021'), evidence: q('V-021').evidence.map((e, i) => (i === 3 ? 'file' : e)) };
    expect(questionnaireScore(with4).score).toBe(92.5);
    expect(roundHalfUp(92.5)).toBe(93);
  });
  it('true unit cost: 2.5668 and 2.5168, saving 2000 on 40,000 kg', () => {
    const t14 = trueUnitCost(quotes[0].pricePerKg, 4.2, 78, 0.3);
    const t9 = trueUnitCost(quotes[1].pricePerKg, 1, 96, 0.3);
    expect(t14).toBeCloseTo(2.5668, 4);
    expect(t9).toBeCloseTo(2.5168, 4);
    expect(Math.round((t14 - t9) * 40000)).toBe(2000);
  });
  it('V-007 notice is due 31 Dec 2026 with 5 days left', () => {
    expect(noticeStatus('2027-03-31', 90)).toEqual({ noticeDate: '2026-12-31', daysLeft: 5, flag: 'Red' });
    expect(noticeStatus('2027-01-15', 30).flag).toBe('Missed');
    expect(noticeStatus(null, 30).flag).toBe('Not found');
  });
});

describe('other rules', () => {
  it('R-02 treats a missing expiry date as missing except BIN and chemical declaration', () => {
    const docs = documents.filter((d) => d.vendorId === 'V-009').map((d) => (d.type === 'trade_licence' ? { ...d, expiresAt: null } : d));
    expect(documentRisk('dyeing', docs).m).toBe(1);
  });
  it('R-04 caps stale answers at 50', () => expect(questionnaireScore(q('V-002')).score).toBe(50));
  it('R-05 with no history uses 50 and low confidence', () => {
    const a = of('V-019');
    expect([a.D, a.Q, a.history, a.confidence]).toEqual([50, 50, false, 'low']);
  });
  it('R-06 blocks holds, sends large orders to the director, and suggests V-009', () => {
    const all = (x: (typeof vendors)[number]) => of(x.id);
    expect(saferSupplier(v('V-014'), vendors, all)).toBe('V-009');
    expect(gate(of('V-014'), 18000, 'V-009').decision).toBe('Blocked');
    expect(gate(of('V-009'), 25000, null).decision).toBe('Needs approval');
    expect(gate(of('V-009'), 24999, null).decision).toBe('Go');
  });
  it('R-10 blocks the same BIN and warns on a similar name', () => {
    const d = duplicateCheck(ONBOARD_SAMPLE, vendors);
    expect([d.blocked, d.sameBin?.id, d.similar?.id]).toEqual([true, 'V-021', 'V-021']);
  });
  it('R-11 a requester cannot approve their own exception', () => {
    expect(can('director', 'decide', { requester: 'Director (sample)' })).toBe(false);
    expect(can('director', 'decide', { requester: 'Nusrat (sample)' })).toBe(true);
    expect(can('officer', 'decide', { requester: 'Nusrat (sample)' })).toBe(false);
    expect(can('admin', 'decide')).toBe(false);
    expect(exceptionEnds('2026-12-26')).toBe('2027-01-09');
  });
  it('supplier can edit only its own answers', () => {
    expect(can('supplier', 'editAnswers', { vendorId: 'V-014', ownVendorId: 'V-021' })).toBe(false);
    expect(can('supplier', 'editAnswers', { vendorId: 'V-021', ownVendorId: 'V-021' })).toBe(true);
  });
  it('knowledge returns at most 3 rules and nothing for unrelated text', () => {
    expect(matchRules('why is the order blocked on hold for fire licence').length).toBeLessThanOrEqual(3);
    expect(matchRules('What is the weather in Dhaka today?')).toEqual([]);
  });
  it('masks phones, emails and ID numbers but keeps dates', () => {
    expect(mask('call 01712-345678 or a@b.com, id 1234567890, due 2026-12-31')).toBe('call [phone hidden] or [email hidden], id [number hidden], due 2026-12-31');
  });
  it('business table totals match the projection', () => {
    const p = projection();
    expect(p.map((r) => r.revenue)).toEqual([380000, 3500000, 15600000, 48000000, 100000000]);
    expect(p[4].cost).toBe(21000000);
    expect(p[4].margin).toBeCloseTo(0.79);
  });
  it('seed has the required special cases', async () => {
    const s = await import('../seed');
    expect([s.vendors.length, s.contracts.length, s.purchaseOrders.length, s.reviewItems.length, s.auditEvents.length]).toEqual([24, 8, 12, 6, 40]);
    expect(s.contracts.some((c) => c.endDate === null)).toBe(true);
    expect(s.purchaseOrders.some((p) => p.amount > 25000)).toBe(true);
  });
});
