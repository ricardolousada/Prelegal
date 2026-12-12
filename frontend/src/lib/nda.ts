export type Party = {
  name: string;
  title: string;
  company: string;
  noticeAddress: string;
};

export type NdaFields = {
  purpose: string;
  effectiveDate: string; // yyyy-mm-dd
  mndaTermType: "expires" | "untilTerminated";
  mndaTermYears: number;
  confidentialityType: "years" | "perpetual";
  confidentialityYears: number;
  governingLaw: string;
  jurisdiction: string;
  modifications: string;
  party1: Party;
  party2: Party;
};

/** A run of text in a clause. `bold` marks a defined term, `ref` a cover page field. */
export type Segment = { text: string; bold?: boolean; ref?: boolean };

export type Clause = { number: number; segments: Segment[] };

export type CoverSection = { heading: string; label?: string; lines: string[] };

export const NDA_TITLE = "Mutual Non-Disclosure Agreement";

export const CC_BY_URL = "https://creativecommons.org/licenses/by/4.0/";

export const COVER_INTRO =
  "This Mutual Non-Disclosure Agreement (the “MNDA”) consists of: (1) this Cover Page (“Cover Page”) and (2) the Common Paper Mutual NDA Standard Terms Version 1.0 (“Standard Terms”) identical to those posted at commonpaper.com/standards/mutual-nda/1.0. Any modifications of the Standard Terms should be made on the Cover Page, which will control over conflicts with the Standard Terms.";

export const SIGNING_STATEMENT =
  "By signing this Cover Page, each party agrees to enter into this MNDA as of the Effective Date.";

export const ATTRIBUTION =
  "Common Paper Mutual Non-Disclosure Agreement (Version 1.0) free to use under CC BY 4.0.";

const emptyParty: Party = { name: "", title: "", company: "", noticeAddress: "" };

export function defaultFields(today: Date): NdaFields {
  return {
    purpose: "Evaluating whether to enter into a business relationship with the other party.",
    effectiveDate: toIsoDate(today),
    mndaTermType: "expires",
    mndaTermYears: 1,
    confidentialityType: "years",
    confidentialityYears: 1,
    governingLaw: "",
    jurisdiction: "",
    modifications: "",
    party1: { ...emptyParty },
    party2: { ...emptyParty },
  };
}

function toIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return "[Effective Date]";
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function years(n: number): string {
  return n === 1 ? "1 year" : `${n} years`;
}

function orPlaceholder(value: string, placeholder: string): string {
  return value.trim() || placeholder;
}

export function coverSections(f: NdaFields): CoverSection[] {
  return [
    {
      heading: "Purpose",
      label: "How Confidential Information may be used",
      lines: [orPlaceholder(f.purpose, "[Purpose]")],
    },
    { heading: "Effective Date", lines: [formatDate(f.effectiveDate)] },
    {
      heading: "MNDA Term",
      label: "The length of this MNDA",
      lines: [
        f.mndaTermType === "expires"
          ? `Expires ${years(f.mndaTermYears)} from Effective Date.`
          : "Continues until terminated in accordance with the terms of the MNDA.",
      ],
    },
    {
      heading: "Term of Confidentiality",
      label: "How long Confidential Information is protected",
      lines: [
        f.confidentialityType === "years"
          ? `${years(f.confidentialityYears)} from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.`
          : "In perpetuity.",
      ],
    },
    {
      heading: "Governing Law & Jurisdiction",
      lines: [
        `Governing Law: ${orPlaceholder(f.governingLaw, "[Fill in state]")}`,
        `Jurisdiction: ${orPlaceholder(f.jurisdiction, "[Fill in city or county and state]")}`,
      ],
    },
    { heading: "MNDA Modifications", lines: [orPlaceholder(f.modifications, "None.")] },
  ];
}

/** Rows of the signature table: [label, party 1 value, party 2 value]. Signature and Date are left blank for signing. */
export function partyRows(f: NdaFields): [string, string, string][] {
  const row = (label: string, key: keyof Party): [string, string, string] => [
    label,
    f.party1[key],
    f.party2[key],
  ];
  return [
    ["Signature", "", ""],
    row("Print Name", "name"),
    row("Title", "title"),
    row("Company", "company"),
    row("Notice Address", "noticeAddress"),
    ["Date", "", ""],
  ];
}

const TOKEN = /(\*\*[^*]+\*\*|<span class="coverpage_link">[^<]+<\/span>)/;

function parseSegments(text: string): Segment[] {
  return text
    .split(TOKEN)
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith("**")) return { text: part.slice(2, -2), bold: true };
      const ref = part.match(/^<span class="coverpage_link">([^<]+)<\/span>$/);
      return ref ? { text: ref[1], ref: true } : { text: part };
    });
}

/** Parses the Common Paper Mutual NDA Standard Terms markdown into numbered clauses. */
export function parseStandardTerms(markdown: string): { title: string; clauses: Clause[] } {
  const lines = markdown.split(/\r?\n/);
  const title = lines.find((l) => l.startsWith("# "))?.slice(2).trim() ?? "Standard Terms";
  const clauses = lines.flatMap((line) => {
    const match = line.match(/^(\d+)\.\s+(.*)$/);
    return match ? [{ number: Number(match[1]), segments: parseSegments(match[2]) }] : [];
  });
  return { title, clauses };
}
