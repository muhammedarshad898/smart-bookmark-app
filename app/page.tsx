import { SignInButton } from "@/components/auth/sign-in-button";

export default function Home() {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 flex flex-col items-center justify-center px-4">
      <main className="max-w-sm w-full text-center">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
          Abstrabit
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
          Bookmark manager. Sign in to start.
        </p>
        <SignInButton />
      </main>
    </div>
  );
}
