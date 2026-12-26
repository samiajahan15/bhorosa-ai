import type { IncomingMessage, ServerResponse } from 'node:http';
import { Request, run, type LiveModel } from '../src/lib/agents/run.js';

const hits: number[] = [];
const send = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(body));
};

function liveModel(): LiveModel | undefined {
  const key = process.env.ANTHROPIC_API_KEY;
  const model = process.env.AI_MODEL;
  if (!key || !model) return undefined;
  return async (system, user) => {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: 900, system, messages: [{ role: 'user', content: user }] }),
    });
    if (!r.ok) throw new Error('model request failed');
    const j = (await r.json()) as { content: { text?: string }[] };
    return j.content.map((c) => c.text ?? '').join('');
  };
}

export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  if (req.method === 'GET') return send(res, 200, { ok: true, mode: liveModel() ? 'Live' : 'Practice' });
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
  const t = Date.now();
  while (hits.length && t - hits[0] > 60000) hits.shift();
  if (hits.length >= 20) return send(res, 429, { error: 'Too many requests. Please wait a minute.' });
  hits.push(t);
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const parsed = Request.safeParse(body);
    if (!parsed.success) return send(res, 400, { error: 'The request was not valid.' });
    return send(res, 200, await run(parsed.data, liveModel()));
  } catch {
    return send(res, 500, { error: 'Something went wrong. Please try again.' });
  }
}
