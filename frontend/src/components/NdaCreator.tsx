"use client";

import { use, useState, type ReactNode } from "react";
import { browser } from "react-dom";
import { defaultFields, type Clause, type NdaFields, type Party } from "@/lib/nda";
import { inputClass } from "@/lib/styles";
import { NdaPreview } from "./NdaPreview";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-zinc-700">{label}</span>
      {children}
    </label>
  );
}

const YEAR_OPTIONS = Array.from({ length: 10 }, (_, i) => i + 1);

const PARTY_FIELDS: [keyof Party, string, boolean][] = [
  ["name", "Print Name", false],
  ["title", "Title", false],
  ["company", "Company", false],
  ["noticeAddress", "Notice Address (email or postal address)", true],
];

function YearsSelect({ value, disabled, onChange }: {
  value: number;
  disabled: boolean;
  onChange: (years: number) => void;
}) {
  return (
    <select
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
      className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm disabled:opacity-50"
    >
      {YEAR_OPTIONS.map((n) => (
        <option key={n} value={n}>{n}</option>
      ))}
    </select>
  );
}

export function NdaCreator({ termsTitle, clauses }: { termsTitle: string; clauses: Clause[] }) {
  // The default Effective Date is today in the user's timezone, so render only in the browser.
  use(browser("The default Effective Date is the user's local date."));
  const [fields, setFields] = useState<NdaFields>(() => defaultFields(new Date()));
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

  const set = <K extends keyof NdaFields>(key: K, value: NdaFields[K]) =>
    setFields((f) => ({ ...f, [key]: value }));
  const setParty = (party: "party1" | "party2", key: keyof Party, value: string) =>
    setFields((f) => ({ ...f, [party]: { ...f[party], [key]: value } }));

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
      <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-[#032147]">Agreement terms</h2>
          <Field label="Purpose">
            <textarea
              rows={3}
              value={fields.purpose}
              onChange={(e) => set("purpose", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Effective Date">
            <input
              type="date"
              value={fields.effectiveDate}
              onChange={(e) => set("effectiveDate", e.target.value)}
              className={inputClass}
            />
          </Field>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-zinc-700">MNDA Term</legend>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={fields.mndaTermType === "expires"}
                onChange={() => set("mndaTermType", "expires")}
              />
              Expires
              <YearsSelect
                value={fields.mndaTermYears}
                disabled={fields.mndaTermType !== "expires"}
                onChange={(n) => set("mndaTermYears", n)}
              />
              year(s) from Effective Date
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={fields.mndaTermType === "untilTerminated"}
                onChange={() => set("mndaTermType", "untilTerminated")}
              />
              Continues until terminated
            </label>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-zinc-700">Term of Confidentiality</legend>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={fields.confidentialityType === "years"}
                onChange={() => set("confidentialityType", "years")}
              />
              <YearsSelect
                value={fields.confidentialityYears}
                disabled={fields.confidentialityType !== "years"}
                onChange={(n) => set("confidentialityYears", n)}
              />
              year(s) from Effective Date
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={fields.confidentialityType === "perpetual"}
                onChange={() => set("confidentialityType", "perpetual")}
              />
              In perpetuity
            </label>
          </fieldset>

          <Field label="Governing Law (state)">
            <input
              value={fields.governingLaw}
              placeholder="Delaware"
              onChange={(e) => set("governingLaw", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Jurisdiction">
            <input
              value={fields.jurisdiction}
              placeholder="New Castle, DE"
              onChange={(e) => set("jurisdiction", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="MNDA Modifications">
            <textarea
              rows={2}
              value={fields.modifications}
              placeholder="None"
              onChange={(e) => set("modifications", e.target.value)}
              className={inputClass}
            />
          </Field>
        </section>

        {(["party1", "party2"] as const).map((party, i) => (
          <section key={party} className="space-y-4">
            <h2 className="text-lg font-semibold text-[#032147]">Party {i + 1}</h2>
            {PARTY_FIELDS.map(([key, label, multiline]) => (
              <Field key={key} label={label}>
                {multiline ? (
                  <textarea
                    rows={2}
                    value={fields[party][key]}
                    onChange={(e) => setParty(party, key, e.target.value)}
                    className={inputClass}
                  />
                ) : (
                  <input
                    value={fields[party][key]}
                    onChange={(e) => setParty(party, key, e.target.value)}
                    className={inputClass}
                  />
                )}
              </Field>
            ))}
          </section>
        ))}

        {/* Pinned to the bottom of the screen: the form is long enough that the button was
            otherwise far below the fold and easy to miss. */}
        <div className="sticky bottom-0 space-y-2 border-t border-zinc-200 bg-[#f4f4f5] py-4">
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
      </form>

      <div className="lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
        <NdaPreview fields={fields} termsTitle={termsTitle} clauses={clauses} />
      </div>
    </div>
  );
}
