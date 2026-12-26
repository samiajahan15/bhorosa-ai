import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AgentRun, AuditEvent, Consent, Doc, MemoryFact, PurchaseOrder, Questionnaire, ReviewItem, Role, Vendor, Contract } from '../data/schema.js';
import * as seed from '../seed/index.js';
import { DEMO_DATE, assess, exceptionEnds, gate, saferSupplier, duplicateCheck } from './rules/index.js';
import { can, SUPPLIER_OWN_ID, USER_NAME } from './permissions.js';
import { mask } from './mask.js';

export interface Warnings { similarName: boolean; mediumCondition: boolean; staleQuestionnaire: boolean }
export interface Data {
  vendors: Vendor[]; documents: Doc[]; questionnaires: Questionnaire[]; contracts: Contract[]; purchaseOrders: PurchaseOrder[];
  reviewItems: ReviewItem[]; auditEvents: AuditEvent[]; agentRuns: AgentRun[]; consents: Consent[]; memory: MemoryFact[];
}
const fresh = (): Data => structuredClone({
  vendors: seed.vendors, documents: seed.documents, questionnaires: seed.questionnaires, contracts: seed.contracts,
  purchaseOrders: seed.purchaseOrders, reviewItems: seed.reviewItems, auditEvents: seed.auditEvents, agentRuns: [],
  consents: seed.vendors.map((v) => ({ vendorId: v.id, purpose: 'Supplier due diligence', grantedAt: '2026-01-15', withdrawnAt: null })),
  memory: seed.memory,
});

interface Actions {
  role: Role; lang: 'en' | 'bn'; warnings: Warnings; tour: number | null;
  setTour: (n: number | null) => void;
  setRole: (r: Role) => void; setLang: (l: 'en' | 'bn') => void; toggleWarning: (k: keyof Warnings) => void; reset: () => void;
  log: (e: Omit<AuditEvent, 'id' | 'time' | 'source' | 'actor'> & { actor?: string }) => void;
  addRun: (r: Omit<AgentRun, 'id' | 'time'>) => void;
  addReview: (r: Omit<ReviewItem, 'id' | 'status' | 'requester' | 'requesterRole'>) => string;
  decide: (id: string, status: 'Approved' | 'Rejected', reason: string) => string | null;
  addVendor: (v: { name: string; category: Vendor['category']; bin: string; location: string }) => string | null;
  attachEvidence: (vendorId: string, q: number) => void;
  setAnswer: (vendorId: string, q: number, a: Questionnaire['answers'][number]) => void;
  setMemory: (m: MemoryFact[]) => void;
  withdrawConsent: (vendorId: string) => void;
}
export type Store = Data & Actions;
/** Demo clock: the date is fixed, the time of day is real so new events sort first. */
const now = () => `${DEMO_DATE}T${new Date().toISOString().slice(11, 19)}Z`;

export const useStore = create<Store>()(persist((set, get) => ({
  ...fresh(), tour: null, setTour: (tour) => set({ tour }), role: 'officer', lang: 'en', warnings: { similarName: true, mediumCondition: true, staleQuestionnaire: true },
  setRole: (role) => set({ role }),
  setLang: (lang) => set({ lang }),
  toggleWarning: (k) => { if (can(get().role, 'manageSettings')) set({ warnings: { ...get().warnings, [k]: !get().warnings[k] } }); },
  reset: () => set({ ...fresh(), role: 'officer', tour: null, warnings: { similarName: true, mediumCondition: true, staleQuestionnaire: true } }),
  log: (e) => set((s) => ({ auditEvents: [{ ...e, detail: mask(e.detail), actor: e.actor ?? USER_NAME[s.role], id: `A-${String(s.auditEvents.length + 1).padStart(3, '0')}`, time: now(), source: 'This session' }, ...s.auditEvents] })),
  addRun: (r) => set((s) => ({ agentRuns: [{ ...r, id: `RUN-${s.agentRuns.length + 1}`, time: now() }, ...s.agentRuns] })),
  addReview: (r) => {
    const s = get();
    const id = `RV-${String(s.reviewItems.length + 1).padStart(3, '0')}`;
    set({ reviewItems: [...s.reviewItems, { ...r, id, status: 'Pending', requester: USER_NAME[s.role], requesterRole: s.role }] });
    s.log({ action: 'Review requested', detail: `${id}: ${r.subject}`, ruleIds: r.type === 'exception' ? ['R-11'] : [] });
    return id;
  },
  decide: (id, status, reason) => {
    const s = get();
    const item = s.reviewItems.find((r) => r.id === id);
    if (!item || item.status !== 'Pending') return 'This item is already decided.';
    if (!can(s.role, 'decide', { requester: item.requester })) return item.requester === USER_NAME[s.role] ? 'You requested this item, so you cannot approve it (R-11).' : 'Only the director can approve or reject.';
    if (status === 'Rejected' && reason.trim().length < 3) return 'Please write a reason for rejecting.';
    const expiresAt = status === 'Approved' && item.type === 'exception' ? exceptionEnds() : undefined;
    set({
      reviewItems: s.reviewItems.map((r) => (r.id === id ? { ...r, status, decisionReason: reason.trim().slice(0, 500), reviewer: USER_NAME[s.role], decidedAt: DEMO_DATE, expiresAt } : r)),
      vendors: item.type === 'supplier' ? s.vendors.map((v) => (v.id === item.vendorId ? { ...v, status: status === 'Approved' ? 'Active' : 'Rejected' } : v)) : s.vendors,
      memory: [...s.memory, { id: `M-${Date.now()}`, vendorId: item.vendorId, kind: item.type === 'exception' ? 'exception' : 'decision', text: `${id} ${status.toLowerCase()}: ${mask(reason || item.subject).slice(0, 200)}`, tag: 'Confirmed by a person' }],
    });
    get().log({ action: `${id} ${status}`, detail: `${item.subject}. Reason: ${reason || 'none given'}`, ruleIds: item.type === 'exception' ? ['R-11'] : ['R-06'] });
    return null;
  },
  addVendor: (input) => {
    const s = get();
    if (!can(s.role, 'addSupplier') || duplicateCheck(input, s.vendors).blocked) return null;
    const id = `V-${String(s.vendors.length + 1).padStart(3, '0')}`;
    set({ vendors: [...s.vendors, { ...input, id, otd: null, defectRate: null, spendShare: 0, status: 'Pending approval' }],
      consents: [...s.consents, { vendorId: id, purpose: 'Supplier due diligence', grantedAt: DEMO_DATE, withdrawnAt: null }] });
    get().addReview({ type: 'supplier', vendorId: id, subject: `Approve new supplier ${input.name}`, reason: 'New supplier' });
    return id;
  },
  attachEvidence: (vendorId, q) => {
    if (!can(get().role, 'addEvidence')) return;
    set((s) => ({ questionnaires: s.questionnaires.map((x) => (x.vendorId === vendorId ? { ...x, evidence: x.evidence.map((e, i) => (i === q ? 'Sample evidence file' : e)) } : x)) }));
    get().log({ action: 'Evidence attached', detail: `${vendorId} Q${q + 1}: sample evidence`, ruleIds: ['R-04'] });
  },
  setAnswer: (vendorId, q, a) => {
    if (!can(get().role, 'editAnswers', { vendorId, ownVendorId: SUPPLIER_OWN_ID })) return;
    set((s) => ({ questionnaires: s.questionnaires.map((x) => (x.vendorId === vendorId ? { ...x, completedAt: DEMO_DATE, answers: x.answers.map((v, i) => (i === q ? a : v)) } : x)) }));
  },
  setMemory: (memory) => set({ memory }),
  withdrawConsent: (vendorId) => set((s) => ({ consents: s.consents.map((c) => (c.vendorId === vendorId ? { ...c, withdrawnAt: DEMO_DATE } : c)) })),
}), { name: 'bhorosa-v1' }));

export function assessVendor(s: Pick<Data, 'vendors' | 'documents' | 'questionnaires'>, id: string) {
  const v = s.vendors.find((x) => x.id === id);
  return v ? assess(v, s.documents, s.questionnaires.find((q) => q.vendorId === id)) : null;
}
export function exceptionFor(items: ReviewItem[], poId: string) {
  return items.find((r) => r.type === 'exception' && r.poId === poId && r.status === 'Approved')?.expiresAt;
}
export function runGate(s: Data, po: PurchaseOrder) {
  const vendor = s.vendors.find((v) => v.id === po.vendorId)!;
  const of = (v: Vendor) => assess(v, s.documents, s.questionnaires.find((q) => q.vendorId === v.id));
  const a = of(vendor);
  return { vendor, a, result: gate(a, po.amount, saferSupplier(vendor, s.vendors, of), exceptionFor(s.reviewItems, po.id)) };
}
