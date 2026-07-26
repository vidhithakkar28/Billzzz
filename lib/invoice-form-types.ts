export interface InvoiceFormLine {
  itemId?: string;
  description: string;
  hsnSacCode: string;
  unit: string;
  quantity: number;
  rate: number;
  gstRate: number;
}

export function emptyLine(): InvoiceFormLine {
  return { description: "", hsnSacCode: "", unit: "unit", quantity: 1, rate: 0, gstRate: 18 };
}
