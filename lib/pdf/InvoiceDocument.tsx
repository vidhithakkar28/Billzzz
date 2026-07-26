import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import { stateNameFromCode } from "@/lib/gst/states";
import { amountToWordsINR } from "@/lib/numberToWords";
import type { InvoiceDocumentData } from "@/lib/invoice-data";
import type { InvoiceLineItem } from "@/types/database";

const INK = "#111827";
const RULE = "#000000";

const styles = StyleSheet.create({
  page: { padding: 24, fontSize: 8.5, fontFamily: "Helvetica", color: INK },

  headerCenter: { alignItems: "center", marginBottom: 8 },
  businessName: { fontSize: 16, fontWeight: 700, textAlign: "center" },
  headerLine: { fontSize: 8, color: "#374151", textAlign: "center", marginTop: 1 },

  box: { borderWidth: 1, borderColor: RULE, borderStyle: "solid" },
  hRule: { borderBottomWidth: 1, borderBottomColor: RULE, borderBottomStyle: "solid" },
  vRule: { borderRightWidth: 1, borderRightColor: RULE, borderRightStyle: "solid" },

  topBarRow: { flexDirection: "row", alignItems: "center" },
  topBarCell: { flex: 1, padding: 5 },
  topBarCenter: { flex: 1.4, padding: 5, alignItems: "center" },
  tagBold: { fontWeight: 700, fontSize: 10 },

  metaRow: { flexDirection: "row" },
  metaCol: { flex: 1, padding: 6 },
  metaLine: { flexDirection: "row", marginBottom: 2 },
  metaLabel: { width: 92, color: "#374151" },
  metaValue: { flex: 1, fontWeight: 700 },

  billBox: { padding: 6 },
  sectionLabel: { fontSize: 7.5, color: "#374151", textTransform: "uppercase", marginBottom: 3, letterSpacing: 0.4 },
  partyName: { fontWeight: 700, fontSize: 9.5, marginBottom: 1 },

  tableHeaderRow: { flexDirection: "row", backgroundColor: "#f3f4f6" },
  tableRow: { flexDirection: "row", borderTopWidth: 0.5, borderTopColor: "#d1d5db", borderTopStyle: "solid" },
  th: { padding: 4, fontWeight: 700, fontSize: 7.5 },
  td: { padding: 4 },
  colSr: { width: 20 },
  colDesc: { flex: 3 },
  colHsn: { width: 52 },
  colUnit: { width: 34 },
  colQty: { width: 38, textAlign: "right" },
  colRate: { width: 46, textAlign: "right" },
  colGst: { width: 30, textAlign: "right" },
  colAmount: { width: 58, textAlign: "right" },
  tableTotalRow: { flexDirection: "row", borderTopWidth: 1, borderTopColor: RULE, borderTopStyle: "solid", fontWeight: 700 },

  totalsSplitRow: { flexDirection: "row" },
  breakupBox: { flex: 1, padding: 6 },
  breakupHeaderRow: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#9ca3af", borderBottomStyle: "solid", paddingBottom: 2, marginBottom: 2 },
  breakupRow: { flexDirection: "row", paddingVertical: 1 },
  breakupRateCol: { width: 48 },
  breakupCol: { flex: 1, textAlign: "right" },
  summaryBox: { width: 190, padding: 6 },
  summaryLine: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 1.5 },
  summaryFinal: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 3,
    marginTop: 2,
    borderTopWidth: 1,
    borderTopColor: RULE,
    borderTopStyle: "solid",
    fontWeight: 700,
    fontSize: 10,
  },

  wordsRow: { padding: 6 },
  wordsLabel: { fontWeight: 700, fontSize: 8.5 },

  footerRow: { flexDirection: "row" },
  bankCol: { flex: 1, padding: 6 },
  signCol: { width: 180, padding: 6, alignItems: "center", justifyContent: "space-between" },
  qrImage: { width: 62, height: 62, marginTop: 4 },

  termsRow: { padding: 6 },
  small: { fontSize: 7.5, color: "#4b5563" },
  bold: { fontWeight: 700 },
});

function formatMoney(n: number): string {
  return new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

interface RateGroup {
  rate: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
}

function groupLinesByRate(lines: InvoiceLineItem[]): RateGroup[] {
  const groups = new Map<number, RateGroup>();
  for (const line of lines) {
    const rate = Number(line.gst_rate);
    const g = groups.get(rate) ?? { rate, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
    g.taxable += Number(line.taxable_value);
    g.cgst += Number(line.cgst);
    g.sgst += Number(line.sgst);
    g.igst += Number(line.igst);
    groups.set(rate, g);
  }
  return Array.from(groups.values()).sort((a, b) => a.rate - b.rate);
}

export function InvoiceDocument({
  invoice,
  business,
  customer,
  lines,
  upiQrDataUrl,
}: InvoiceDocumentData & { upiQrDataUrl?: string | null }) {
  const isInterstate = invoice.is_interstate;
  const rateGroups = groupLinesByRate(lines);
  const totalQty = lines.reduce((sum, l) => sum + Number(l.quantity), 0);
  const roundedTotal = Math.round(invoice.grand_total);
  const roundOff = roundedTotal - invoice.grand_total;

  return (
    <Document title={invoice.invoice_number ?? "Invoice"}>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.headerCenter}>
          <Text style={styles.businessName}>{business.name}</Text>
          {business.address && <Text style={styles.headerLine}>{business.address}</Text>}
          <Text style={styles.headerLine}>
            {[business.contact_phone && `Ph: ${business.contact_phone}`, business.contact_email]
              .filter(Boolean)
              .join("   |   ")}
          </Text>
        </View>

        <View style={styles.box}>
          {/* GSTIN / TAX INVOICE bar */}
          <View style={[styles.topBarRow, styles.hRule]}>
            <View style={[styles.topBarCell, styles.vRule]}>
              <Text>
                GSTIN No. <Text style={styles.bold}>{business.gstin || "Unregistered"}</Text>
              </Text>
            </View>
            <View style={styles.topBarCenter}>
              <Text style={styles.tagBold}>TAX INVOICE</Text>
            </View>
            <View style={[styles.topBarCell, styles.vRule, { textAlign: "right" }]}>
              <Text>Original for Recipient</Text>
            </View>
          </View>

          {/* Invoice meta */}
          <View style={[styles.metaRow, styles.hRule]}>
            <View style={[styles.metaCol, styles.vRule]}>
              <View style={styles.metaLine}>
                <Text style={styles.metaLabel}>Invoice No</Text>
                <Text style={styles.metaValue}>{invoice.invoice_number ?? "DRAFT"}</Text>
              </View>
              <View style={styles.metaLine}>
                <Text style={styles.metaLabel}>Invoice Date</Text>
                <Text>{invoice.issue_date}</Text>
              </View>
              <View style={styles.metaLine}>
                <Text style={styles.metaLabel}>Due Date</Text>
                <Text>{invoice.due_date ?? "—"}</Text>
              </View>
            </View>
            <View style={styles.metaCol}>
              <View style={styles.metaLine}>
                <Text style={styles.metaLabel}>Place of Supply</Text>
                <Text>{stateNameFromCode(invoice.place_of_supply ?? "") ?? invoice.place_of_supply}</Text>
              </View>
              <View style={styles.metaLine}>
                <Text style={styles.metaLabel}>Supply Type</Text>
                <Text>{isInterstate ? "Interstate (IGST)" : "Intrastate (CGST + SGST)"}</Text>
              </View>
            </View>
          </View>

          {/* Bill to */}
          <View style={[styles.billBox, styles.hRule]}>
            <Text style={styles.sectionLabel}>Details of Receiver | Billed to</Text>
            <Text style={styles.partyName}>{customer.name}</Text>
            {customer.address && <Text style={styles.small}>{customer.address}</Text>}
            <View style={{ flexDirection: "row", marginTop: 2, gap: 24 }}>
              <Text style={styles.small}>State: {stateNameFromCode(customer.state_code)}</Text>
              <Text style={styles.small}>GSTIN No: {customer.gstin || "B2C (Unregistered)"}</Text>
            </View>
          </View>

          {/* Line items */}
          <View style={[styles.tableHeaderRow, styles.hRule]}>
            <Text style={[styles.th, styles.colSr]}>Sr</Text>
            <Text style={[styles.th, styles.colDesc]}>Description</Text>
            <Text style={[styles.th, styles.colHsn]}>HSN/SAC</Text>
            <Text style={[styles.th, styles.colUnit]}>Unit</Text>
            <Text style={[styles.th, styles.colQty]}>Qty</Text>
            <Text style={[styles.th, styles.colRate]}>Rate</Text>
            <Text style={[styles.th, styles.colGst]}>GST%</Text>
            <Text style={[styles.th, styles.colAmount]}>Amount</Text>
          </View>
          {lines.map((line, index) => (
            <View style={styles.tableRow} key={line.id}>
              <Text style={[styles.td, styles.colSr]}>{index + 1}</Text>
              <Text style={[styles.td, styles.colDesc]}>{line.description}</Text>
              <Text style={[styles.td, styles.colHsn]}>{line.hsn_sac_code}</Text>
              <Text style={[styles.td, styles.colUnit]}>{line.unit}</Text>
              <Text style={[styles.td, styles.colQty]}>{line.quantity}</Text>
              <Text style={[styles.td, styles.colRate]}>{formatMoney(line.rate)}</Text>
              <Text style={[styles.td, styles.colGst]}>{line.gst_rate}%</Text>
              <Text style={[styles.td, styles.colAmount]}>{formatMoney(line.taxable_value)}</Text>
            </View>
          ))}
          <View style={[styles.tableTotalRow, styles.hRule]}>
            <Text style={[styles.td, styles.colSr]} />
            <Text style={[styles.td, styles.colDesc]}>Total</Text>
            <Text style={[styles.td, styles.colHsn]} />
            <Text style={[styles.td, styles.colUnit]} />
            <Text style={[styles.td, styles.colQty]}>{formatMoney(totalQty)}</Text>
            <Text style={[styles.td, styles.colRate]} />
            <Text style={[styles.td, styles.colGst]} />
            <Text style={[styles.td, styles.colAmount]}>{formatMoney(invoice.subtotal)}</Text>
          </View>

          {/* Tax breakup + summary box, side by side */}
          <View style={[styles.totalsSplitRow, styles.hRule]}>
            <View style={[styles.breakupBox, styles.vRule]}>
              <View style={styles.breakupHeaderRow}>
                <Text style={[styles.breakupRateCol, styles.bold]}>Rate</Text>
                <Text style={[styles.breakupCol, styles.bold]}>Taxable</Text>
                {isInterstate ? (
                  <Text style={[styles.breakupCol, styles.bold]}>IGST</Text>
                ) : (
                  <>
                    <Text style={[styles.breakupCol, styles.bold]}>CGST</Text>
                    <Text style={[styles.breakupCol, styles.bold]}>SGST</Text>
                  </>
                )}
              </View>
              {rateGroups.map((g) => (
                <View style={styles.breakupRow} key={g.rate}>
                  <Text style={styles.breakupRateCol}>{g.rate}%</Text>
                  <Text style={styles.breakupCol}>{formatMoney(g.taxable)}</Text>
                  {isInterstate ? (
                    <Text style={styles.breakupCol}>{formatMoney(g.igst)}</Text>
                  ) : (
                    <>
                      <Text style={styles.breakupCol}>{formatMoney(g.cgst)}</Text>
                      <Text style={styles.breakupCol}>{formatMoney(g.sgst)}</Text>
                    </>
                  )}
                </View>
              ))}
            </View>
            <View style={styles.summaryBox}>
              <View style={styles.summaryLine}>
                <Text>Basic Amount</Text>
                <Text>{formatMoney(invoice.subtotal)}</Text>
              </View>
              {isInterstate ? (
                <View style={styles.summaryLine}>
                  <Text>IGST Amt.</Text>
                  <Text>{formatMoney(invoice.igst_total)}</Text>
                </View>
              ) : (
                <>
                  <View style={styles.summaryLine}>
                    <Text>CGST Amt.</Text>
                    <Text>{formatMoney(invoice.cgst_total)}</Text>
                  </View>
                  <View style={styles.summaryLine}>
                    <Text>SGST Amt.</Text>
                    <Text>{formatMoney(invoice.sgst_total)}</Text>
                  </View>
                </>
              )}
              <View style={styles.summaryLine}>
                <Text>Round off</Text>
                <Text>{roundOff >= 0 ? "+" : ""}{formatMoney(roundOff)}</Text>
              </View>
              <View style={styles.summaryFinal}>
                <Text>G. Total Amount</Text>
                <Text>Rs. {formatMoney(roundedTotal)}</Text>
              </View>
            </View>
          </View>

          {/* Amount in words */}
          <View style={[styles.wordsRow, styles.hRule]}>
            <Text style={styles.wordsLabel}>{amountToWordsINR(roundedTotal)}</Text>
          </View>

          {/* Bank + signature */}
          <View style={[styles.footerRow, styles.hRule]}>
            <View style={[styles.bankCol, styles.vRule]}>
              {(business.bank_account_number || business.bank_ifsc || business.upi_id) && (
                <>
                  <Text style={styles.sectionLabel}>Payment details</Text>
                  {business.bank_name && <Text style={styles.small}>Bank: {business.bank_name}</Text>}
                  {business.bank_account_name && <Text style={styles.small}>Account name: {business.bank_account_name}</Text>}
                  {business.bank_account_number && <Text style={styles.small}>Account #: {business.bank_account_number}</Text>}
                  {business.bank_ifsc && <Text style={styles.small}>IFSC: {business.bank_ifsc}</Text>}
                  {business.upi_id && <Text style={styles.small}>UPI ID: {business.upi_id}</Text>}
                </>
              )}
              {upiQrDataUrl && (
                // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf's Image, not an HTML img; no alt prop exists
                <Image style={styles.qrImage} src={upiQrDataUrl} />
              )}
            </View>
            <View style={styles.signCol}>
              <View />
              <View style={{ alignItems: "center" }}>
                <Text style={styles.small}>For, {business.name}</Text>
                <Text style={[styles.small, { marginTop: 28 }]}>(Authorised Signatory)</Text>
              </View>
            </View>
          </View>

          {/* Terms */}
          <View style={styles.termsRow}>
            {invoice.notes && (
              <>
                <Text style={styles.sectionLabel}>Notes / Terms</Text>
                <Text style={[styles.small, { marginBottom: 4 }]}>{invoice.notes}</Text>
              </>
            )}
            <Text style={styles.small}>This is a computer-generated invoice and does not require a physical signature.</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
