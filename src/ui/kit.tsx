import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, XCircle, Info } from 'lucide-react';

export function Page({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <header><h1>{title}</h1>{lead && <p className="mt-1 text-lg opacity-80">{lead}</p>}</header>
      {children}
    </div>
  );
}
export function Card({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
  return <section className={`card space-y-2 ${className}`}>{title && <h2>{title}</h2>}{children}</section>;
}
const TONE = {
  green: ['bg-green-50 text-green-800 border-green-300', CheckCircle2], amber: ['bg-amber-50 text-amber-900 border-amber-300', AlertTriangle],
  red: ['bg-red-50 text-red-800 border-red-300', XCircle], grey: ['bg-stone-100 text-stone-700 border-stone-300', Info],
} as const;
export type Tone = keyof typeof TONE;
export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  const [cls, Icon] = TONE[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-sm font-semibold ${cls}`}><Icon size={14} aria-hidden />{children}</span>;
}
export const levelTone = (l: string): Tone => (l === 'High' ? 'red' : l === 'Medium' ? 'amber' : 'green');
export function Why({ children }: { children: ReactNode }) {
  return <details className="rounded-lg border border-stone-200 p-2"><summary className="cursor-pointer font-semibold text-teal">Why?</summary><div className="mt-2 text-base">{children}</div></details>;
}
export function ModeLabel({ mode }: { mode: 'Practice' | 'Live' }) {
  return <Badge tone="grey">{mode === 'Live' ? 'Live AI' : 'Practice mode, no live AI'}</Badge>;
}
export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  if (!rows.length) return <p>Nothing to show yet.</p>;
  return (
    <div className="scroll"><table><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
  );
}
