import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../lib/store';
import { ACTIONS, can } from '../lib/permissions';
import { Role } from '../data/schema';
import { RULES } from '../lib/knowledge';
import { LIMITS, STATUS } from '../content/limits';
import { Badge, Card, Page, Table } from '../ui/kit';
import prompt from '../content/master-prompt.txt?raw';

const List = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5">{items.map((i) => <li key={i}>{i}</li>)}</ul>;

export function DataPage() {
  const s = useStore();
  const [done, setDone] = useState(false);
  const all = { vendors: s.vendors, documents: s.documents, questionnaires: s.questionnaires, contracts: s.contracts, purchaseOrders: s.purchaseOrders, reviewItems: s.reviewItems, memory: s.memory, consents: s.consents, auditEvents: s.auditEvents };
  return (
    <Page title="Data and privacy" lead="Demo data stays in your browser and disappears on reset.">
      <Card title="Data model"><pre className="scroll text-sm">{`vendor ─┬─ documents (type, expiry, source)
        ├─ questionnaire (12 answers, evidence)
        ├─ contracts (text, end date, notice days, findings)
        ├─ purchase orders ── gate result
        ├─ quotes
        ├─ review items (requester, reason, status)
        ├─ memory (tagged facts)
        └─ consent
agent runs ── audit events ── test results`}</pre></Card>
      <Card title="Sources and lineage"><Table head={['Data', 'Source', 'Used by']} rows={[['Supplier records, documents, questionnaires', 'Sample data, plus what you type', 'Rules engine'], ['Rules R-01 to R-11', 'Bhorosa procurement policy (sample)', 'Gate, answers'], ['Scores and dates', 'Calculated by tested code', 'Screens'], ['Answers and drafts', 'Agent output checked by Guard', 'People'], ['Decisions', 'A person', 'Audit trail']]} /></Card>
      <Card title="Retention and location"><List items={['Demo: this browser only. No chat history after a reset.', 'Practice mode: text sent to /api is processed and not stored by our code.', 'Hosting region: the API function runs in Vercel region iad1 (US East), per the deployment record; static files are served by Vercel’s CDN.', 'Planned production retention: supplier records for the contract plus 5 years, AI logs 1 year, both configurable.']} /></Card>
      <Card title="Consent notice">
        <p><strong>Purpose:</strong> check whether a supplier is safe to buy from. <strong>Data used:</strong> business details, documents, questionnaire answers, contracts, delivery and quality results. <strong>Who sees it:</strong> the buyer’s procurement team, director and auditor, and the supplier for its own answers. <strong>Withdraw:</strong> use the button below or write to the buyer’s procurement team.</p>
        <p>V-021 consent: <Badge tone={s.consents.find((c) => c.vendorId === 'V-021')?.withdrawnAt ? 'amber' : 'green'}>{s.consents.find((c) => c.vendorId === 'V-021')?.withdrawnAt ? 'Withdrawn' : 'Given'}</Badge></p>
        <button className="btn btn-2" onClick={() => s.withdrawConsent('V-021')}>Withdraw sample consent</button>
      </Card>
      <Card title="Export and delete">
        <a className="btn" download="bhorosa-data.json" href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(all, null, 2))}`}>Export my demo data</a>
        <button className="btn btn-2" onClick={() => { s.reset(); localStorage.removeItem('bhorosa-v1'); setDone(true); }}>Delete and reset</button>
        {done && <p role="status">Your changes were deleted. Sample data is restored.</p>}
      </Card>
    </Page>
  );
}
export function Security() {
  return (
    <Page title="Security" lead="Demo roles are simulated in the browser. Real sign-in with server-side access control is needed before real data.">
      <Card title="Role matrix (from the same permission function the screens use)">
        <Table head={['Action', ...Role.options]} rows={ACTIONS.map((a) => [a, ...Role.options.map((r) => (can(r, a) ? 'Yes' : '—'))])} />
        <p className="text-sm">A supplier sees and edits only its own answers. Nobody can approve their own request. Admin manages settings and cannot approve purchases.</p>
      </Card>
      <Card title="Input checks"><List items={['Length, type and allowed values are checked with Zod.', '6,000 character limit for agent input.', 'Text is escaped by React. No raw HTML is used.', 'Best-effort limit of 20 API requests a minute.', 'Errors give a safe message with no internal detail.']} /></Card>
      <Card title="Secrets and privacy"><List items={['Secrets live only in hosting environment settings, read on the server.', 'Phones, emails and ID-like numbers are masked in logs.', 'No owner nationality, religion or gender is collected. No hidden model reasoning is stored.']} /></Card>
      <Card title="Threats"><Table head={['Threat', 'Control']} rows={[['Hidden instructions in supplier text', 'Treated as data, flagged, never used as evidence'], ['AI changes a score', 'AI cannot; rules code calculates and Guard checks numbers'], ['Self-approval', 'R-11 in the permission function'], ['Duplicate supplier', 'R-10 BIN check'], ['API abuse', 'Size and rate limits']]} /></Card>
      <Card title="Known gaps"><List items={['No real authentication or server-side authorisation.', 'Audit trail is in the browser and can be edited by its owner.', 'Rate limit is per server instance.', 'No penetration test or certification.']} /></Card>
    </Page>
  );
}
export function Architecture() {
  const steps = [['Screen', 'You ask or check'], ['Orchestrator', 'Picks one agent, sends minimum context'], ['Agent', 'Reads, explains or drafts'], ['Guard', 'Checks shape, rules, numbers, privacy'], ['Rules engine', 'Scores, dates and gate decisions'], ['Human', 'Approves or rejects'], ['Audit', 'Records it']];
  return (
    <Page title="Architecture">
      <Card>
        <ol className="flex flex-col items-center gap-1">{steps.map(([n, d], i) => <li key={n} className="w-full max-w-sm text-center">{i > 0 && <div aria-hidden>↓</div>}<div className="rounded-lg border-2 border-teal p-2"><strong>{n}</strong><br /><span className="text-sm">{d}</span></div></li>)}</ol>
        <p>AI helps with words. Tested code decides numbers. People make the consequential decisions.</p>
      </Card>
      <Card title="Agents"><Table head={['Agent', 'May', 'May not']} rows={[['Contract Reader', 'Read text', 'Change a contract, date or score'], ['Risk Explainer', 'Explain and suggest a fix', 'Change a score or gate result'], ['Notice Drafter', 'Create a draft and review item', 'Send'], ['Guard', 'Reject and fall back to a safe template', 'Decide a purchase']]} /><p className="text-sm">Limits: one agent plus Guard per request, 15 second timeout, one retry, 6,000 characters.</p></Card>
    </Page>
  );
}
const GLOSSARY = [['RMG', 'Ready-made garments'], ['BIN', 'Business identification number for VAT'], ['DIFE', 'Bangladesh factory inspection department'], ['ECC', 'Environmental clearance certificate'], ['OTD', 'On-time delivery'], ['AQL', 'Acceptance quality limit'], ['ZDHC MRSL', 'A restricted-chemicals list used in textiles'], ['PO', 'Purchase order']];
const LAW = [
  ['Bangladesh Labour Act and factory fire and environmental licensing', 'Factories need safe workplaces and the right fire and environmental papers.', 'https://dife.gov.bd', 'https://doe.gov.bd'],
  ['German Supply Chain Due Diligence Act', 'Certain companies must check human rights and environmental risks among suppliers.', 'https://bmas.de'],
  ['EU Corporate Sustainability Due Diligence Directive', 'Certain large companies must find and act on harm in their value chain.', 'https://commission.europa.eu'],
  ['US Uyghur Forced Labor Prevention Act', 'Goods linked to forced labour from certain sources can be stopped at US import.', 'https://cbp.gov'],
];
export function Docs() {
  return (
    <Page title="Documentation">
      <Card title="User guide"><ol className="list-decimal pl-5"><li>Add a supplier and check for duplicates.</li><li>Check documents and the questionnaire.</li><li>Run the Purchase Gate before signing an order.</li><li>If blocked, fix the reason or request an exception.</li><li>Watch renewals and contract notice dates.</li></ol><p><Link to="/demo-user">Take the guided demo</Link></p></Card>
      <Card title="Admin guide"><p>The director decides items in the <Link to="/admin/reviews">review queue</Link>. The admin turns non-critical warnings on or off. Anyone can reset their own demo data.</p></Card>
      <Card title="Rules">{RULES.map((r) => <p key={r.id}><strong>{r.id} {r.title}.</strong> {r.text}</p>)}</Card>
      <Card title="Glossary"><Table head={['Term', 'Meaning']} rows={GLOSSARY} /></Card>
      <Card title="Regulatory context (not legal advice)">
        {LAW.map(([name, plain, ...links]) => <div key={name}><p><strong>{name}.</strong> {plain}</p><p className="text-sm">Check current status at the official source: {links.map((l) => <a key={l} href={l} className="mr-2" rel="noreferrer" target="_blank">{l.replace('https://', '')}</a>)}</p></div>)}
      </Card>
      <Card title="Decisions"><ul className="list-disc pl-5"><li>Scores, dates and gate results come from tested code, not AI.</li><li>Practice mode is used unless a server key and model are set.</li><li>The score sits inside the purchase decision.</li><li>Demo date is fixed at 26 Dec 2026 so results never change.</li><li>For the bias check, a small supplier is under 12% of category spend.</li></ul></Card>
      <Card title="Live, Sandbox and Planned"><Table head={['Item', 'Status', 'Note']} rows={STATUS} /></Card>
      <Card title="Known limits"><List items={LIMITS} /></Card>
    </Page>
  );
}
export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState('');
  return <button className="btn btn-2" onClick={() => navigator.clipboard.writeText(text).then(() => setDone('Copied'), () => setDone('Select the text to copy'))}>{done || label}</button>;
}
export function Prompt() {
  return (
    <Page title="Master prompt" lead="The exact prompt used to build this product.">
      <Card><CopyButton text={prompt} label="Copy prompt" /><pre className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{prompt}</pre></Card>
    </Page>
  );
}
