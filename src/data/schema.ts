import { z } from 'zod';

export const Category = z.enum(['fabric', 'trims', 'dyeing', 'washing', 'packaging']);
export const DocType = z.enum(['trade_licence', 'bin_certificate', 'fire_licence', 'group_insurance', 'ecc', 'chemical_declaration']);
export const Role = z.enum(['officer', 'director', 'supplier', 'auditor', 'admin']);

export const Vendor = z.object({
  id: z.string().regex(/^V-\d{3}$/),
  name: z.string().min(2).max(80),
  category: Category,
  bin: z.string().max(20),
  location: z.string().max(60),
  otd: z.number().min(0).max(100).nullable(),
  defectRate: z.number().min(0).max(100).nullable(),
  spendShare: z.number().min(0).max(100),
  status: z.enum(['Active', 'Pending approval', 'Rejected']),
});
export const Doc = z.object({
  vendorId: z.string(), type: DocType, expiresAt: z.string().nullable(),
  status: z.enum(['on_file', 'missing']), source: z.string(),
});
export const Answer = z.enum(['Yes', 'Partly', 'No']);
export const Questionnaire = z.object({
  vendorId: z.string(), answers: z.array(Answer).length(12),
  evidence: z.array(z.string()).length(12), completedAt: z.string(),
});
export const Finding = z.object({ field: z.string(), value: z.string(), sourceSentence: z.string(), ruleId: z.string() });
export const Contract = z.object({
  id: z.string(), vendorId: z.string(), title: z.string(), text: z.string().max(6000),
  endDate: z.string().nullable(), noticeDays: z.number().nullable(), findings: z.array(Finding),
});
export const PurchaseOrder = z.object({ id: z.string(), vendorId: z.string(), item: z.string(), amount: z.number().positive(), gateResult: z.string().nullable() });
export const Quote = z.object({ vendorId: z.string(), pricePerKg: z.number().positive() });
export const ReviewItem = z.object({
  id: z.string(), type: z.enum(['supplier', 'exception', 'po', 'notice', 'question']),
  subject: z.string(), vendorId: z.string(), poId: z.string().optional(),
  requester: z.string(), requesterRole: Role, reason: z.string().max(500),
  status: z.enum(['Pending', 'Approved', 'Rejected']),
  body: z.string().optional(), decisionReason: z.string().optional(), reviewer: z.string().optional(),
  decidedAt: z.string().optional(), expiresAt: z.string().optional(),
});
export const AgentRun = z.object({
  id: z.string(), time: z.string(), agent: z.string(), mode: z.enum(['Practice', 'Live']), maskedInput: z.string(),
  ruleIds: z.array(z.string()), guard: z.string(), confidence: z.string(), outcome: z.string(),
});
export const AuditEvent = z.object({
  id: z.string(), time: z.string(), actor: z.string(), action: z.string(), detail: z.string(),
  ruleIds: z.array(z.string()), source: z.enum(['Sample history', 'This session']),
  agent: z.string().optional(), mode: z.string().optional(), guard: z.string().optional(), confidence: z.string().optional(),
});
export const Consent = z.object({ vendorId: z.string(), purpose: z.string(), grantedAt: z.string(), withdrawnAt: z.string().nullable() });
export const EvalResult = z.object({ id: z.string(), name: z.string(), expected: z.string(), observed: z.string(), pass: z.boolean(), ms: z.number() });
export const MemoryFact = z.object({
  id: z.string(), vendorId: z.string(), kind: z.enum(['fact', 'exception', 'decision']), text: z.string().max(300),
  tag: z.enum(['Confirmed by a person', 'Sample data', 'AI suggestion']),
});

export type Category = z.infer<typeof Category>;
export type DocType = z.infer<typeof DocType>;
export type Role = z.infer<typeof Role>;
export type Vendor = z.infer<typeof Vendor>;
export type Doc = z.infer<typeof Doc>;
export type Answer = z.infer<typeof Answer>;
export type Questionnaire = z.infer<typeof Questionnaire>;
export type Finding = z.infer<typeof Finding>;
export type Contract = z.infer<typeof Contract>;
export type PurchaseOrder = z.infer<typeof PurchaseOrder>;
export type Quote = z.infer<typeof Quote>;
export type ReviewItem = z.infer<typeof ReviewItem>;
export type AgentRun = z.infer<typeof AgentRun>;
export type AuditEvent = z.infer<typeof AuditEvent>;
export type Consent = z.infer<typeof Consent>;
export type EvalResult = z.infer<typeof EvalResult>;
export type MemoryFact = z.infer<typeof MemoryFact>;
