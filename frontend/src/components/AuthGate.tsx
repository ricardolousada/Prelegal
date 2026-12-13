"use client";

import { useEffect, type JSX, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/useSession";

// Client-side only: the static export has no server to check a session against.
export function AuthGate({ children }: { children: ReactNode }): JSX.Element | null {
  const router = useRouter();
  const { user, isReady } = useSession();
  const isSignedOut = isReady && !user;

  useEffect(() => {
    if (isSignedOut) router.replace("/");
  }, [isSignedOut, router]);

  if (!user) return null;
  return <>{children}</>;
}
