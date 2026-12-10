# Morning Dose Web App

Morning Dose is a React and TypeScript app built with Vite. It presents daily
topics as cards that can be swiped away, revisited from the topic tabs, and
configured from Preferences. The app includes news, weather, sports, stocks,
calendar, notes and reminders, Word of the Day, Movie Trivia, and Daily
Fortune.

## Requirements

- Node.js and npm
- Python and Pipenv for the Flask backend
- A Supabase project for sign-in and saved preferences

## Configure Supabase

1. Create a Supabase project and enable email/password sign-in.
2. In the Supabase SQL Editor, run
   [`../supabase/migrations/20261118150000_create_user_preferences.sql`](../supabase/migrations/20261118150000_create_user_preferences.sql).
   It creates the per-user preferences table and row-level security policies.
3. Copy `.env.example` to `.env.local` in this directory and set
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the Supabase
   project settings.
4. Set the Supabase Site URL and allowed redirect URL to
   `http://localhost:5173`.

Do not put a Supabase service-role key in the frontend or commit `.env.local`.
The app requires Supabase configuration for authentication, including when
using mock topic data. Notes and reminders remain in browser storage;
preferences are saved to Supabase for the signed-in user.

This is already done for this instance of the project. If wanting your own local instance and own database, do the above.

## Run locally

Start the backend in one terminal from the repository root:

```powershell
cd .\backend
python -m pipenv sync
python -m pipenv run python .\backend.py
```

In another terminal, start the frontend:

```powershell
cd .\morning_dose
npm install
npm run dev
```

Open the URL Vite prints, usually `http://localhost:5173`. Vite proxies
frontend `/api` requests to Flask at `http://127.0.0.1:5000`.

Backend provider keys belong in the environment where Flask is started:
`NEWS_API_KEY`, `WEATHER_API_KEY`, and `STOCK_API_KEY`. The sports poller uses
ESPN's public scoreboard endpoint and does not require a key. Word of the Day
and Daily Fortune do not require provider keys.

To use mock topic data, set `VITE_USE_MOCKS=true` in `.env.local` and restart
Vite. Authentication still requires the Supabase settings above. If Flask is
running at a different address, set `VITE_API_BASE` in `.env.local`.

## Project layout

- `src/api/` - topic data adapters, API settings, and the backend client
- `src/auth/` - Supabase authentication
- `src/components/` - shared cards, story deck, and navigation
- `src/hooks/usePreferences.ts` - load and save the signed-in user's preferences
- `src/pages/` - topic cards, sign-in, and Preferences screens
- `src/topics/registry.ts` - connects topic IDs to data loaders and pages
- `src/modules.ts` - topic names, descriptions, and icons
- `src/types.ts` - shared frontend data and preference types

The frontend calls Flask for backend-powered topics. Flask runs the matching
poller, which fetches provider data and returns JSON for the topic adapter.
Some topics, including Daily Fortune, use local data instead.

## Checks

```powershell
npm run build
npm run lint
```
