import { supabase, toRow } from '../lib.mjs';

const answer = (status) => Response.json({ ok: status === 200 }, { status });

// Netlify emails the founders about each entry in the form "pranesimas". It says who registered (landlord or student)
// but holds no personal details: those stay in Supabase. A failed alert must not fail the registration.
async function alertFounders(table) {
  try {
    const res = await fetch(process.env.URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ 'form-name': 'pranesimas', kas: table === 'landlords' ? 'Naujas nuomotojas' : 'Naujas studentas', kur: 'Supabase > Table Editor' }).toString(),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error(`Netlify Forms answered ${res.status}`);
  } catch (error) {
    console.error('Alert not sent:', error.message);
  }
}

export default async (req) => {
  const body = await req.text();
  if (body.length > 5000) return answer(400);
  const data = new URLSearchParams(body);
  if (data.get('website-url')) return answer(200); // Only bots fill in the hidden field.
  const entry = toRow(data);
  if (!entry) return answer(400);
  try {
    // The same email twice keeps the first registration. The visitor is not told, so nobody can test who is registered.
    const saved = await supabase(`${entry.table}?on_conflict=email`, {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify(entry.row),
    });
    if ((await saved.json()).length) await alertFounders(entry.table);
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
