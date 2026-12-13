"use client";

import { useEffect, useState, type FormEvent, type JSX } from "react";
import { useRouter } from "next/navigation";
import { hasErrors, isStorageBlockedError, validateLogin, type LoginErrors } from "@/lib/session";
import { inputClass } from "@/lib/styles";
import { useSession } from "@/lib/useSession";

const STORAGE_BLOCKED_MESSAGE =
  "Your browser is blocking site storage, which Prelegal needs to keep you signed in. Please allow it and try again.";

export function LoginForm(): JSX.Element | null {
  const router = useRouter();
  const { user, isReady, signIn } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<LoginErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  // A returning user skips the login screen.
  useEffect(() => {
    if (user) router.replace("/app/");
  }, [user, router]);

  // Hidden until the session is known, so a signed-in user is not shown the form while redirecting.
  if (!isReady || user) return null;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const validationErrors = validateLogin(name, email);
    setErrors(validationErrors);
    setFormError(null);
    if (hasErrors(validationErrors)) return;
    try {
      signIn({ name, email });
    } catch (error) {
      if (!isStorageBlockedError(error)) throw error;
      console.error(error);
      setFormError(STORAGE_BLOCKED_MESSAGE);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <label className="block space-y-1">
        <span className="text-sm font-medium text-zinc-700">Name</span>
        <input
          value={name}
          autoComplete="name"
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(errors.name)}
          className={inputClass}
        />
        {errors.name && <span className="text-sm text-red-700">{errors.name}</span>}
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium text-zinc-700">Email</span>
        <input
          type="email"
          value={email}
          autoComplete="email"
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(errors.email)}
          className={inputClass}
        />
        {errors.email && <span className="text-sm text-red-700">{errors.email}</span>}
      </label>
      <button
        type="submit"
        className="w-full rounded-md bg-[#753991] px-4 py-3 font-semibold text-white hover:bg-[#5f2e76]"
      >
        Sign in
      </button>
      {formError && (
        <p role="alert" className="text-sm text-red-700">
          {formError}
        </p>
      )}
    </form>
  );
}
