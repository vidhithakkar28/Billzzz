import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import { stateNameFromCode } from "@/lib/gst/states";
import { amountToWordsINR } from "@/lib/numberToWords";
import type { InvoiceDocumentData } from "@/lib/invoice-data";

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 9, fontFamily: "Helvetica", color: "#1e293b" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 16 },
  title: { fontSize: 18, fontWeight: 700, marginBottom: 2 },
  small: { fontSize: 8, color: "#64748b" },
  section: { marginBottom: 12 },
  sectionTitle: { fontSize: 8, color: "#64748b", marginBottom: 3, textTransform: "uppercase" },
  bold: { fontWeight: 700 },
  partiesRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 16, gap: 16 },
  partyBox: { flex: 1 },
  table: { borderTopWidth: 1, borderTopColor: "#cbd5e1", borderTopStyle: "solid" },
  tableRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e2e8f0", borderBottomStyle: "solid", paddingVertical: 5 },
  tableHeaderRow: { flexDirection: "row", backgroundColor: "#f1f5f9", paddingVertical: 5 },
  colDesc: { flex: 3 },
  colHsn: { flex: 1.2 },
  colQty: { flex: 0.8, textAlign: "right" },
  colRate: { flex: 1, textAlign: "right" },
  colTax: { flex: 1.3, textAlign: "right" },
  colTotal: { flex: 1.2, textAlign: "right" },
  totalsBox: { marginTop: 12, alignSelf: "flex-end", width: 220 },
  totalsRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  totalsFinalRow: { flexDirection: "row", justifyContent: "space-between", paddingTop: 4, marginTop: 4, borderTopWidth: 1, borderTopColor: "#1e293b", borderTopStyle: "solid" },
  footer: { marginTop: 24, paddingTop: 12, borderTopWidth: 1, borderTopColor: "#e2e8f0", borderTopStyle: "solid" },
  footerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  qrBox: { alignItems: "center", gap: 3 },
  qrImage: { width: 70, height: 70 },
});

function formatMoney(n: number): string {
  return new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

export function InvoiceDocument({
  invoice,
  business,
  customer,
  lines,
  upiQrDataUrl,
}: InvoiceDocumentData & { upiQrDataUrl?: string | null }) {
  const isInterstate = invoice.is_interstate;

  return (
    <Document title={invoice.invoice_number ?? "Invoice"}>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>{business.name}</Text>
            {business.gstin && <Text style={styles.small}>GSTIN: {business.gstin}</Text>}
            {business.address && <Text style={styles.small}>{business.address}</Text>}
            <Text style={styles.small}>{stateNameFromCode(business.state_code)}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={[styles.title, { fontSize: 14 }]}>TAX INVOICE</Text>
            <Text style={styles.small}>Invoice #: {invoice.invoice_number ?? "DRAFT"}</Text>
            <Text style={styles.small}>Date: {invoice.issue_date}</Text>
            {invoice.due_date && <Text style={styles.small}>Due: {invoice.due_date}</Text>}
            <Text style={styles.small}>Place of supply: {stateNameFromCode(invoice.place_of_supply ?? "") ?? invoice.place_of_supply}</Text>
          </View>
        </View>

        <View style={styles.partiesRow}>
          <View style={styles.partyBox}>
            <Text style={styles.sectionTitle}>Bill to</Text>
            <Text style={styles.bold}>{customer.name}</Text>
            {customer.gstin && <Text style={styles.small}>GSTIN: {customer.gstin}</Text>}
            {customer.address && <Text style={styles.small}>{customer.address}</Text>}
            <Text style={styles.small}>{stateNameFromCode(customer.state_code)}</Text>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.colDesc, styles.bold]}>Description</Text>
            <Text style={[styles.colHsn, styles.bold]}>HSN/SAC</Text>
            <Text style={[styles.colQty, styles.bold]}>Qty</Text>
            <Text style={[styles.colRate, styles.bold]}>Rate</Text>
            <Text style={[styles.colTax, styles.bold]}>{isInterstate ? "IGST" : "CGST+SGST"}</Text>
            <Text style={[styles.colTotal, styles.bold]}>Amount</Text>
          </View>
          {lines.map((line) => (
            <View style={styles.tableRow} key={line.id}>
              <Text style={styles.colDesc}>{line.description}</Text>
              <Text style={styles.colHsn}>{line.hsn_sac_code}</Text>
              <Text style={styles.colQty}>{line.quantity}</Text>
              <Text style={styles.colRate}>{formatMoney(line.rate)}</Text>
              <Text style={styles.colTax}>
                {isInterstate
                  ? `${formatMoney(line.igst)} (${line.gst_rate}%)`
                  : `${formatMoney(Number(line.cgst) + Number(line.sgst))} (${line.gst_rate}%)`}
              </Text>
              <Text style={styles.colTotal}>{formatMoney(line.line_total)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totalsBox}>
          <View style={styles.totalsRow}>
            <Text>Taxable value</Text>
            <Text>{formatMoney(invoice.subtotal)}</Text>
          </View>
          {isInterstate ? (
            <View style={styles.totalsRow}>
              <Text>IGST</Text>
              <Text>{formatMoney(invoice.igst_total)}</Text>
            </View>
          ) : (
            <>
              <View style={styles.totalsRow}>
                <Text>CGST</Text>
                <Text>{formatMoney(invoice.cgst_total)}</Text>
              </View>
              <View style={styles.totalsRow}>
                <Text>SGST</Text>
                <Text>{formatMoney(invoice.sgst_total)}</Text>
              </View>
            </>
          )}
          <View style={styles.totalsFinalRow}>
            <Text style={styles.bold}>Total</Text>
            <Text style={styles.bold}>Rs. {formatMoney(invoice.grand_total)}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.small}>Amount in words: {amountToWordsINR(invoice.grand_total)}</Text>
        </View>

        {invoice.notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Text style={styles.small}>{invoice.notes}</Text>
          </View>
        )}

        {(business.bank_account_number || business.bank_ifsc || upiQrDataUrl) && (
          <View style={styles.footer}>
            <View style={styles.footerRow}>
              <View>
                {(business.bank_account_number || business.bank_ifsc) && (
                  <>
                    <Text style={styles.sectionTitle}>Bank details</Text>
                    {business.bank_account_name && <Text style={styles.small}>Account name: {business.bank_account_name}</Text>}
                    {business.bank_name && <Text style={styles.small}>Bank: {business.bank_name}</Text>}
                    {business.bank_account_number && <Text style={styles.small}>Account #: {business.bank_account_number}</Text>}
                    {business.bank_ifsc && <Text style={styles.small}>IFSC: {business.bank_ifsc}</Text>}
                  </>
                )}
              </View>
              {upiQrDataUrl && (
                <View style={styles.qrBox}>
                  {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf's Image, not an HTML img; no alt prop exists */}
                  <Image style={styles.qrImage} src={upiQrDataUrl} />
                  <Text style={styles.small}>Scan to pay via UPI</Text>
                </View>
              )}
            </View>
          </View>
        )}

        <Text style={[styles.small, { marginTop: 16 }]}>This is a system-generated invoice.</Text>
      </Page>
    </Document>
  );
}
