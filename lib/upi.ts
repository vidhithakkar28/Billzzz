const VPA_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;

/** Validates a UPI VPA (Virtual Payment Address) like "name@okhdfcbank" or "9876543210@ybl". */
export function isValidVpa(vpa: string): boolean {
  return VPA_REGEX.test(vpa.trim());
}

export interface UpiLinkInput {
  vpa: string;
  payeeName: string;
  amount: number;
  note: string;
}

/** Builds a `upi://pay` deep link that opens any UPI app (GPay/PhonePe/Paytm) pre-filled to pay. */
export function buildUpiUri({ vpa, payeeName, amount, note }: UpiLinkInput): string {
  const params = new URLSearchParams({
    pa: vpa,
    pn: payeeName,
    am: amount.toFixed(2),
    cu: "INR",
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}
