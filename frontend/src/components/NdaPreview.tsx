import {
  ATTRIBUTION,
  CC_BY_URL,
  COVER_INTRO,
  NDA_TITLE,
  SIGNING_STATEMENT,
  coverSections,
  partyRows,
  type Clause,
  type NdaFields,
} from "@/lib/nda";

export function NdaPreview({ fields, termsTitle, clauses }: {
  fields: NdaFields;
  termsTitle: string;
  clauses: Clause[];
}) {
  return (
    <article className="space-y-3 bg-white p-10 font-serif text-[15px] leading-relaxed text-zinc-900 shadow-sm ring-1 ring-zinc-200">
      <h2 className="text-center text-2xl font-bold">{NDA_TITLE}</h2>
      <p>{COVER_INTRO}</p>

      {coverSections(fields).map((section) => (
        <section key={section.heading}>
          <h3 className="mt-4 font-bold">{section.heading}</h3>
          {section.label && <p className="text-xs text-zinc-500">{section.label}</p>}
          {section.lines.map((line) => (
            <p key={line} className="whitespace-pre-wrap">{line}</p>
          ))}
        </section>
      ))}

      <p className="pt-2">{SIGNING_STATEMENT}</p>
      <table className="w-full table-fixed border-collapse text-sm">
        <thead>
          <tr>
            <th className="border border-zinc-400 p-2" />
            <th className="border border-zinc-400 p-2">PARTY 1</th>
            <th className="border border-zinc-400 p-2">PARTY 2</th>
          </tr>
        </thead>
        <tbody>
          {partyRows(fields).map(([label, p1, p2]) => (
            <tr key={label}>
              <th className="border border-zinc-400 p-2 text-left">{label}</th>
              <td className="h-10 border border-zinc-400 p-2 whitespace-pre-wrap">{p1}</td>
              <td className="h-10 border border-zinc-400 p-2 whitespace-pre-wrap">{p2}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="pt-8 text-center text-2xl font-bold">{termsTitle}</h2>
      <ol className="space-y-3">
        {clauses.map((clause) => (
          <li key={clause.number}>
            {clause.number}.{" "}
            {clause.segments.map((s, i) =>
              s.bold ? <strong key={i}>{s.text}</strong>
                : s.ref ? <span key={i} className="underline decoration-dotted underline-offset-2">{s.text}</span>
                : s.text,
            )}
          </li>
        ))}
      </ol>
      <p className="pt-4 text-xs text-zinc-500">
        {ATTRIBUTION}{" "}
        <a className="underline" href={CC_BY_URL}>
          creativecommons.org/licenses/by/4.0
        </a>
      </p>
    </article>
  );
}
