import { supabase, toRow } from '../lib.mjs';

const answer = (status) => Response.json({ ok: status === 200 }, { status });

export default async (req) => {
  const body = await req.text();
  if (body.length > 5000) return answer(400);
  const data = new URLSearchParams(body);
  if (data.get('website-url')) return answer(200); // Only bots fill in the hidden field.
  const entry = toRow(data);
  if (!entry) return answer(400);
  try {
    // The same email twice keeps the first registration. The visitor is not told, so nobody can test who is registered.
    await supabase(`${entry.table}?on_conflict=email`, {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify(entry.row),
    });
    return answer(200);
  } catch (error) {
    console.error('Registration not saved:', error.message);
    return answer(503); // The website then sends the entry to Netlify Forms instead.
  }
};

export const config = {
  path: '/api/register',
  method: 'POST',
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
