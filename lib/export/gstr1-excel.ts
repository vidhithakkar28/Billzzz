import ExcelJS from "exceljs";
import type { Gstr1Report } from "./gstr1";

export async function buildGstr1Workbook(report: Gstr1Report): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();

  const byCustomer = workbook.addWorksheet("By Customer");
  byCustomer.columns = [
    { header: "Invoice #", key: "invoiceNumber", width: 16 },
    { header: "Date", key: "issueDate", width: 12 },
    { header: "Customer", key: "customerName", width: 24 },
    { header: "GSTIN", key: "customerGstin", width: 18 },
    { header: "Place of Supply", key: "placeOfSupply", width: 16 },
    { header: "Interstate", key: "isInterstate", width: 10 },
    { header: "Taxable Value", key: "taxableValue", width: 14 },
    { header: "CGST", key: "cgst", width: 12 },
    { header: "SGST", key: "sgst", width: 12 },
    { header: "IGST", key: "igst", width: 12 },
    { header: "Total", key: "total", width: 14 },
  ];
  byCustomer.getRow(1).font = { bold: true };
  report.invoices.forEach((row) => byCustomer.addRow(row));
  byCustomer.addRow({});
  byCustomer.addRow({
    invoiceNumber: "TOTAL",
    taxableValue: report.totals.taxableValue,
    cgst: report.totals.cgst,
    sgst: report.totals.sgst,
    igst: report.totals.igst,
    total: report.totals.total,
  }).font = { bold: true };

  const byRate = workbook.addWorksheet("By Tax Rate");
  byRate.columns = [
    { header: "GST Rate (%)", key: "gstRate", width: 14 },
    { header: "Taxable Value", key: "taxableValue", width: 16 },
    { header: "CGST", key: "cgst", width: 14 },
    { header: "SGST", key: "sgst", width: 14 },
    { header: "IGST", key: "igst", width: 14 },
    { header: "Total", key: "total", width: 16 },
  ];
  byRate.getRow(1).font = { bold: true };
  report.rateSummary.forEach((row) => byRate.addRow(row));

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
