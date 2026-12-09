# Zwyp admin

Read-only dashboard for the Zwyp team: every user, listing, deal, chat, rating and report in the live Firebase project, with counts and trends.

It reads data on the server with the Firebase Admin SDK, so the database rules used by the website and app stay unchanged and nothing sensitive reaches the browser. Every page sits behind a sign-in checked against environment variables.

## Pages

- **Overview**: totals, sign-ups and new listings over 30 days, listings and deals by status, top categories, members by city, newest activity.
- **Users**: everyone who has an account, including people who signed in but never got a profile. Search, setup filter, listing and deal counts, last active. Each user has a page with their account details, listings, deals, ratings and report counts.
- **Listings**: all listings in every state, filter by status or owner, search. Each has a page with photos, details and the deals for it.
- **Deals**: all swap offers and buy requests, with each deal's chat.
- **Ratings** and **Reports**.

## Environment

Copy `.env.example` to `.env.local` and fill it in:

| Variable | What it is |
| --- | --- |
| `ADMIN_EMAIL` | Email used to sign in to this dashboard. |
| `ADMIN_PASSWORD` | Its password. Long and random. |
| `ADMIN_SESSION_SECRET` | 32+ random characters; signs the 12-hour session cookie. Changing it signs everyone out. |
| `FIREBASE_SERVICE_ACCOUNT` | The service account key JSON from Firebase console > Project settings > Service accounts > Generate new private key. Paste the file's contents (one line) or its base64. |

Never commit the key file or `.env.local`; both are git-ignored.

## Run

```
pnpm install
pnpm dev        # http://localhost:3300
```

To try it against the local Firebase emulators instead of live data, set `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080` and `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`; no key is needed then.

## Deploy (Vercel)

Import this repository as a new Vercel project (framework: Next.js), add the four variables above under Settings > Environment Variables for Production, and deploy. The site sends `noindex` headers and every route requires sign-in.
