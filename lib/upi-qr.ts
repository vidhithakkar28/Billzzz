import QRCode from "qrcode";

/**
 * Renders a UPI deep link as a scannable QR code (PNG data URL). Kept out of
 * lib/upi.ts on purpose so client components can import the pure helpers
 * there (VPA validation, URI building) without pulling the `qrcode` library
 * into the browser bundle — only server routes/PDF rendering need this.
 */
export async function generateUpiQrDataUrl(upiUri: string): Promise<string> {
  return QRCode.toDataURL(upiUri, { margin: 1, width: 320 });
}
