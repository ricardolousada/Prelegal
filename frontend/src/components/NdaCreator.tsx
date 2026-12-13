"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import { defaultFields, type Clause, type NdaFields } from "@/lib/nda";
import { ChatPanel } from "./ChatPanel";
import { NdaPreview } from "./NdaPreview";

export function NdaCreator({ termsTitle, clauses }: { termsTitle: string; clauses: Clause[] }) {
  // The default Effective Date is today in the user's timezone, so render only in the browser.
  use(browser("The default Effective Date is the user's local date."));
  const [fields, setFields] = useState<NdaFields>(() => defaultFields(new Date()));
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

  async function download() {
    setDownloading(true);
    setDownloadError(false);
    try {
      const [{ pdf }, { NdaPdf }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("./NdaPdf"),
      ]);
      const blob = await pdf(<NdaPdf fields={fields} termsTitle={termsTitle} clauses={clauses} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Mutual-NDA.pdf";
      link.click();
      // Revoking immediately can cancel the download in some browsers.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error(error);
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <ChatPanel fields={fields} onFieldsChange={setFields} />

        <div className="space-y-2 border-t border-zinc-200 pt-4">
          <button
            type="button"
            onClick={download}
            disabled={downloading}
            className="w-full rounded-md bg-[#753991] px-4 py-3 font-semibold text-white hover:bg-[#5f2e76] disabled:opacity-60"
          >
            {downloading ? "Preparing PDF..." : "Download PDF"}
          </button>
          {downloadError && (
            <p role="alert" className="text-sm text-red-700">
              The PDF could not be created. Please try again.
            </p>
          )}
        </div>
      </div>

      <div className="lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
        <NdaPreview fields={fields} termsTitle={termsTitle} clauses={clauses} />
      </div>
    </div>
  );
}
