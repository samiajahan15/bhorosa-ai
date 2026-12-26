import type { Role } from '../data/schema.js';

export type Action = 'view' | 'export' | 'addSupplier' | 'addEvidence' | 'request' | 'decide' | 'editAnswers' | 'manageSettings' | 'askReview';
const MATRIX: Record<Role, Action[]> = {
  officer: ['view', 'export', 'addSupplier', 'addEvidence', 'request', 'askReview'],
  director: ['view', 'export', 'decide'],
  supplier: ['editAnswers', 'askReview'],
  auditor: ['view', 'export'],
  admin: ['view', 'export', 'manageSettings'],
};
export const ACTIONS: Action[] = ['view', 'addSupplier', 'addEvidence', 'request', 'decide', 'editAnswers', 'askReview', 'export', 'manageSettings'];
export const USER_NAME: Record<Role, string> = {
  officer: 'Nusrat (sample)', director: 'Director (sample)', supplier: 'Supplier user (sample)', auditor: 'Auditor (sample)', admin: 'Admin (sample)',
};
export interface Ctx { requester?: string; actor?: string; vendorId?: string; ownVendorId?: string }
/** The one permission check used by screens and tests. */
export function can(role: Role, action: Action, ctx: Ctx = {}): boolean {
  if (!MATRIX[role].includes(action)) return false;
  if (action === 'decide' && ctx.requester && ctx.requester === (ctx.actor ?? USER_NAME[role])) return false; // R-11
  if (role === 'supplier' && ctx.vendorId && ctx.vendorId !== ctx.ownVendorId) return false;
  return true;
}
export const SUPPLIER_OWN_ID = 'V-021';
