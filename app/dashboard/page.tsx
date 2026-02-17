import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { DashboardBookmarks } from "@/components/bookmarks/dashboard-bookmarks";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <Link href="/" className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 shrink-0">
            Abstrabit
          </Link>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[180px]" title={user.email ?? undefined}>
            {user.email}
          </span>
          <SignOutButton />
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 py-6">
        <DashboardBookmarks />
      </main>
    </div>
  );
}
