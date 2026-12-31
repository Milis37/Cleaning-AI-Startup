# Paruošta

Website for landlords and students to register, with a free Supabase database behind it.

| Path | What it is |
|---|---|
| `site/` | The website. `nuomotojams.html` and `studentams.html` hold the two sign-up forms. Netlify publishes only this folder. |
| `netlify/functions/register.mjs` | Checks a registration and saves it |
| `netlify/functions/upkeep.mjs` | Runs every 4 hours: deletes people we are not working with after 12 months |
| `supabase/migrations/` | Creates the `landlords` and `students` tables |

## Set it up once

1. **Database.** Create a free project at supabase.com. Choose an **EU region**, such as Frankfurt, because the privacy notice promises it. Open **SQL Editor**, paste the file from `supabase/migrations/` and press **Run**.
2. **Hosting.** In Netlify, connect the site to this GitHub repository. Dragging a folder into Netlify does not include the functions.
3. **Keys.** In Netlify, add two environment variables, then deploy again:
   - `SUPABASE_URL`: the project URL, like `https://abc.supabase.co`
   - `SUPABASE_SECRET_KEY`: the key that starts with `sb_secret_`, from Supabase **Settings > API Keys**. Never put it in this repository, which is public.
4. **Emails.** In Netlify, turn on form detection under **Forms**, then add an email notification for **any form**. You then get an email for each new registration (form `pranesimas`, without personal details), and the full entry only when the database could not be reached (forms `nuomotojai` and `studentai`).
5. **Check.** Register on the live site, then look in Supabase **Table Editor**.

## Everyday use

Open **Table Editor** in Supabase. Change `status` as you go:

- `waiting`: registered, not contacted yet
- `invited`: you have contacted them
- `active`: you work together. For landlords, this is a client.
- `left`: no longer interested

Anyone not `active` is deleted 12 months after registering. When someone asks to be deleted, delete their row, and their entry in Netlify Forms if there is one. Netlify Forms entries are not deleted automatically.

The free Supabase plan can pause a project after a week with little activity. The upkeep job is there to help prevent that, but it is not a guarantee. Supabase emails the owner before pausing, and **Resume project** brings it back.

## Tests

`npm test` needs Node.js 22 or newer and nothing else.
