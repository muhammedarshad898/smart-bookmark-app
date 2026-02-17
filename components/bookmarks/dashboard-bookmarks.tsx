"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Bookmark } from "@/types";

export function DashboardBookmarks() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const supabase = createClient();
  const fetchBookmarksRef = useRef<() => Promise<void>>(() => Promise.resolve());

  async function fetchBookmarks() {
    const { data, error } = await supabase
      .from("bookmarks")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error) setBookmarks(data ?? []);
    setLoading(false);
  }

  fetchBookmarksRef.current = fetchBookmarks;

  useEffect(() => {
    fetchBookmarks();
  }, []);

  // Realtime: when bookmarks change (this tab or another), refresh the list
  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const setupRealtime = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      channel = supabase
        .channel(`bookmarks-${user.id}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "bookmarks" },
          () => {
            fetchBookmarksRef.current();
          }
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            // Realtime connected; other tabs will get events too
          }
        });
    };

    setupRealtime();

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedUrl = url.trim();
    const trimmedTitle = title.trim();
    if (!trimmedUrl || !trimmedTitle) return;

    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSubmitting(false);
      return;
    }

    const { error } = await supabase.from("bookmarks").insert({
      user_id: user.id,
      url: trimmedUrl,
      title: trimmedTitle,
    });

    if (!error) {
      setUrl("");
      setTitle("");
      await fetchBookmarks();
    }
    setSubmitting(false);
  }

  async function handleDelete(id: string) {
    await supabase.from("bookmarks").delete().eq("id", id);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }

  return (
    <>
      {/* Add bookmark form */}
      <section className="mb-8">
        <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-3">
          Add bookmark
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="url"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 text-sm px-3 py-2 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500"
            aria-label="URL"
            required
          />
          <input
            type="text"
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 text-sm px-3 py-2 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500"
            aria-label="Title"
            required
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium py-2.5 hover:opacity-90 transition-opacity disabled:opacity-70"
          >
            {submitting ? "Adding…" : "Add"}
          </button>
        </form>
      </section>

      {/* Bookmark list */}
      <section>
        <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-3">
          Your bookmarks
        </h2>
        {loading ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Loading…</p>
        ) : bookmarks.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">No bookmarks yet. Add one above.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {bookmarks.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-2.5 bg-zinc-50 dark:bg-zinc-900/50"
              >
                <div className="min-w-0 flex-1">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate block hover:underline"
                  >
                    {item.title}
                  </a>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {item.url}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="shrink-0 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 text-sm p-1 rounded focus:outline-none focus:ring-2 focus:ring-zinc-400"
                  aria-label={`Delete ${item.title}`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
