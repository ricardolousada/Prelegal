import type { JSX } from "react";
import { LoginForm } from "@/components/LoginForm";
import { Wordmark } from "@/components/Wordmark";

export default function LoginPage(): JSX.Element {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm rounded-lg border border-zinc-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl">
          <Wordmark />
        </h1>
        <p className="mt-2 mb-6 text-sm text-[#888888]">
          Sign in to draft legal agreements from standard templates.
        </p>
        <LoginForm />
      </div>
    </main>
  );
}
