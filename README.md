# Abstrabit: Micro-Challenge

A minimal bookmark manager: sign in with Google, add bookmarks (URL + title), and see them update in real time across tabs. Built with Next.js (App Router), Supabase (Auth, Database, Realtime), and Tailwind CSS.

## Features

- **Google OAuth only** — no email/password
- **Add / list / delete** bookmarks (private per user via RLS)
- **Realtime** — list updates in other open tabs without refresh
- **Protected dashboard** — redirect to home if not logged in

## Getting started

1. See **[SETUP.md](./SETUP.md)** for Supabase project, table, Google OAuth, and env vars.
2. Copy `.env.example` to `.env.local` and set your Supabase URL and key.
3. Run:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy on Vercel

- Push the repo to GitHub and import the project in Vercel.
- Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel → Settings → Environment Variables.
- In Supabase → Authentication → URL Configuration, set **Site URL** and **Redirect URLs** to your Vercel URL (e.g. `https://your-app.vercel.app` and `https://your-app.vercel.app/auth/callback`).

---

## Problems I ran into and how I solved them

### 1. Sign-in redirected back to the app but stayed on the landing page

**What happened:** After choosing my Google account, I was sent back to the app but still saw the sign-in page instead of the dashboard.

**Cause:** Supabase was redirecting to the **Site URL** (`/`) instead of the **callback URL** (`/auth/callback`), so the auth code (or tokens) never reached the callback and the session wasn’t created.

**Fix:** In Supabase → **Authentication → URL Configuration**, I added **`http://localhost:3000/auth/callback`** (and later the production callback URL) under **Redirect URLs**. That allowed Supabase to redirect to the callback route so the app could complete the sign-in flow.

### 2. Session in the URL hash instead of a `?code=`

**What happened:** The callback URL looked like `.../auth/callback#access_token=...&refresh_token=...` (tokens in the **hash**). The app only handled the **code** flow (`?code=...`), so it showed “No code in URL”.

**Fix:** I handled **both** flows in the callback: if there’s a `code` query param, use `exchangeCodeForSession(code)`; if there’s `access_token` and `refresh_token` in the hash, parse the hash and call `setSession({ access_token, refresh_token })`. Later I switched to **PKCE** (see below) so the server always gets a `?code=`, which is cleaner.

### 3. “Invalid API key” when setting the session

**What happened:** Using the **Publishable key** (`sb_publishable_...`) from the new Supabase API Keys page, the app showed “Invalid API key” when exchanging the code or setting the session.

**Cause:** For the **token exchange** (and some Auth APIs), Supabase still expected the legacy **anon** key in some flows. With the new dashboard, only Publishable and Secret keys were visible.

**Fix:** I switched the app to the **PKCE** flow (`flowType: 'pkce'` and then `@supabase/ssr`’s `createBrowserClient`), which works with the **Publishable** key. So I didn’t need to find an anon key; I kept using the Publishable key and fixed the flow instead.

### 4. “PKCE code verifier not found in storage”

**What happened:** After moving to PKCE, the callback failed with “PKCE code verifier not found in storage”.

**Cause:** The **code verifier** is stored when you start sign-in (e.g. in a cookie). The callback was running in a **client** page; in that context the verifier wasn’t available or wasn’t read correctly, so the exchange failed.

**Fix:** I handled the callback **on the server** with a **Route Handler** (`app/auth/callback/route.ts`) using `createServerClient` from `@supabase/ssr`. The server reads the verifier from the **request cookies**, calls `exchangeCodeForSession(code)`, and redirects to the dashboard. That way the same cookies set at the start of the flow are used on the redirect.

### 5. “Conflicting route and page at /auth/callback”

**What happened:** Next.js showed a conflict error and returned 500s for `/auth/callback`.

**Cause:** I had both **`app/auth/callback/route.ts`** (GET handler) and **`app/auth/callback/page.tsx`** for the same path. Next.js doesn’t allow both.

**Fix:** I removed **`page.tsx`** and kept only **`route.ts`** for the callback. The callback is now handled entirely by the server route.

### 6. Realtime: second tab didn’t update when adding a bookmark in the first

**What happened:** With two dashboard tabs open, adding a bookmark in one tab didn’t update the list in the other tab.

**Cause:** (1) The **bookmarks** table wasn’t in the **supabase_realtime** publication, so no events were broadcast. (2) The Realtime subscription callback was using a **stale** `fetchBookmarks` reference, so when an event fired, it sometimes didn’t update state correctly.

**Fix:** (1) In Supabase → **Database → Publications**, I added the **bookmarks** table to the **supabase_realtime** publication. (2) In the client, I used a **ref** (`fetchBookmarksRef.current`) for the callback so the Realtime handler always calls the latest `fetchBookmarks` and the list refreshes properly in every tab.
