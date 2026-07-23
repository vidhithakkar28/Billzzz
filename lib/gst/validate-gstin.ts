// Standard 15-character GSTIN format:
// 2 digits state code + 10 char PAN + 1 entity code + 1 'Z' literal + 1 checksum (alphanumeric).
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function isValidGstinFormat(gstin: string): boolean {
  if (!gstin) return false;
  return GSTIN_REGEX.test(gstin.trim().toUpperCase());
}
