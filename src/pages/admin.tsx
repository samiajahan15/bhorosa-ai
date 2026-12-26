import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Role } from '../data/schema';
import { useStore } from '../lib/store';
import { can, USER_NAME } from '../lib/permissions';
import { fmtDate } from '../lib/rules';
import { CLAIMS } from '../content/limits';
import { claimStatus } from '../content/testResults';
import { Badge, Card, Page, Table } from '../ui/kit';
import { DemoStart, } from './core';
import { TOUR } from '../ui/Layout';

export function Features() {
  return (
    <Page title="Feature claims" lead="Each claim works from a fresh visit with sample data, without live AI.">
      {CLAIMS.map((c) => (
        <Card key={c.id} title={`${c.id}. ${c.title}`}>
          <Badge tone={claimStatus(c.id) === 'Built' ? 'green' : 'red'}>{claimStatus(c.id)}</Badge>
          <p><strong>Where:</strong> {c.where}</p><p><strong>Do:</strong> {c.act}</p><p><strong>See:</strong> {c.see}</p>
          <Link className="btn btn-2" to={c.to}>Try it</Link>
        </Card>
      ))}
      <Card><p>Tried a claim already? <Link to="/admin">Reset the sample data</Link> to start fresh.</p></Card>
    </Page>
  );
}
export function DemoUser() {
  return (
    <Page title="Officer demo" lead="Nusrat buys dyeing for an export order. Five short steps.">
      <Card>
        <ol className="list-decimal pl-5">{['V-014 is on hold', 'The gate blocks the purchase order', 'Find the safer supplier', 'Request an exception', 'See the audit record'].map((x, i) => <li key={x}>{x}: {TOUR[i].text}</li>)}</ol>
        <DemoStart to={TOUR[0].to} role="officer" tour />
      </Card>
    </Page>
  );
}
export function DemoAdmin() {
  return (
    <Page title="Director demo" lead="The sample director approves or rejects requests.">
      <Card><DemoStart to="/admin" role="director" /></Card>
    </Page>
  );
}
export function Admin() {
  const s = useStore();
  const [done, setDone] = useState(false);
  const toggles = [['similarName', 'Similar supplier name warning (R-10)'], ['mediumCondition', 'Medium risk condition on gate results (R-06)'], ['staleQuestionnaire', 'Stale questionnaire warning (R-04)']] as const;
  return (
    <Page title="Admin" lead="Demo controls. Roles are simulated in this browser.">
      <Card title="Activity"><Table head={['Item', 'Count']} rows={[['Suppliers', s.vendors.length], ['Pending reviews', s.reviewItems.filter((r) => r.status === 'Pending').length], ['Audit events', s.auditEvents.length], ['Agent runs', s.agentRuns.length]]} /></Card>
      <Card title="Role">
        <label className="block">Demo role<select className="field" value={s.role} onChange={(e) => s.setRole(e.target.value as Role)}>{Role.options.map((r) => <option key={r} value={r}>{r}: {USER_NAME[r]}</option>)}</select></label>
        <Link className="btn" to="/admin/reviews">Open review queue</Link>
      </Card>
      <Card title="Rule warnings (non-critical)">
        {toggles.map(([k, label]) => <label key={k} className="flex gap-2"><input type="checkbox" checked={s.warnings[k]} disabled={!can(s.role, 'manageSettings')} onChange={() => s.toggleWarning(k)} />{label}</label>)}
        {!can(s.role, 'manageSettings') && <p className="text-sm">Only the admin role can change these.</p>}
        <p className="text-sm">Holds and approval limits cannot be turned off.</p>
      </Card>
      <Card title="Sample data">
        <button className="btn btn-2" onClick={() => { s.reset(); setDone(true); }}>Reset demo data</button>
        {done && <p role="status">Sample data is back to its starting state.</p>}
      </Card>
    </Page>
  );
}
export function Reviews() {
  const s = useStore();
  const [reason, setReason] = useState<Record<string, string>>({});
  const [error, setError] = useState<Record<string, string>>({});
  const items = [...s.reviewItems].sort((a, b) => Number(a.status !== 'Pending') - Number(b.status !== 'Pending') || Number(b.id === 'RV-003') - Number(a.id === 'RV-003'));
  const decide = (id: string, status: 'Approved' | 'Rejected') => setError({ ...error, [id]: s.decide(id, status, reason[id] ?? '') ?? '' });
  return (
    <Page title="Review queue" lead="A person decides. Rejecting needs a reason.">
      {s.role !== 'director' && <Card><p>You are the {s.role}. Only the director can decide.</p><button className="btn" onClick={() => s.setRole('director')}>Switch to sample director</button></Card>}
      {items.map((r) => (
        <Card key={r.id} title={`${r.id}: ${r.subject}`}>
          <p className="flex flex-wrap gap-2"><Badge tone={r.status === 'Approved' ? 'green' : r.status === 'Rejected' ? 'red' : 'amber'}>{r.status}</Badge>{r.type === 'notice' && <Badge tone="grey">Not sent</Badge>}</p>
          <p>{r.reason}</p><p className="text-sm">Requested by {r.requester} ({r.requesterRole})</p>
          {r.body && <details><summary className="cursor-pointer text-teal">Read the draft</summary><p className="whitespace-pre-wrap">{r.body}</p></details>}
          {r.status !== 'Pending' && <p>{r.status} by {r.reviewer}{r.decidedAt ? ` on ${fmtDate(r.decidedAt)}` : ''}. Reason: {r.decisionReason || 'none given'}{r.expiresAt ? `. Exception ends ${fmtDate(r.expiresAt)}` : ''}</p>}
          {r.status === 'Pending' && s.role === 'director' && (
            <>
              <label className="block">Reason for {r.id}<input className="field" maxLength={500} value={reason[r.id] ?? ''} onChange={(e) => setReason({ ...reason, [r.id]: e.target.value })} /></label>
              <div className="flex gap-2">
                <button className="btn" aria-label={`Approve ${r.id}`} disabled={!can(s.role, 'decide', { requester: r.requester })} onClick={() => decide(r.id, 'Approved')}>Approve</button>
                <button className="btn btn-2" aria-label={`Reject ${r.id}`} onClick={() => decide(r.id, 'Rejected')}>Reject</button>
              </div>
            </>
          )}
          {error[r.id] && <p role="alert" className="text-red-700">{error[r.id]}</p>}
        </Card>
      ))}
    </Page>
  );
}
