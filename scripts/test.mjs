// Runs Vitest and writes what really happened to src/content/test-results.json.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { relative } from 'node:path';

const tmp = 'vitest-raw.json';
const run = spawnSync('npx', ['vitest', 'run', '--reporter=default', '--reporter=json', `--outputFile.json=${tmp}`], { stdio: 'inherit' });
const raw = JSON.parse(readFileSync(tmp, 'utf8'));
rmSync(tmp);
const tests = raw.testResults.flatMap((f) => f.assertionResults.map((a) => ({
  file: relative(process.cwd(), f.name), name: a.title, status: a.status, ms: Math.round(a.duration ?? 0),
})));
writeFileSync('src/content/test-results.json', JSON.stringify({
  ranAt: new Date(raw.startTime).toISOString(), total: raw.numTotalTests, passed: raw.numPassedTests, failed: raw.numFailedTests, tests,
}, null, 1) + '\n');
process.exit(run.status ?? 1);
