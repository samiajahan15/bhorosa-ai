import { useStore } from '../lib/store';

const BN: Record<string, string> = {
  Home: 'হোম', Suppliers: 'সরবরাহকারী', Gate: 'গেট', Renewals: 'নবায়ন', More: 'আরও', 'Add a supplier': 'সরবরাহকারী যোগ করুন',
  'Purchase Gate': 'ক্রয় গেট', Contracts: 'চুক্তি', Analytics: 'বিশ্লেষণ', 'Ask Bhorosa': 'ভরসাকে জিজ্ঞাসা', Memory: 'স্মৃতি',
  'Review queue': 'অনুমোদন তালিকা', Admin: 'অ্যাডমিন', Audit: 'অডিট', Docs: 'নির্দেশিকা', Features: 'ফিচার',
  Today: 'আজ', 'Do this next': 'এখন এটি করুন', 'On hold': 'স্থগিত', 'Renewals due': 'নবায়ন বাকি', "Today's priorities": 'আজকের অগ্রাধিকার',
  'Waiting for review': 'অনুমোদনের অপেক্ষায়', 'Open this supplier': 'এই সরবরাহকারী খুলুন',
  Go: 'এগিয়ে যান', 'Needs approval': 'অনুমোদন লাগবে', Blocked: 'আটকানো হয়েছে', 'Check this order': 'এই অর্ডার যাচাই করুন',
  'Purchase order': 'ক্রয় আদেশ', Why: 'কারণ', Rule: 'নিয়ম', 'How to fix': 'সমাধান', Conditions: 'শর্ত', 'Safer supplier': 'নিরাপদ সরবরাহকারী',
  'Request exception': 'ব্যতিক্রম অনুরোধ', 'Send for approval': 'অনুমোদনের জন্য পাঠান',
};
export function useT() {
  const lang = useStore((s) => s.lang);
  return (k: string) => (lang === 'bn' ? BN[k] ?? k : k);
}
