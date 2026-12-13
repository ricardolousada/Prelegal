"use client";

import type { JSX } from "react";
import { useSession } from "@/lib/useSession";
import { Wordmark } from "./Wordmark";

/** Header for signed-in pages; render it inside AuthGate. */
export function AppHeader(): JSX.Element {
  const { user, signOut } = useSession();

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-3">
        <span className="text-xl">
          <Wordmark />
        </span>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-[#888888]">{user?.name}</span>
          {/* AuthGate sends the user back to the login screen once the session is cleared. */}
          <button type="button" onClick={signOut} className="font-medium text-[#209dd7] hover:underline">
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
