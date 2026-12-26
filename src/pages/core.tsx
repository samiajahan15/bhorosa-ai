import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Category } from '../data/schema';
import { useStore, assessVendor, runGate, type Store } from '../lib/store';
import { assess, duplicateCheck, fmtDate, noticeStatus, requiredDocs, daysFrom, DOC_LABEL, QUESTIONS, WEIGHTS, PO_LIMIT, type Assessment, type Decision, type GateResult } from '../lib/rules';
import { can, SUPPLIER_OWN_ID } from '../lib/permissions';
import { ONBOARD_SAMPLE } from '../seed';
import { callAgent } from '../lib/client';
import type { Response } from '../lib/agents/run';
import { Badge, Card, ModeLabel, Page, Table, Why, levelTone, type Tone } from '../ui/kit';
import { useT } from '../ui/i18n';

export function Landing() {
  return (
    <Page title="Know if a supplier is safe to buy from, before you sign the purchase order." lead="Bhorosa AI helps garment factory procurement teams in Bangladesh stop risky orders early. Bhorosa means trust.">
      <div className="flex flex-wrap gap-3">
        <Link className="btn" to="/app/gate?demo=officer">Try the Purchase Gate</Link>
        <Link className="btn btn-2" to="/demo-user">See a guided demo</Link>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Card title="1. Collect"><p>Add each supplier and their papers. Missing and expired documents show at once.</p></Card>
        <Card title="2. Check"><p>Tested rules calculate risk and contract dates. AI only reads, explains and drafts.</p></Card>
        <Card title="3. Decide"><p>Every order gets Go, Needs approval or Blocked, with the reason. A person decides.</p></Card>
      </div>
      <p className="text-sm">All suppliers and numbers here are sample data. <Link to="/features">See what is built</Link> · <Link to="/docs">Read the guide</Link></p>
    </Page>
  );
}

function renewalsDue(s: Store) {
  return s.documents.filter((d) => d.status === 'on_file' && d.expiresAt && daysFrom(d.expiresAt) <= 30);
}
export function AppHome() {
  const t = useT();
  const s = useStore();
  const all = s.vendors.map((v) => ({ v, a: assessVendor(s, v.id)! }));
  const holds = all.filter((x) => x.a.hold && x.v.status === 'Active');
  const due = renewalsDue(s);
  const pending = s.reviewItems.filter((r) => r.status === 'Pending');
  const karnaphuli = s.contracts.find((c) => c.vendorId === 'V-007')!;
  const notice = noticeStatus(karnaphuli.endDate, karnaphuli.noticeDays);
  const top = holds.find((x) => x.v.id === 'V-014') ?? holds[0];
  return (
    <Page title={t('Today')} lead={t("Today's priorities")}>
      {top ? (
        <Card title={t('Do this next')} className="border-teal">
          <p>{top.v.id} {top.v.name}: {top.a.holdReasons.join(', ')}.</p>
          <Link className="btn" to={`/app/vendors/${top.v.id}`}>{t('Open this supplier')}</Link>
        </Card>
      ) : <Card title={t('Do this next')}><p>No holds today. Check renewals.</p></Card>}
      <div className="grid gap-3 md:grid-cols-3">
        <Card title={`${t('On hold')}: ${holds.length}`}><ul>{holds.map((x) => <li key={x.v.id}><Link to={`/app/vendors/${x.v.id}`}>{x.v.id} {x.v.name}</Link></li>)}</ul></Card>
        <Card title={`${t('Renewals due')}: ${due.length}`}><p><Badge tone="amber">Karnaphuli notice: {notice.daysLeft} days left</Badge></p><Link to="/app/renewals">{t('Renewals')}</Link></Card>
        <Card title={`${t('Waiting for review')}: ${pending.length}`}><Link to="/admin/reviews">{t('Review queue')}</Link></Card>
      </div>
    </Page>
  );
}

export function Vendors() {
  const s = useStore();
  const [q, setQ] = useState('');
  const list = s.vendors.filter((v) => `${v.id} ${v.name} ${v.category}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Page title="Suppliers" lead={`${s.vendors.length} sample suppliers`}>
      <label className="block">Search<input className="field" value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} placeholder="Name, ID or category" /></label>
      <Card>
        <Table head={['Supplier', 'Category', 'Risk', 'Status']} rows={list.map((v) => {
          const a = assessVendor(s, v.id)!;
          return [<Link to={`/app/vendors/${v.id}`}>{v.id} {v.name}</Link>, v.category, <Badge tone={levelTone(a.level)}>{a.R} {a.level}</Badge>,
            a.hold ? <Badge tone="red">Hold</Badge> : <Badge tone={v.status === 'Active' ? 'green' : 'amber'}>{v.status}</Badge>];
        })} />
        {!list.length && <p>No supplier matches. Clear the search to see all.</p>}
      </Card>
    </Page>
  );
}

const FACTORS = [['Documents', 'C'], ['Delivery', 'D'], ['Quality', 'Q'], ['Spend share', 'S'], ['Questionnaire gap', 'I']] as const;
function Bars({ a, before }: { a: Assessment; before?: Assessment }) {
  return (
    <div className="space-y-2">
      {FACTORS.map(([label, k]) => (
        <div key={k}>
          <div className="flex justify-between text-sm"><span>{label} (weight {WEIGHTS[k] * 100}%)</span>
            <span>{before && before[k] !== a[k] ? `${Math.round(before[k])} → ${Math.round(a[k])}, changed` : `${Math.round(a[k])}${before ? ', same' : ''}`}</span></div>
          <div className="h-3 rounded bg-stone-200" role="img" aria-label={`${label} ${Math.round(a[k])} of 100`}><div className="h-3 rounded bg-teal" style={{ width: `${a[k]}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

export function VendorDetail() {
  const { id = '' } = useParams();
  const s = useStore();
  const [whatIf, setWhatIf] = useState(false);
  const [explain, setExplain] = useState<Response | null>(null);
  const vendor = s.vendors.find((v) => v.id === id);
  if (!vendor) return <Page title="Supplier not found"><p>No supplier has this ID. <Link to="/app/vendors">See all suppliers</Link></p></Page>;
  const now = assessVendor(s, id)!;
  const renewed = assess(vendor, s.documents.map((d) => (d.vendorId === id && d.type === 'fire_licence' ? { ...d, status: 'on_file' as const, expiresAt: '2027-12-15' } : d)), s.questionnaires.find((q) => q.vendorId === id));
  const a = whatIf ? renewed : now;
  const fireBad = now.docs.some((d) => d.type === 'fire_licence' && d.state !== 'Valid');
  return (
    <Page title={vendor.name} lead={`${vendor.id} · ${vendor.category} · ${vendor.location}`}>
      <Card>
        <p className="text-4xl font-bold">{a.R}</p>
        <p className="flex flex-wrap gap-2"><Badge tone={levelTone(a.level)}>{a.level} risk</Badge>{a.hold ? <Badge tone="red">On Hold</Badge> : <Badge tone="green">No Hold</Badge>}
          <Badge tone="grey">Confidence: {a.confidence}</Badge>{!a.history && <Badge tone="grey">No history yet</Badge>}
          {a.questionnaire.stale && s.warnings.staleQuestionnaire && <Badge tone="amber">Questionnaire is stale</Badge>}</p>
        {a.holdReasons.map((r) => <p key={r}>{r} (R-03).</p>)}
        {whatIf && <p role="status" className="font-semibold">What if: {now.R} {now.hold ? 'on Hold' : ''} becomes {renewed.R} {renewed.level} with {renewed.hold ? 'a Hold' : 'no Hold'}. Nothing was saved.</p>}
        {fireBad && <button className="btn" onClick={() => setWhatIf(!whatIf)}>{whatIf ? 'Back to today' : 'What if: fire licence renewed'}</button>}
        <Why><p>Source: tested rules R-02 to R-05 on sample data. No AI calculates this score. {a.questionnaire.notes.join('. ')}</p></Why>
      </Card>
      <Card title="Five factors"><Bars a={a} before={whatIf ? now : undefined} /></Card>
      <Card title="Documents">
        <Table head={['Document', 'State', 'Expires']} rows={a.docs.map((d) => [DOC_LABEL[d.type],
          <Badge tone={d.state === 'Valid' ? 'green' : d.state === 'Expiring' ? 'amber' : 'red'}>{d.state}</Badge>, d.expiresAt ? fmtDate(d.expiresAt) : 'No date'])} />
      </Card>
      <Card title="Explain and review">
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-2" onClick={async () => setExplain(await callAgent({ task: 'explain', text: `Explain the risk score of ${id}`, vendorId: id }))}>Explain this score</button>
          <Link className="btn btn-2" to={`/app/questionnaire/${id}`}>Questionnaire</Link>
          <button className="btn btn-2" onClick={() => s.addReview({ type: 'question', vendorId: id, subject: `Review request for ${id}`, reason: 'Supplier or buyer asked a person to check the reasons' })}>Ask for a human review</button>
        </div>
        {explain && <div className="space-y-2" role="status"><p>{explain.output.answer}</p><p className="flex gap-2"><ModeLabel mode={explain.mode} /><Badge tone="grey">Confidence: {explain.confidence}</Badge></p></div>}
        <p className="text-sm">A score alone never permanently rejects a supplier. Paying never changes a score.</p>
      </Card>
    </Page>
  );
}

export function Onboarding() {
  const s = useStore();
  const empty = { name: '', category: 'trims' as Category, bin: '', location: '' };
  const [form, setForm] = useState(empty);
  const [checked, setChecked] = useState<typeof empty | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const [error, setError] = useState('');
  const set = (k: keyof typeof empty, v: string) => { setForm({ ...form, [k]: v }); setChecked(null); setAdded(null); };
  const check = () => {
    if (form.name.trim().length < 2 || !/^[\d-]{6,20}$/.test(form.bin)) { setError('Enter a name and a BIN of 6 to 20 digits or dashes.'); return; }
    setError(''); setChecked(form);
    s.log({ action: 'Supplier checked', detail: `${form.name}`, ruleIds: ['R-10', 'R-01'] });
  };
  // Run the duplicate check against suppliers other than the one just added.
  const dup = checked && duplicateCheck(checked, s.vendors.filter((v) => v.id !== added));
  return (
    <Page title="Add a supplier" lead="Bhorosa checks for duplicates before anything is saved.">
      <Card>
        <button className="btn btn-2" onClick={() => { setForm(ONBOARD_SAMPLE); setChecked(null); setAdded(null); setError(''); }}>Load sample: Padma Trim Ltd</button>
        <label className="block">Supplier name<input className="field" value={form.name} maxLength={80} onChange={(e) => set('name', e.target.value)} /></label>
        <label className="block">Category<select className="field" value={form.category} onChange={(e) => set('category', e.target.value)}>{Category.options.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="block">BIN<input className="field" value={form.bin} maxLength={20} onChange={(e) => set('bin', e.target.value)} /></label>
        <label className="block">Location<input className="field" value={form.location} maxLength={60} onChange={(e) => set('location', e.target.value)} /></label>
        <button className="btn" onClick={check}>Check supplier</button>
        {error && <p role="alert" className="text-red-700">{error}</p>}
      </Card>
      {checked && dup && (
        <Card title="Result">
          {dup.blocked
            ? <><p><Badge tone="red">Blocked</Badge></p><p className="font-semibold">Blocked: same BIN as {dup.sameBin!.id} {dup.sameBin!.name}</p><p>Rule R-10. Do not create a second record.</p></>
            : <p><Badge tone="green">No duplicate BIN</Badge></p>}
          {dup.similar && s.warnings.similarName && <p><Badge tone="amber">Warning</Badge> The name is similar to {dup.similar.id} {dup.similar.name} (R-10).</p>}
          <h2>Missing documents (R-01)</h2>
          <ul className="list-disc pl-5">{requiredDocs(checked.category).map((d) => <li key={d}>{DOC_LABEL[d]}</li>)}</ul>
          {!dup.blocked && !added && (can(s.role, 'addSupplier')
            ? <button className="btn" onClick={() => setAdded(s.addVendor({ ...checked, name: checked.name.trim() }))}>Add and send for approval</button>
            : <p>Switch to the officer role to add suppliers.</p>)}
          {added && <p role="status">Added as {added}. A director must approve it. <Link to={`/app/vendors/${added}`}>Open</Link></p>}
        </Card>
      )}
    </Page>
  );
}

export function QuestionnairePage() {
  const { id = '' } = useParams();
  const s = useStore();
  const [before, setBefore] = useState<number | null>(null);
  const q = s.questionnaires.find((x) => x.vendorId === id);
  const vendor = s.vendors.find((v) => v.id === id);
  if (!q || !vendor) return <Page title="Supplier questionnaire"><p>No answers yet for this supplier. <Link to="/app/vendors">See all suppliers</Link></p></Page>;
  if (s.role === 'supplier' && id !== SUPPLIER_OWN_ID) return <Page title="Supplier questionnaire"><p>A supplier can only see its own answers. <Link to={`/app/questionnaire/${SUPPLIER_OWN_ID}`}>Open your answers</Link></p></Page>;
  const a = assessVendor(s, id)!.questionnaire;
  const score = Math.round(a.score);
  const canEdit = can(s.role, 'editAnswers', { vendorId: id, ownVendorId: SUPPLIER_OWN_ID });
  return (
    <Page title="Supplier questionnaire" lead={`${vendor.id} ${vendor.name} · answered ${fmtDate(q.completedAt)}`}>
      <Card>
        <p className="text-2xl font-bold">Score: {score} of 100</p>
        {a.stale && s.warnings.staleQuestionnaire && <Badge tone="amber">Stale, capped at 50</Badge>}
        {before !== null && <p role="status">Score changed from {before} to {score} because Q4 now has evidence, so it counts in full (3 points instead of 1.5).</p>}
        <ul>{a.notes.map((n) => <li key={n}>{n}</li>)}</ul>
        <Why><p>Rule R-04. Q1 to Q4 weigh 3, Q5 to Q12 weigh 1. Source: supplier answers, sample data.</p></Why>
      </Card>
      {QUESTIONS.map((text, i) => (
        <Card key={i}>
          <p><strong>Q{i + 1}.</strong> {text}</p>
          {canEdit
            ? <select aria-label={`Answer Q${i + 1}`} className="field !w-32" value={q.answers[i]} onChange={(e) => s.setAnswer(id, i, e.target.value as 'Yes')}><option>Yes</option><option>Partly</option><option>No</option></select>
            : <Badge tone={q.answers[i] === 'Yes' ? 'green' : q.answers[i] === 'Partly' ? 'amber' : 'red'}>{q.answers[i]}</Badge>}
          {i < 4 && <p className="text-sm">{q.evidence[i] ? `Evidence: ${q.evidence[i]}` : 'No evidence attached'}</p>}
          {i < 4 && q.answers[i] === 'Yes' && !q.evidence[i] && can(s.role, 'addEvidence') &&
            <button className="btn" onClick={() => { setBefore(score); s.attachEvidence(id, i); }}>Attach sample evidence</button>}
        </Card>
      ))}
    </Page>
  );
}

const DECISION_TONE: Record<Decision, Tone> = { Go: 'green', 'Needs approval': 'amber', Blocked: 'red' };
const BN_DOC: Record<string, string> = { fire_licence: 'অগ্নি লাইসেন্স', ecc: 'পরিবেশ ছাড়পত্র (ECC)' };
function banglaReasons(r: GateResult, a: Assessment, amount: number) {
  if (r.decision === 'Blocked') return {
    reasons: a.docs.filter((d) => (d.type === 'fire_licence' || d.type === 'ecc') && d.state !== 'Valid' && d.state !== 'Expiring')
      .map((d) => `${BN_DOC[d.type]} ${d.state === 'Expired' ? `${fmtDate(d.expiresAt!)} তারিখে মেয়াদ শেষ হয়েছে` : 'পাওয়া যায়নি'}`),
    fix: 'নবায়নকৃত কাগজ জমা দিন, অথবা পরিচালকের কাছে ১৪ দিনের ব্যতিক্রম চান।', conditions: [] as string[],
  };
  const reasons = [];
  if (a.level === 'High') reasons.push(`ঝুঁকি স্কোর ${a.R}, যা বেশি`);
  if (amount >= PO_LIMIT) reasons.push('অর্ডার US$25,000 বা তার বেশি');
  if (!reasons.length) reasons.push(`কোনো স্থগিতাদেশ নেই। ঝুঁকি স্কোর ${a.R}।`);
  return { reasons, fix: r.decision === 'Go' ? 'কিছু ঠিক করতে হবে না।' : 'পরিচালকের অনুমোদনের জন্য পাঠান।', conditions: a.level === 'Medium' ? ['প্রধান ঝুঁকির কারণটি দেখুন'] : [] };
}

export function Gate() {
  const t = useT();
  const s = useStore();
  const [params] = useSearchParams();
  const [poId, setPoId] = useState(params.get('po') ?? 'PO-1042');
  const [checked, setChecked] = useState(false);
  const [sent, setSent] = useState('');
  const po = s.purchaseOrders.find((p) => p.id === poId) ?? s.purchaseOrders[0];
  const { vendor, a, result } = runGate(s, po);
  const safer = s.vendors.find((v) => v.id === result.saferId);
  const bn = s.lang === 'bn' ? banglaReasons(result, a, po.amount) : null;
  const conditions = (bn?.conditions ?? result.conditions).filter((c) => s.warnings.mediumCondition || !/top risk factor|ঝুঁকির কারণ/.test(c));
  const check = () => { setChecked(true); setSent(''); s.log({ action: `Purchase Gate: ${result.decision}`, detail: `${po.id} ${vendor.id} US$${po.amount}`, ruleIds: result.ruleIds }); };
  const request = (type: 'exception' | 'po') => {
    const existing = s.reviewItems.find((r) => r.poId === po.id && r.type === type && r.status === 'Pending');
    if (existing) s.log({ action: 'Request already waiting', detail: `${existing.id} for ${po.id}`, ruleIds: ['R-11'] });
    setSent(existing ? `${existing.id}|old` : s.addReview({ type, vendorId: vendor.id, poId: po.id, subject: `${type === 'exception' ? 'Purchase exception' : 'Approval'} for ${po.id} (${vendor.id})`, reason: result.reasons.join('; ') }));
  };
  return (
    <Page title={t('Purchase Gate')} lead="Check the order before you sign it.">
      <Card>
        <label className="block">{t('Purchase order')}
          <select className="field" value={po.id} onChange={(e) => { setPoId(e.target.value); setChecked(false); setSent(''); }}>
            {s.purchaseOrders.map((p) => <option key={p.id} value={p.id}>{p.id} · {p.vendorId} · {p.item} · US${p.amount.toLocaleString('en-US')}</option>)}
          </select>
        </label>
        <button className="btn" onClick={check}>{t('Check this order')}</button>
      </Card>
      {checked && (
        <Card className="border-2">
          <div role="status" className="space-y-2">
            <p className="text-2xl font-bold"><Badge tone={DECISION_TONE[result.decision]}>{t(result.decision)}</Badge></p>
            <p>{vendor.id} {vendor.name} · US${po.amount.toLocaleString('en-US')}</p>
            <h2>{t('Why')}</h2><ul className="list-disc pl-5">{(bn?.reasons ?? result.reasons).map((r) => <li key={r}>{r}</li>)}</ul>
            <p>{t('Rule')}: <strong>{result.ruleIds.join(', ')}</strong></p>
            <h2>{t('How to fix')}</h2><p>{bn?.fix ?? result.fix}</p>
            {conditions.length > 0 && <><h2>{t('Conditions')}</h2><ul className="list-disc pl-5">{conditions.map((c) => <li key={c}>{c}</li>)}</ul></>}
            {safer && <p>{t('Safer supplier')}: <Link to={`/app/vendors/${safer.id}`}><strong>{safer.id} {safer.name}</strong></Link> (risk {assessVendor(s, safer.id)!.R})</p>}
          </div>
          {result.decision !== 'Go' && !sent && can(s.role, 'request') &&
            <button className="btn btn-2" onClick={() => request(result.decision === 'Blocked' ? 'exception' : 'po')}>{t(result.decision === 'Blocked' ? 'Request exception' : 'Send for approval')}</button>}
          {sent && <p role="status">{sent.endsWith('|old') ? `A request is already waiting: ${sent.slice(0, -4)}` : `Sent as ${sent}`}. A director must decide; you cannot approve your own request. <Link to="/admin/reviews">Review queue</Link></p>}
          <Why><p>Tested rules R-03 and R-06 made this result from sample records dated {fmtDate('2026-12-26')}. No AI decides. Confidence: {a.confidence}.</p></Why>
        </Card>
      )}
    </Page>
  );
}
export function DemoStart({ to, role, tour }: { to: string; role: 'officer' | 'director'; tour?: boolean }) {
  const nav = useNavigate();
  const { setRole, setTour } = useStore();
  return <button className="btn" onClick={() => { setRole(role); setTour(tour ? 0 : null); nav(to); }}>{role === 'officer' ? 'Start as Nusrat (sample)' : 'Open admin as sample director'}</button>;
}
