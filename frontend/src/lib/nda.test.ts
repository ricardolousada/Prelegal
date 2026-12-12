import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { coverSections, defaultFields, formatDate, parseStandardTerms, partyRows } from "./nda";

const fields = () => defaultFields(new Date(2026, 11, 12));

describe("parseStandardTerms", () => {
  it("splits bold terms and cover page references into segments", () => {
    const { title, clauses } = parseStandardTerms(
      '# Standard Terms\n\n1. **Intro**. Use for the <span class="coverpage_link">Purpose</span> only.\n',
    );
    expect(title).toBe("Standard Terms");
    expect(clauses).toEqual([
      {
        number: 1,
        segments: [
          { text: "Intro", bold: true },
          { text: ". Use for the " },
          { text: "Purpose", ref: true },
          { text: " only." },
        ],
      },
    ]);
  });

  it("parses all 11 clauses of the Mutual NDA template without leftover markup", () => {
    const markdown = readFileSync(
      path.join(__dirname, "../../../templates/Mutual-NDA.md"),
      "utf-8",
    );
    const { clauses } = parseStandardTerms(markdown);
    expect(clauses.map((c) => c.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    const text = clauses.flatMap((c) => c.segments.map((s) => s.text)).join("");
    expect(text).not.toMatch(/\*\*|<span|<\/span>/);
  });
});

describe("coverSections", () => {
  it("fills in the entered values", () => {
    const sections = coverSections({
      ...fields(),
      purpose: "Exploring a partnership.",
      mndaTermYears: 2,
      governingLaw: "Delaware",
      jurisdiction: "New Castle, DE",
    });
    const text = (heading: string) => sections.find((s) => s.heading === heading)?.lines;
    expect(text("Purpose")).toEqual(["Exploring a partnership."]);
    expect(text("Effective Date")).toEqual(["December 12, 2026"]);
    expect(text("MNDA Term")).toEqual(["Expires 2 years from Effective Date."]);
    expect(text("Term of Confidentiality")?.[0]).toMatch(/^1 year from Effective Date, but/);
    expect(text("Governing Law & Jurisdiction")).toEqual([
      "Governing Law: Delaware",
      "Jurisdiction: New Castle, DE",
    ]);
    expect(text("MNDA Modifications")).toEqual(["None."]);
  });

  it("uses the alternative terms and placeholders for empty fields", () => {
    const sections = coverSections({
      ...fields(),
      purpose: " ",
      mndaTermType: "untilTerminated",
      confidentialityType: "perpetual",
    });
    expect(sections.map((s) => s.lines[0])).toEqual([
      "[Purpose]",
      "December 12, 2026",
      "Continues until terminated in accordance with the terms of the MNDA.",
      "In perpetuity.",
      "Governing Law: [Fill in state]",
      "None.",
    ]);
  });
});

describe("formatDate", () => {
  it("shows a placeholder when the date is empty", () => {
    expect(formatDate("")).toBe("[Effective Date]");
  });
});

describe("partyRows", () => {
  it("lists both parties and leaves signature and date blank", () => {
    const f = fields();
    f.party1.name = "Ada Lovelace";
    f.party2.company = "Acme Inc.";
    expect(partyRows(f)).toEqual([
      ["Signature", "", ""],
      ["Print Name", "Ada Lovelace", ""],
      ["Title", "", ""],
      ["Company", "", "Acme Inc."],
      ["Notice Address", "", ""],
      ["Date", "", ""],
    ]);
  });
});
