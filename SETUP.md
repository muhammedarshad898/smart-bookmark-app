# Setup (Supabase + Google OAuth)

## 1. Environment

Copy `.env.example` to `.env.local` and set:

- `NEXT_PUBLIC_SUPABASE_URL` — from [Supabase](https://supabase.com) → your project → Settings → API
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — use the **Publishable key** from Settings → API Keys

## 2. Database

In Supabase → **SQL Editor**, run:

```sql
create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null,
  title text not null,
  created_at timestamptz default now()
);
create index bookmarks_user_id_idx on public.bookmarks (user_id);
alter table public.bookmarks enable row level security;
create policy "Users can read own bookmarks" on public.bookmarks for select using (auth.uid() = user_id);
create policy "Users can insert own bookmarks" on public.bookmarks for insert with check (auth.uid() = user_id);
create policy "Users can delete own bookmarks" on public.bookmarks for delete using (auth.uid() = user_id);
```

## 3. Realtime (optional)

In Supabase → **Database** → **Publications** → `supabase_realtime`, add the `bookmarks` table.  
Or in SQL Editor: `alter publication supabase_realtime add table public.bookmarks;`

## 4. Google OAuth

1. **Supabase:** Authentication → Providers → enable **Google** (you’ll add Client ID/Secret next).
2. **Google Cloud Console:** Create an OAuth 2.0 Client ID (Web application). Add authorized origin `http://localhost:3000` and, under **Authorized redirect URIs**, add the Supabase callback URL from Supabase → Authentication → URL Configuration. Copy Client ID and Client Secret.
3. **Supabase:** Paste Client ID and Client Secret into the Google provider; save.
4. **Supabase → URL Configuration:** Set **Site URL** to `http://localhost:3000` and add **Redirect URL** `http://localhost:3000/auth/callback`. For production, add your Vercel URL and `https://your-app.vercel.app/auth/callback`.

## 5. Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
