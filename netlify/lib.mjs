// Shared by the functions in netlify/functions.
const text = (data, name, max) => {
  const value = (data.get(name) || '').trim();
  return value.length <= max ? value : '';
};

// Turns the website form into a table name and a row, or null if something required is missing or wrong.
export function toRow(data) {
  const phone = (data.get('telefonas') || '').trim();
  const person = {
    name: text(data, 'vardas', 80),
    email: text(data, 'el-pastas', 150).toLowerCase(),
    phone: phone || null,
    language: data.get('kalba') === 'en' ? 'en' : 'lt',
  };
  if (!person.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(person.email) || phone.length > 30) return null;

  if (data.get('role') === 'nuomotojas') {
    const row = { ...person, area: text(data, 'rajonas', 80), flats: data.get('butai') };
    return row.area && ['1', '2-5', '6+'].includes(row.flats) ? { table: 'landlords', row } : null;
  }
  if (data.get('role') === 'studentas') {
    const times = data.getAll('laikas').join(', ');
    const row = {
      ...person,
      university: text(data, 'universitetas', 120),
      study_field: text(data, 'studijos', 120),
      weekdays: times.includes('darbo dienomis'),
      weekends: times.includes('savaitgaliais'),
    };
    return row.university && row.study_field && (row.weekdays || row.weekends) ? { table: 'students', row } : null;
  }
  return null;
}

// SUPABASE_SECRET_KEY can read everything. It lives only in Netlify's environment variables.
export async function supabase(path, options = {}) {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) throw new Error('SUPABASE_URL or SUPABASE_SECRET_KEY is not set');
  const res = await fetch(`${SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/${path}`, {
    ...options,
    headers: { apikey: SUPABASE_SECRET_KEY, 'Content-Type': 'application/json', ...options.headers },
    signal: AbortSignal.timeout(7000),
  });
  // Log only the status and error code: the full message can contain a person's details.
  if (!res.ok) throw new Error(`Supabase answered ${res.status} ${(await res.json().catch(() => ({}))).code || ''}`);
  return res;
}
