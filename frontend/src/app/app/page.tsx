import { readFileSync } from "node:fs";
import path from "node:path";
import { Suspense, type JSX } from "react";
import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { AuthGate } from "@/components/AuthGate";
import { NdaCreator } from "@/components/NdaCreator";
import { parseStandardTerms } from "@/lib/nda";

export const metadata: Metadata = {
  title: "Mutual NDA Creator | Prelegal",
  description: "Create a Mutual Non-Disclosure Agreement and download it as a PDF.",
};

// The Standard Terms come from the shared templates dataset at the repository root.
const { title, clauses } = parseStandardTerms(
  readFileSync(path.join(process.cwd(), "..", "templates", "Mutual-NDA.md"), "utf-8"),
);

export default function AppHome(): JSX.Element {
  return (
    <AuthGate>
      <AppHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-10">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-[#032147]">Mutual NDA Creator</h1>
          <p className="mt-2 text-[#888888]">
            Chat with the assistant about your agreement. It fills in the details, the agreement
            updates as you go, and you can download it as a PDF.
          </p>
        </header>
        <Suspense fallback={<p className="text-[#888888]">Loading the assistant...</p>}>
          <NdaCreator termsTitle={title} clauses={clauses} />
        </Suspense>
      </main>
    </AuthGate>
  );
}
