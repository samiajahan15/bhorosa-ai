import { run, type Request, type Response } from './agents/run';
import { useStore } from './store';

/** Calls the server; if it cannot be reached, the same tested Practice code runs in the browser. */
export async function callAgent(input: Omit<Request, 'role' | 'record'>): Promise<Response> {
  const s = useStore.getState();
  const vendor = s.vendors.find((v) => v.id === input.vendorId);
  const request: Request = {
    ...input, text: input.text.slice(0, 6000), role: s.role,
    record: vendor && {
      vendor, documents: s.documents.filter((d) => d.vendorId === vendor.id), questionnaire: s.questionnaires.find((q) => q.vendorId === vendor.id),
      confirmed: s.memory.filter((m) => m.vendorId === vendor.id && m.tag === 'Confirmed by a person').slice(0, 10).map((m) => m.text),
    },
  };
  let out: Response | null = null;
  if (import.meta.env.MODE !== 'test') {
    try {
      const r = await fetch('/api/orchestrator', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(request), signal: AbortSignal.timeout(15000) });
      if (r.ok) out = (await r.json()) as Response;
    } catch { /* fall back below */ }
  }
  out ??= await run(request);
  const outcome = out.guard.pass ? 'Shown to user' : 'Safe template used';
  s.addRun({ agent: out.agent, mode: out.mode, maskedInput: out.maskedInput, ruleIds: out.ruleIds, guard: out.guard.pass ? 'Pass' : 'Fail', confidence: out.confidence, outcome });
  s.log({ action: `${out.agent} run`, detail: out.maskedInput.slice(0, 100), ruleIds: out.ruleIds, agent: out.agent, mode: out.mode, guard: out.guard.pass ? 'Pass' : 'Fail', confidence: out.confidence });
  if (out.needsReview) useStore.getState().addReview({ type: 'question', vendorId: input.vendorId ?? 'none', subject: out.needsReview, reason: out.maskedInput.slice(0, 200) || 'No text' });
  return out;
}
