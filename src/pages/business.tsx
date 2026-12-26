import { useState } from 'react';
import { COST, PRICE, projection, money } from '../lib/business';
import { Badge, Card, Page, Table } from '../ui/kit';
import { CopyButton } from './info';

interface Slide { title: string; points: string[]; table?: boolean }
function Deck({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const s = slides[i];
  return (
    <Card className="min-h-80">
      <p className="text-sm">Slide {i + 1} of {slides.length}</p>
      <h2 className="!text-2xl">{s.title}</h2>
      <ul className="list-disc space-y-2 pl-5 text-lg">{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
      {s.table && <FiveYear />}
      <div className="flex gap-2"><button className="btn btn-2" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button><button className="btn" disabled={i === slides.length - 1} onClick={() => setI(i + 1)}>Next slide</button></div>
    </Card>
  );
}
function FiveYear() {
  const rows = projection();
  const last = rows[4];
  return (
    <div>
      <Badge tone="grey">Projection</Badge>
      <Table head={['Year', 'Mid-size buyers', 'Large groups', 'Supplier profiles', 'Revenue']} rows={rows.map((r) => [r.year,
        `${r.mid.toLocaleString()} = ${money(r.mid * PRICE.mid)}`, `${r.large.toLocaleString()} = ${money(r.large * PRICE.large)}`, `${r.supplier.toLocaleString()} = ${money(r.supplier * PRICE.supplier)}`, money(r.revenue)])} />
      <p>Projection: year 5 cost to serve {money(last.mid * COST.mid)} + {money(last.large * COST.large)} + {money(last.supplier * COST.supplier)} = {money(last.cost)}, gross margin {Math.round(last.margin * 100)}%.</p>
    </div>
  );
}
const problem: Slide = { title: 'The problem', points: ['Supplier papers sit in Excel, email and WhatsApp.', 'An expired fire licence is often found at a buyer audit, or when goods are late.', 'Assumption: 150 suppliers x 6 documents = 900 documents; 12 staff hours a week chasing them.', 'Assumption: one late US$200,000 shipment at a 5% discount costs US$10,000.'] };
const user: Slide = { title: 'The user', points: ['Procurement and compliance officer at a garment factory in Gazipur or Dhaka.', 'Buys fabric, trims, dyeing and washing from about 150 suppliers (Assumption).'] };
const why: Slide = { title: 'Why now', points: ['Foreign buyers ask for more supplier checks. Check current rules at official sources.', 'AI can now read messy contracts and messages, while tested code keeps the numbers right.'] };
const gateSlide: Slide = { title: 'The Purchase Gate', points: ['A risk score nobody opens changes nothing.', 'Every purchase order gets Go, Needs approval or Blocked.', 'With the reason, the rule, the fix and a safer supplier.'] };
const demo: Slide = { title: 'Demo', points: ['PO-1042 to Meghna Dyeing: Blocked, fire licence expired 15 Dec 2026 (sample data).', 'Turag Dyeing is safer and, on true cost, US$2,000 cheaper on 40,000 kg.', 'Target, not a result: vendor approval from 15 days to 4.', 'Target: expired critical documents from 10 to 0. Chasing time from 12 to 4 hours a week.'] };
const safe: Slide = { title: 'How AI stays safe', points: ['AI reads, explains and drafts. It never calculates or decides.', 'Guard checks shape, rule IDs, numbers and privacy.', 'People approve suppliers, exceptions, large orders and notices.'] };
export function Presentation() {
  return <Page title="Presentation"><Deck slides={[problem, user, why, gateSlide, demo, safe,
    { title: 'What is built', points: ['Nine claims you can try at /features.', 'Sample data and Practice mode. Demo roles only.'] },
    { title: 'Next', points: ['10 design partners in Gazipur.', 'Real sign-in and database before any real data.'] }]} /></Page>;
}
export function Pitch() {
  return (
    <Page title="Pitch deck" lead="Business figures are projections, not results.">
      <Deck slides={[problem, user, why, gateSlide, demo, safe,
        { title: 'Alternatives', points: ['Excel and email: free and familiar, but nothing stops a risky order.', 'Large procurement suites: broad, and may be more than one factory needs.', 'Consultants: deep knowledge, but checks happen at points in time.'] },
        { title: 'Business model', points: [`Projection: mid-size buyers US$${PRICE.mid.toLocaleString()} a year; large groups US$${PRICE.large.toLocaleString()}.`, `Projection: optional verified supplier profile US$${PRICE.supplier} a year. Answering buyers stays free.`, `Projection: yearly cost to serve US$${COST.mid}, US$${COST.large.toLocaleString()} and US$${COST.supplier}.`, 'Paying never changes a score.'] },
        { title: '5-year table', points: ['Assumption to test: each buyer invites its suppliers, and a verified profile is reused with the next buyer.'], table: true },
        { title: 'Local to global', points: ['Local: 50 garment factories in Gazipur and Dhaka, Bangla first, light pages.', 'National: Chattogram, Narayanganj, then leather, pharma, food; BDT, local bank and mobile payments.', 'Vietnam: Vietnamese, VND, local data law, Singapore hosting option.', 'Germany: German, EUR, GDPR and supply-chain law, EU hosting.', 'United States: English, USD, forced-labour import rules, state privacy laws, US hosting.', 'Country packs add data, not new code. Legal review before each launch.'] },
        { title: 'First 100 customers (Projection)', points: ['1,000 factories contacted, 300 demos, 150 free 30-day pilots, 100 paid, by about month 15.'] },
        { title: 'The ask', points: ['10 design partner factories in Gazipur.', 'Introductions to 5 compliance consultants.', 'A free check of 20 suppliers’ documents to start.'] }]} />
      <Card title="Five-year projection"><FiveYear /></Card>
    </Page>
  );
}
const COPY = [
  ['Launch post (English)', 'Stop risky orders before they are signed. Bhorosa AI checks a supplier’s documents and risk before your purchase order, and tells you why. We are looking for garment factories in Gazipur to try it.'],
  ['Launch post (Bangla)', 'সই করার আগেই ঝুঁকিপূর্ণ অর্ডার থামান। ভরসা AI ক্রয় আদেশের আগে সরবরাহকারীর কাগজপত্র ও ঝুঁকি যাচাই করে এবং কারণ জানায়। গাজীপুরের পোশাক কারখানাগুলোকে আমরা এটি ব্যবহার করে দেখতে আমন্ত্রণ জানাচ্ছি।'],
  ['WhatsApp message', 'Hello, would you like a free check of documents for 20 of your suppliers? Bhorosa shows what is expired or missing before you sign the next order.'],
  ['Email 1: the problem', 'Subject: Is every supplier licence current?\n\nHello,\nExpired licences often surface at a buyer audit. Bhorosa checks before you sign. May we check 20 suppliers’ documents for free?'],
  ['Email 2: the demo', 'Subject: See an order blocked, with the reason\n\nHello,\nIn our sample, a dyeing order is blocked because a fire licence expired, and a safer supplier is shown. Would a 20 minute demo help?'],
  ['Email 3: the pilot', 'Subject: A free 30-day pilot\n\nHello,\nWe are inviting design partners for a free 30-day pilot. Reply with a time that suits you. If not now, no problem.'],
];
export function Launch() {
  return (
    <Page title="Launch kit" lead="Stop risky orders before they are signed.">
      {COPY.map(([title, text]) => <Card key={title} title={title}><p className="whitespace-pre-wrap">{text}</p><CopyButton text={text} /></Card>)}
      <Card title="Channels"><Table head={['Channel', 'Weekly action', 'Measure']} rows={[['Factory association events', 'Attend or follow up one event', 'Demos booked'], ['Compliance consultants', 'Meet two consultants', 'Pilots referred'], ['LinkedIn for sourcing managers', 'Two short posts', 'Replies and demo requests'], ['Buyer-to-supplier invitations', 'Invite pilot suppliers', 'Profiles completed']]} /></Card>
      <Card title="First 100 paying customers"><Badge tone="grey">Projection, by about month 15</Badge><p>1,000 factories contacted → 300 demos → 150 free 30-day pilots → 100 paid.</p><Table head={['When', 'Action']} rows={[['Weeks 1-4', '10 design partners in Gazipur'], ['Months 2-6', '40 pilots through 5 consultants'], ['Months 7-15', 'Referrals and events']]} /><p>Offer: a free check of 20 suppliers’ documents.</p></Card>
    </Page>
  );
}
