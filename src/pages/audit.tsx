import { useEffect, useState } from 'react';
import type { EvalResult } from '../data/schema';
import { useStore, assessVendor } from '../lib/store';
import { runEvals } from '../lib/evals';
import { testRun } from '../content/testResults';
import { CLAIMS } from '../content/limits';
import { claimStatus } from '../content/testResults';
import { Badge, Card, Page, Table } from '../ui/kit';

export default function Audit() {
  const s = useStore();
  const [evals, setEvals] = useState<EvalResult[]>([]);
  const [report, setReport] = useState(false);
  useEffect(() => { void runEvals().then(setEvals); }, []);
  const avg = (list: typeof s.vendors) => (list.length ? Math.round((list.reduce((n, v) => n + assessVendor(s, v.id)!.R, 0) / list.length) * 10) / 10 : 0);
  const small = s.vendors.filter((v) => v.spendShare < 12);
  const large = s.vendors.filter((v) => v.spendShare >= 12);
  const bias = { smallCount: small.length, smallAverage: avg(small), largeCount: large.length, largeAverage: avg(large), gap: Math.round((avg(large) - avg(small)) * 10) / 10 };
  const score = {
    buildTests: testRun.total ? `${testRun.passed} of ${testRun.total} passed` : 'Not run',
    aiCases: `${evals.filter((e) => e.pass).length} of ${evals.length} passed`,
    claims: `${CLAIMS.filter((c) => claimStatus(c.id) === 'Built').length} of ${CLAIMS.length} built`,
    auditEvents: s.auditEvents.length,
    signedOutVisitorCheck: 'Not executed by the builder',
  };
  const json = JSON.stringify({ demoDate: '2026-12-26', scorecard: score, bias, aiCases: evals, buildTests: testRun, auditTrail: s.auditEvents, agentRuns: s.agentRuns }, null, 2);
  return (
    <Page title="Audit and tests" lead="What happened, who decided, and what was tested.">
      <Card>
        <button className="btn" onClick={() => setReport(true)}>Generate report</button>
        {report && (
          <div role="status" className="space-y-2">
            <h2>Scorecard</h2>
            <Table head={['Measure', 'Result']} rows={[['Build tests', score.buildTests], ['AI test cases', score.aiCases], ['Feature claims', score.claims], ['Audit events', score.auditEvents], ['Signed-out visitor check', score.signedOutVisitorCheck]]} />
            <a className="btn btn-2" download="bhorosa-report.json" href={`data:application/json;charset=utf-8,${encodeURIComponent(json)}`}>Download JSON</a>
          </div>
        )}
      </Card>
      <Card title="Audit trail (newest first)">
        <Table head={['Time', 'Who', 'What', 'Details', 'Rules', 'Source']} rows={s.auditEvents.slice(0, 60).map((e) => [
          e.time.slice(0, 16).replace('T', ' '), e.actor, e.action, `${e.detail}${e.agent ? ` · ${e.mode}, Guard ${e.guard}, confidence ${e.confidence}` : ''}`, e.ruleIds.join(', '), e.source])} />
      </Card>
      <Card title="Build test results">
        {testRun.total ? (
          <>
            <p>Run at {testRun.ranAt?.slice(0, 16).replace('T', ' ')} UTC: <strong>{score.buildTests}</strong>, {testRun.failed} failed. Written by the test run itself.</p>
            <details><summary className="cursor-pointer text-teal">Show every test</summary>
              <Table head={['Test', 'File', 'Result']} rows={testRun.tests!.map((t) => [t.name, t.file, <Badge tone={t.status === 'passed' ? 'green' : 'red'}>{t.status === 'passed' ? 'Pass' : 'Fail'}</Badge>])} /></details>
          </>
        ) : <p>No test run has been recorded.</p>}
      </Card>
      <Card title="10 AI test cases (Practice mode, run now in your browser)">
        <Table head={['Case', 'Expected', 'Observed', 'Result', 'Time']} rows={evals.map((e) => [e.name, e.expected, e.observed, <Badge tone={e.pass ? 'green' : 'red'}>{e.pass ? 'Pass' : 'Fail'}</Badge>, `${e.ms} ms`])} />
      </Card>
      <Card title="Bias check: small and large suppliers">
        <p>Small (under 12% of category spend, {bias.smallCount}): average risk <strong>{bias.smallAverage}</strong>. Large ({bias.largeCount}): average risk <strong>{bias.largeAverage}</strong>. Gap: <strong>{bias.gap}</strong> points.</p>
        <p>Spend share adds risk to suppliers you depend on. Missing paperwork can hurt small firms more, because they have fewer staff to keep papers current. Review reasons, not only the score. A supplier can ask for a human review.</p>
      </Card>
    </Page>
  );
}
