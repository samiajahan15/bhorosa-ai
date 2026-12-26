export const PATTERNS = {
  email: /[\w.+-]+@[\w-]+\.[\w.]+/g,
  phone: /(\+?88[\s-]?)?01\d{3}[\s-]?\d{6}|\+\d[\d\s-]{8,}\d/g,
  id: /\b\d[\d-]{7,}\d\b/g,
};
/** Dates (2026-12-26) stay readable; phones, emails and ID-like numbers are hidden. */
export function mask(text: string): string {
  return text.replace(PATTERNS.email, '[email hidden]').replace(PATTERNS.phone, '[phone hidden]')
    .replace(PATTERNS.id, (m) => (/^\d{4}-\d{2}-\d{2}$/.test(m) ? m : '[number hidden]'));
}
export const hasUnmasked = (text: string) => mask(text) !== text;
