import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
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

const styles = StyleSheet.create({
  page: { padding: 48, fontFamily: "Helvetica", fontSize: 10, lineHeight: 1.45, color: "#111" },
  title: { fontFamily: "Helvetica-Bold", fontSize: 18, textAlign: "center", marginBottom: 14 },
  heading: { fontFamily: "Helvetica-Bold", fontSize: 11, marginTop: 8, marginBottom: 2 },
  label: { fontSize: 8, color: "#666", marginBottom: 2 },
  paragraph: { marginBottom: 4 },
  table: { marginTop: 8, borderTop: "1 solid #999", borderLeft: "1 solid #999" },
  row: { flexDirection: "row" },
  cell: { flex: 1, padding: 5, minHeight: 22, borderRight: "1 solid #999", borderBottom: "1 solid #999" },
  bold: { fontFamily: "Helvetica-Bold" },
  footer: { marginTop: 16, fontSize: 8, color: "#666" },
});

export function NdaPdf({ fields, termsTitle, clauses }: {
  fields: NdaFields;
  termsTitle: string;
  clauses: Clause[];
}) {
  return (
    <Document title={NDA_TITLE} author="Prelegal">
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.title}>{NDA_TITLE}</Text>
        <Text style={styles.paragraph}>{COVER_INTRO}</Text>
        {coverSections(fields).map((section) => (
          <View key={section.heading} wrap={false}>
            <Text style={styles.heading}>{section.heading}</Text>
            {section.label && <Text style={styles.label}>{section.label}</Text>}
            {section.lines.map((line) => (
              <Text key={line} style={styles.paragraph}>{line}</Text>
            ))}
          </View>
        ))}
        {/* Keep the signing statement and the signature table on the same page. */}
        <View wrap={false} style={{ marginTop: 10 }}>
          <Text style={styles.paragraph}>{SIGNING_STATEMENT}</Text>
          <View style={styles.table}>
            {[["", "PARTY 1", "PARTY 2"], ...partyRows(fields)].map(([label, p1, p2]) => (
              <View key={label} style={styles.row}>
                <Text style={[styles.cell, styles.bold]}>{label}</Text>
                <Text style={[styles.cell, label ? {} : styles.bold]}>{p1}</Text>
                <Text style={[styles.cell, label ? {} : styles.bold]}>{p2}</Text>
              </View>
            ))}
          </View>
        </View>
      </Page>
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.title}>{termsTitle}</Text>
        {clauses.map((clause) => (
          <Text key={clause.number} style={styles.paragraph}>
            {`${clause.number}. `}
            {clause.segments.map((s, i) => (
              <Text key={i} style={s.bold ? styles.bold : undefined}>{s.text}</Text>
            ))}
          </Text>
        ))}
        <Text style={styles.footer}>
          {ATTRIBUTION} <Link src={CC_BY_URL}>creativecommons.org/licenses/by/4.0</Link>
        </Text>
      </Page>
    </Document>
  );
}
