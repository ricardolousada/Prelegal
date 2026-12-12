import { readFileSync } from "node:fs";
import path from "node:path";
import { Suspense } from "react";
import { NdaCreator } from "@/components/NdaCreator";
import { parseStandardTerms } from "@/lib/nda";

// The Standard Terms come from the shared templates dataset at the repository root.
const { title, clauses } = parseStandardTerms(
  readFileSync(path.join(process.cwd(), "..", "templates", "Mutual-NDA.md"), "utf-8"),
);

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-[#032147]">Mutual NDA Creator</h1>
        <p className="mt-2 text-[#888888]">
          Fill in the key details. The agreement on the right updates as you type, and you can
          download it as a PDF.
        </p>
      </header>
      <Suspense fallback={<p className="text-[#888888]">Loading the form...</p>}>
        <NdaCreator termsTitle={title} clauses={clauses} />
      </Suspense>
    </main>
  );
}
