import raw from './test-results.json';

export interface TestRun { ranAt?: string; total?: number; passed?: number; failed?: number; tests?: { file: string; name: string; status: string; ms: number }[] }
export const testRun = raw as TestRun;
/** A claim is Built only if its own test passed in the last real run. */
export function claimStatus(id: string): 'Built' | 'Not built' {
  const own = testRun.tests?.filter((t) => t.name.startsWith(`${id}:`)) ?? [];
  return own.length && own.every((t) => t.status === 'passed') ? 'Built' : 'Not built';
}
