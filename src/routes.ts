export const ROUTES: { path: string; sample: string; heading: string }[] = [
  ['/', '/', 'Know if a supplier is safe to buy from, before you sign the purchase order.'],
  ['/app', '/app', 'Today'], ['/app/vendors', '/app/vendors', 'Suppliers'], ['/app/vendors/:id', '/app/vendors/V-014', 'Meghna Dyeing'],
  ['/app/onboarding', '/app/onboarding', 'Add a supplier'], ['/app/questionnaire/:id', '/app/questionnaire/V-021', 'Supplier questionnaire'],
  ['/app/gate', '/app/gate', 'Purchase Gate'], ['/app/contracts', '/app/contracts', 'Contract reader'], ['/app/renewals', '/app/renewals', 'Renewals'],
  ['/app/analytics', '/app/analytics', 'Supplier analytics'], ['/app/ask', '/app/ask', 'Ask Bhorosa'], ['/app/memory', '/app/memory', 'Supplier memory'],
  ['/features', '/features', 'Feature claims'], ['/demo-user', '/demo-user', 'Officer demo'], ['/demo-admin', '/demo-admin', 'Director demo'],
  ['/admin', '/admin', 'Admin'], ['/admin/reviews', '/admin/reviews', 'Review queue'], ['/data', '/data', 'Data and privacy'],
  ['/security', '/security', 'Security'], ['/architecture', '/architecture', 'Architecture'], ['/presentation', '/presentation', 'Presentation'],
  ['/pitchdeck', '/pitchdeck', 'Pitch deck'], ['/launch', '/launch', 'Launch kit'], ['/audit', '/audit', 'Audit and tests'],
  ['/docs', '/docs', 'Documentation'], ['/prompt', '/prompt', 'Master prompt'],
].map(([path, sample, heading]) => ({ path, sample, heading }));
