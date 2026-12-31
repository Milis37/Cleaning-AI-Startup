import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import register from '../netlify/functions/register.mjs';
import upkeep from '../netlify/functions/upkeep.mjs';

process.env.SUPABASE_URL = 'https://example.supabase.co/';
process.env.URL = 'https://site.test';
process.env.SUPABASE_SECRET_KEY = 'test-key';
let calls; let reply;
beforeEach(() => { calls = []; reply = () => Response.json([{ id: 1 }], { status: 201 }); });
globalThis.fetch = async (url, options) => { calls.push({ url, ...options }); return reply(); };
console.error = () => {};

const landlord = { role: 'nuomotojas', kalba: 'lt', vardas: ' Ona ', 'el-pastas': 'Ona@Example.com', telefonas: '', rajonas: 'Žvėrynas', butai: '2-5', 'website-url': '' };
const student = { role: 'studentas', kalba: 'en', vardas: 'Jonas', 'el-pastas': 'jonas@example.com', telefonas: '+370 600 00000', universitetas: 'Vilnius Tech', studijos: 'Energetika', laikas: 'darbo dienomis, savaitgaliais' };
const send = async (fields) => (await register(new Request('https://x.test/api/register', { method: 'POST', body: new URLSearchParams(fields).toString() }))).status;

test('a landlord is saved in the landlords table', async () => {
  assert.equal(await send(landlord), 200);
  assert.equal(calls[0].url, 'https://example.supabase.co/rest/v1/landlords?on_conflict=email');
  assert.deepEqual(JSON.parse(calls[0].body), { name: 'Ona', email: 'ona@example.com', phone: null, language: 'lt', area: 'Žvėrynas', flats: '2-5' });
});

test('a student is saved in the students table', async () => {
  assert.equal(await send(student), 200);
  assert.match(calls[0].url, /\/students\?/);
  assert.deepEqual(JSON.parse(calls[0].body), { name: 'Jonas', email: 'jonas@example.com', phone: '+370 600 00000', language: 'en', university: 'Vilnius Tech', study_field: 'Energetika', weekdays: true, weekends: true });
});

test('wrong entries and bots never reach the database', async () => {
  for (const bad of [{ vardas: '' }, { 'el-pastas': 'nope' }, { 'el-pastas': 'a@b' }, { rajonas: '' }, { butai: '99' }, { role: 'admin' }, { vardas: 'x'.repeat(81) }]) {
    assert.equal(await send({ ...landlord, ...bad }), 400);
  }
  assert.equal(await send({ ...student, laikas: '' }), 400);
  assert.equal(await send({ ...landlord, 'website-url': 'http://spam.example' }), 200);
  assert.equal(calls.length, 0);
});

test('a database problem is reported, so the website can use its fallback', async () => {
  reply = () => Response.json({ code: '42P01' }, { status: 404 });
  assert.equal(await send(landlord), 503);
  reply = () => { throw new Error('network'); };
  assert.equal(await send(landlord), 503);
});

test('founders get an alert without personal details, once per person', async () => {
  await send(landlord);
  assert.equal(calls[1].url, 'https://site.test');
  assert.match(calls[1].body, /form-name=pranesimas/);
  assert.doesNotMatch(calls[1].body, /Ona|example/i);
  calls = []; reply = () => Response.json([]);
  await send(landlord);
  assert.equal(calls.length, 1);
});

test('a failed alert does not fail the registration', async () => {
  let n = 0;
  reply = () => { if (n++) throw new Error('forms down'); return Response.json([{ id: 1 }]); };
  assert.equal(await send(student), 200);
});

test('upkeep deletes only old entries of people we are not working with', async () => {
  await upkeep();
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.equal(call.method, 'DELETE');
    assert.match(call.url, /\?status=neq\.active&created_at=lt\.\d{4}-/);
  }
});
