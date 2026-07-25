// Real Indian bank account numbers are numeric only, typically 9-18 digits.
const ACCOUNT_NUMBER_REGEX = /^\d{9,18}$/;

// Standard IFSC format: 4-letter bank code, a literal '0' (reserved for
// future use), then 6 alphanumeric branch characters.
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

// Names/bank names: letters, spaces, and a few punctuation marks that
// legitimately show up ('. & -), no digits, AND at least two words — real
// account holder names and bank names ("HDFC Bank", "Ramesh Shantilal",
// "State Bank of India") are essentially never a single word, which is
// exactly what catches keyboard-mashed test data like "yhffgjhmb" or
// "frtbn" that a plain letters-only check would still accept. This can't
// verify a name is *real*, only that it has realistic structure.
const NAME_REGEX = /^[A-Za-z][A-Za-z.&'-]*(?: [A-Za-z.&'-]+)+$/;

export function isValidAccountHolderName(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length >= 3 && trimmed.length <= 100 && NAME_REGEX.test(trimmed);
}

export function isValidBankName(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length >= 3 && trimmed.length <= 100 && NAME_REGEX.test(trimmed);
}

export function isValidAccountNumber(accountNumber: string): boolean {
  return ACCOUNT_NUMBER_REGEX.test(accountNumber.trim());
}

export function isValidIfsc(ifsc: string): boolean {
  return IFSC_REGEX.test(ifsc.trim().toUpperCase());
}
