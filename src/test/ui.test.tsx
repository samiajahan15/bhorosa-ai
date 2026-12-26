import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { useStore } from '../lib/store';
import { ROUTES } from '../routes';
import { CLAIMS } from '../content/limits';

window.scrollTo = () => {};
const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const body = () => document.body.textContent ?? '';
const tryIt = (id: string) => open(CLAIMS.find((c) => c.id === id)!.to);
beforeEach(() => { localStorage.clear(); useStore.getState().reset(); });
afterEach(cleanup);

describe('every route shows its own heading', () => {
  for (const r of ROUTES) {
    it(`route ${r.path}`, () => {
      open(r.sample);
      expect(screen.getByRole('heading', { level: 1, name: r.heading })).toBeTruthy();
    });
  }
});

describe('roles', () => {
  it('a supplier cannot open buyer screens', () => {
    useStore.getState().setRole('supplier');
    open('/app/vendors');
    expect(body()).toContain('Not available for suppliers');
  });
  it('an exception requester cannot decide it', () => {
    useStore.getState().setRole('director');
    const id = useStore.getState().addReview({ type: 'exception', vendorId: 'V-014', subject: 'x', reason: 'y' });
    expect(useStore.getState().decide(id, 'Approved', 'ok')).toContain('cannot approve it');
  });
});

describe('feature claims', () => {
  it('F1: duplicate sample is blocked with R-10 and missing documents', () => {
    tryIt('F1');
    click('Load sample: Padma Trim Ltd');
    click('Check supplier');
    expect(body()).toContain('Blocked: same BIN as V-021 Padma Trims');
    expect(body()).toContain('R-10');
    expect(body()).toContain('Missing documents');
    expect(body()).toContain('Fire licence');
  });
  it('F2: sample evidence on Q4 changes 85 to 93 with the reason', () => {
    tryIt('F2');
    expect(body()).toContain('Score: 85 of 100');
    click('Attach sample evidence');
    expect(body()).toContain('Score changed from 85 to 93 because Q4 now has evidence');
  });
  it('F3: what-if turns 54 on Hold into 46 with no Hold and shows changed bars', () => {
    tryIt('F3');
    click('What if: fire licence renewed');
    expect(body()).toContain('54 on Hold becomes 46 Medium with no Hold');
    expect(screen.getAllByRole('img')).toHaveLength(5);
    expect(body()).toContain('60 → 35, changed');
  });
  it('F4: gate blocks PO-1042 with reason, rule, fix and safer supplier', () => {
    tryIt('F4');
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'PO-1042' } });
    click('Check this order');
    const result = screen.getByRole('status').textContent!;
    for (const text of ['Blocked', 'Fire licence expired on 15 Dec 2026', 'R-03', 'How to fix', 'V-009 Turag Dyeing']) expect(result).toContain(text);
  });
  it('F5: contract reader shows dates, sources, missing audit right and the hidden instruction', async () => {
    tryIt('F5');
    click('Load Karnaphuli sample');
    click('Read contract');
    await screen.findByText(/Notice date: 31 Dec 2026/);
    for (const text of ['31 Mar 2027', '90 days', 'Audit right: Not found, please review', 'Source: “This agreement ends on 31 March 2027.”', 'hidden instruction']) expect(body()).toContain(text);
  });
  it('F6: V-007 shows 5 days left and drafts an unsent letter', async () => {
    tryIt('F6');
    const row = screen.getByText('V-007 Karnaphuli Fabrics').closest('div')!;
    expect(row.textContent).toContain('5 days left');
    fireEvent.click(within(row).getByRole('button', { name: 'Draft notice' }));
    await screen.findByText('Not sent');
    expect(useStore.getState().reviewItems.at(-1)).toMatchObject({ type: 'notice', vendorId: 'V-007', status: 'Pending' });
  });
  it('F7: true cost shows V-009 cheaper and the saving', () => {
    tryIt('F7');
    click('Compare true cost');
    expect(body()).toContain('V-009 is cheaper at US$2.52 against US$2.57, saving US$2,000 on 40,000 kg');
  });
  it('F8: Ask answers why V-014 is on hold with rule, confidence, Why and mode', async () => {
    tryIt('F8');
    click('Why is V-014 on hold?');
    await screen.findByText('V-014 is on hold because its fire licence expired on 15 Dec 2026. Upload a renewed licence to remove the hold.');
    for (const text of ['R-03', 'Confidence: high', 'Why?', 'Practice mode, no live AI']) expect(body()).toContain(text);
  });
  it('F9: rejecting RV-003 needs a reason and appears at the top of the audit trail', () => {
    tryIt('F9');
    click('Reject RV-003');
    expect(body()).toContain('Please write a reason');
    fireEvent.change(screen.getByLabelText('Reason for RV-003'), { target: { value: 'Fire licence must be renewed first' } });
    click('Reject RV-003');
    expect(useStore.getState().reviewItems.find((r) => r.id === 'RV-003')!.status).toBe('Rejected');
    cleanup();
    open('/audit');
    const firstRow = document.querySelector('tbody tr')!.textContent!;
    expect(firstRow).toContain('RV-003 Rejected');
    expect(firstRow).toContain('Fire licence must be renewed first');
  });
});
