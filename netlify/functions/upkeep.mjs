import { supabase } from '../lib.mjs';

// Keeps the promise in the privacy notice: people we are not working with are deleted 12 months after registering.
// Running often also helps keep the free Supabase project from being paused for low activity.
export default async () => {
  const limit = new Date();
  limit.setUTCFullYear(limit.getUTCFullYear() - 1);
  for (const table of ['landlords', 'students']) {
    await supabase(`${table}?status=neq.active&created_at=lt.${limit.toISOString()}`, { method: 'DELETE' });
  }
};

export const config = { schedule: '0 */4 * * *' };
