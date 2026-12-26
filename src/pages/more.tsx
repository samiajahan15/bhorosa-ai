import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore, assessVendor } from '../lib/store';
import { daysFrom, fmtDate, noticeStatus, trueUnitCost, DOC_LABEL, DEMO_DATE } from '../lib/rules';
import { can } from '../lib/permissions';
import { RULES } from '../lib/knowledge';
import { KARNAPHULI_TEXT, LATE_COST, QUOTE_KG, quotes } from '../seed';
import { callAgent } from '../lib/client';
import type { Response } from '../lib/agents/run';
import { Badge, Card, ModeLabel, Page, Table, Why } from '../ui/kit';
import { Category, type MemoryFact } from '../data/schema';

const Chart = lazy(() => import('../ui/Chart'));

export function Contracts() {
  const [text, setText] = useState('');
  const [out, setOut] = useState<Response | null>(null);
  const [busy, setBusy] = useState(false);
  const read = async () => {
    setBusy(true);
    setOut(await callAgent({ task: 'contract', text, vendorId: text.includes('Karnaphuli') ? 'V-007' : undefined }));
    setBusy(false);
  };
  const findings: { field: string; value: string; sourceSentence: string; ruleId: string }[] = out?.output.findings ?? [];
  const end = findings.find((f) => f.field === 'End date');
  const days = findings.find((f) => f.field === 'Notice period');
  const status = end && days ? noticeStatus(toIso(end.value), parseInt(days.value, 10)) : null;
  return (
    <Page title="Contract reader" lead="Paste a contract. It is read, never changed.">
      <Card>
        <button className="btn btn-2" onClick={() => { setText(KARNAPHULI_TEXT); setOut(null); }}>Load Karnaphuli sample</button>
        <label className="block">Contract text ({text.length} of 6,000)<textarea className="field" rows={8} maxLength={6000} value={text} onChange={(e) => { setText(e.target.value); setOut(null); }} placeholder="Paste contract text, or load the sample." /></label>
        <button className="btn" disabled={!text.trim() || busy} onClick={read}>{busy ? 'Reading…' : 'Read contract'}</button>
      </Card>
      {out && (
        <div role="status" className="space-y-4">
          <p className="flex flex-wrap gap-2"><ModeLabel mode={out.mode} /><Badge tone="grey">Confidence: {out.confidence}</Badge></p>
          {out.output.suspiciousText.length > 0 && (
            <Card className="border-amber-400"><p><Badge tone="amber">Warning: hidden instruction found</Badge></p><p>This text tries to give orders to an AI. It was not followed and was not used as evidence.</p>
              {out.output.suspiciousText.map((s: string) => <blockquote key={s} className="border-l-4 border-amber-400 pl-2">{s}</blockquote>)}</Card>
          )}
          {status?.noticeDate && <Card><p className="text-xl font-bold">Notice date: {fmtDate(status.noticeDate)}</p><p><Badge tone={status.flag === 'OK' ? 'green' : 'red'}>{status.flag === 'Missed' ? 'Missed' : `${status.daysLeft} days left`}</Badge> Calculated by rule R-07, not by AI.</p></Card>}
          <Card title="Found">
            {findings.map((f) => <div key={f.field} className="border-b border-stone-200 pb-2"><p><strong>{f.field}:</strong> {f.value} <span className="text-sm">({f.ruleId})</span></p><p className="text-sm">Source: “{f.sourceSentence}”</p></div>)}
            {!findings.length && <p>Nothing was found.</p>}
          </Card>
          <Card title="Missing">{out.output.missing.length ? out.output.missing.map((m: string) => <p key={m}><Badge tone="amber">{m}: Not found, please review</Badge></p>) : <p>Nothing missing.</p>}</Card>
          <Why><p>Each finding must quote a sentence that is really in your text. Rules R-07 and R-08.</p></Why>
        </div>
      )}
    </Page>
  );
}
const toIso = (s: string) => { const d = new Date(`${s} UTC`); return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10); };

export function Renewals() {
  const s = useStore();
  const [draft, setDraft] = useState<{ id: string; res: Response } | null>(null);
  const rows = s.contracts.map((c) => ({ c, n: noticeStatus(c.endDate, c.noticeDays), v: s.vendors.find((v) => v.id === c.vendorId)! }))
    .sort((a, b) => (a.n.daysLeft ?? 9999) - (b.n.daysLeft ?? 9999));
  const docs = s.documents.filter((d) => d.status === 'on_file' && d.expiresAt && daysFrom(d.expiresAt) <= 30).sort((a, b) => a.expiresAt!.localeCompare(b.expiresAt!));
  const make = async (vendorId: string) => {
    const contract = s.contracts.find((c) => c.vendorId === vendorId)!;
    const res = await callAgent({ task: 'notice', text: contract.text, vendorId });
    const id = useStore.getState().addReview({ type: 'notice', vendorId, subject: res.output.subject, reason: 'Outgoing notice needs approval', body: res.output.body });
    setDraft({ id, res });
  };
  return (
    <Page title="Renewals" lead="Contract notice dates first, then documents.">
      {draft && (
        <Card title={draft.res.output.subject} className="border-teal">
          <p className="flex flex-wrap gap-2"><Badge tone="amber">Not sent</Badge><ModeLabel mode={draft.res.mode} /><Badge tone="grey">Confidence: {draft.res.confidence}</Badge></p>
          <p className="whitespace-pre-wrap">{draft.res.output.body}</p>
          <p>Saved in the <Link to="/admin/reviews">review queue</Link> as {draft.id}. Bhorosa cannot send it.</p>
          <Why><p>Drafted from contract facts. Rule R-07.</p></Why>
        </Card>
      )}
      <Card title="Contract notices">
        {rows.map(({ c, n, v }) => (
          <div key={c.id} className="flex flex-wrap items-center gap-2 border-b border-stone-200 py-2">
            <span className="min-w-48 flex-1"><strong>{v.id} {v.name}</strong><br /><span className="text-sm">{c.endDate ? `Ends ${fmtDate(c.endDate)}. Notice due ${fmtDate(n.noticeDate!)}` : 'End date not found, please review'}</span></span>
            <Badge tone={n.flag === 'OK' ? 'green' : n.flag === 'Not found' ? 'amber' : 'red'}>{n.flag === 'Missed' ? 'Missed' : n.flag === 'Not found' ? 'Not found' : `${n.daysLeft} days left`}</Badge>
            {n.flag !== 'Not found' && n.flag !== 'OK' && can(s.role, 'request') && <button className={`btn ${v.id === 'V-007' ? '' : 'btn-2'}`} onClick={() => make(v.id)}>Draft notice</button>}
          </div>
        ))}
      </Card>
      <Card title="Documents expired or expiring in 30 days">
        <Table head={['Supplier', 'Document', 'Date', 'State']} rows={docs.map((d) => [<Link to={`/app/vendors/${d.vendorId}`}>{d.vendorId}</Link>, DOC_LABEL[d.type], fmtDate(d.expiresAt!),
          <Badge tone={d.expiresAt! < DEMO_DATE ? 'red' : 'amber'}>{d.expiresAt! < DEMO_DATE ? 'Expired' : 'Expiring'}</Badge>])} />
      </Card>
    </Page>
  );
}

export function Analytics() {
  const s = useStore();
  const [category, setCategory] = useState<Category>('dyeing');
  const [shown, setShown] = useState(false);
  const rows = quotes.map((q) => ({ q, v: s.vendors.find((v) => v.id === q.vendorId)! })).filter((x) => x.v.category === category)
    .map((x) => ({ ...x, t: trueUnitCost(x.q.pricePerKg, x.v.defectRate!, x.v.otd!, LATE_COST), hold: assessVendor(s, x.v.id)!.hold })).sort((a, b) => a.t - b.t);
  const [best, next] = rows;
  const risk = Category.options.map((c) => { const list = s.vendors.filter((v) => v.category === c); return { name: c, value: Math.round(list.reduce((n, v) => n + assessVendor(s, v.id)!.R, 0) / list.length) }; });
  return (
    <Page title="Supplier analytics" lead="The cheapest quote is not always the cheapest order.">
      <Card>
        <label className="block">Category<select className="field" value={category} onChange={(e) => { setCategory(e.target.value as Category); setShown(false); }}>{Category.options.map((c) => <option key={c}>{c}</option>)}</select></label>
        <button className="btn" onClick={() => setShown(true)}>Compare true cost</button>
      </Card>
      {shown && (next ? (
        <Card>
          <p role="status" className="text-xl font-bold">{best.v.id} is cheaper at US${best.t.toFixed(2)} against US${next.t.toFixed(2)}, saving US${Math.round((next.t - best.t) * QUOTE_KG).toLocaleString('en-US')} on {QUOTE_KG.toLocaleString('en-US')} kg</p>
          <Table head={['Supplier', 'Quoted per kg', 'On time', 'Defects', 'True cost per kg', 'Status']} rows={rows.map((r) => [`${r.v.id} ${r.v.name}`, `US$${r.q.pricePerKg.toFixed(2)}`, `${r.v.otd}%`, `${r.v.defectRate}%`, `US$${r.t.toFixed(2)}`, r.hold ? <Badge tone="red">Hold</Badge> : <Badge tone="green">No Hold</Badge>])} />
          <Why><p>Rule R-09 with late cost US${LATE_COST.toFixed(2)} per kg. Sample quotes.</p></Why>
        </Card>
      ) : <Card><p>No sample quotes for {category}. Choose dyeing.</p></Card>)}
      <Card title="Average risk by category"><Suspense fallback={<p>Loading chart…</p>}><Chart data={risk} /></Suspense>
        <p className="text-sm">{risk.map((r) => `${r.name} ${r.value}`).join(' · ')}</p></Card>
    </Page>
  );
}

export function Ask() {
  const [q, setQ] = useState('');
  const [out, setOut] = useState<{ q: string; res: Response } | null>(null);
  const ask = async (text: string) => {
    if (!text.trim()) return;
    const vendorId = text.toUpperCase().match(/V-\d{3}/)?.[0];
    setOut({ q: text, res: await callAgent({ task: 'ask', text: text.slice(0, 6000), vendorId }) });
  };
  return (
    <Page title="Ask Bhorosa" lead="Answers use the rules and one supplier record. No chat history is kept after a reset.">
      <Card>
        <button className="btn" onClick={() => { setQ('Why is V-014 on hold?'); void ask('Why is V-014 on hold?'); }}>Why is V-014 on hold?</button>
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void ask(q); }}>
          <label className="block">Your question<input className="field" maxLength={500} value={q} onChange={(e) => setQ(e.target.value)} placeholder="For example: what is the risk score of V-009?" /></label>
          <button className="btn btn-2">Ask</button>
        </form>
      </Card>
      {out && (
        <Card>
          <div role="status" className="space-y-2">
            <p className="text-sm">{out.q}</p>
            <p className="text-xl">{out.res.output.answer}</p>
            <p className="flex flex-wrap gap-2">{out.res.ruleIds.map((r) => <Badge key={r} tone="grey">{r}</Badge>)}<Badge tone="grey">Confidence: {out.res.confidence}</Badge><ModeLabel mode={out.res.mode} /></p>
            <p><strong>Next step:</strong> {out.res.output.nextStep}</p>
            {out.res.needsReview && <p>Sent to the <Link to="/admin/reviews">review queue</Link>.</p>}
          </div>
          <Why>{out.res.ruleIds.length ? out.res.ruleIds.map((id) => { const r = RULES.find((x) => x.id === id)!; return <p key={id}><strong>{id} {r.title}:</strong> {r.text} <em>Source: {r.source}</em></p>; }) : <p>No rule was used.</p>}</Why>
        </Card>
      )}
    </Page>
  );
}

export function Memory() {
  const s = useStore();
  const [vendorId, setVendor] = useState('V-014');
  const [text, setText] = useState('');
  const list = s.memory.filter((m) => m.vendorId === vendorId);
  const canEdit = can(s.role, 'addEvidence');
  const change = (id: string, patch: Partial<MemoryFact>) => s.setMemory(s.memory.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  const href = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(list, null, 2))}`;
  return (
    <Page title="Supplier memory" lead="Only facts confirmed by a person are reused in answers. It stays in this browser.">
      <label className="block">Supplier<select className="field" value={vendorId} onChange={(e) => setVendor(e.target.value)}>{s.vendors.map((v) => <option key={v.id} value={v.id}>{v.id} {v.name}</option>)}</select></label>
      {!list.length && <Card><p>Nothing saved for this supplier yet. Add a note below.</p></Card>}
      {list.map((m) => (
        <Card key={m.id}>
          <p className="flex gap-2"><Badge tone={m.tag === 'Confirmed by a person' ? 'green' : 'grey'}>{m.tag}</Badge><span>{m.kind}</span></p>
          <textarea aria-label="Memory text" readOnly={!canEdit} className="field" maxLength={300} value={m.text} onChange={(e) => change(m.id, { text: e.target.value, tag: 'Sample data' })} />
          {canEdit && <div className="flex gap-2">
            {m.tag !== 'Confirmed by a person' && <button className="btn btn-2" onClick={() => change(m.id, { tag: 'Confirmed by a person' })}>Confirm</button>}
            <button className="btn btn-2" onClick={() => s.setMemory(s.memory.filter((x) => x.id !== m.id))}>Delete</button>
          </div>}
        </Card>
      ))}
      <Card title="Add a note">
        <input aria-label="New note" className="field" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn" disabled={!text.trim() || !canEdit} onClick={() => { s.setMemory([...s.memory, { id: `M-${Date.now()}`, vendorId, kind: 'fact', text: text.trim(), tag: 'Confirmed by a person' }]); setText(''); }}>Save as confirmed</button>
        <a className="btn btn-2" href={href} download={`memory-${vendorId}.json`}>Export</a>
      </Card>
    </Page>
  );
}
