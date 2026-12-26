import { Routes, Route, Link } from 'react-router-dom';
import Layout from './ui/Layout';
import { Page } from './ui/kit';
import { Landing, AppHome, Vendors, VendorDetail, Onboarding, QuestionnairePage, Gate } from './pages/core';
import { Contracts, Renewals, Analytics, Ask, Memory } from './pages/more';
import { Features, DemoUser, DemoAdmin, Admin, Reviews } from './pages/admin';
import Audit from './pages/audit';
import { DataPage, Security, Architecture, Docs, Prompt } from './pages/info';
import { Presentation, Pitch, Launch } from './pages/business';

const PAGES: [string, () => React.ReactNode][] = [
  ['/', Landing], ['/app', AppHome], ['/app/vendors', Vendors], ['/app/vendors/:id', VendorDetail], ['/app/onboarding', Onboarding],
  ['/app/questionnaire/:id', QuestionnairePage], ['/app/gate', Gate], ['/app/contracts', Contracts], ['/app/renewals', Renewals], ['/app/analytics', Analytics],
  ['/app/ask', Ask], ['/app/memory', Memory], ['/features', Features], ['/demo-user', DemoUser], ['/demo-admin', DemoAdmin], ['/admin', Admin],
  ['/admin/reviews', Reviews], ['/data', DataPage], ['/security', Security], ['/architecture', Architecture], ['/presentation', Presentation],
  ['/pitchdeck', Pitch], ['/launch', Launch], ['/audit', Audit], ['/docs', Docs], ['/prompt', Prompt],
];
export default function App() {
  return (
    <Layout>
      <Routes>
        {PAGES.map(([path, C]) => <Route key={path} path={path} element={<C />} />)}
        <Route path="*" element={<Page title="Page not found"><p><Link to="/">Go to the start page</Link></p></Page>} />
      </Routes>
    </Layout>
  );
}
