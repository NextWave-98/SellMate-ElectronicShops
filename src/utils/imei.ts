/** IMEI: 15 digits with a Luhn check digit. Matches backend identifier.schema. */
export function isValidImei(value: string): boolean {
  if (!/^\d{15}$/.test(value) || /^0+$/.test(value)) return false;
  const sum = [...value].reverse().reduce((total, char, index) => {
    let digit = Number(char);
    if (index % 2) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    return total + digit;
  }, 0);
  return sum % 10 === 0;
}

/** Digits only; empty means "not provided". */
export function normalizeImeiInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 15);
}

export function isImeiAcceptable(value?: string | null): boolean {
  const trimmed = (value ?? '').trim();
  return trimmed === '' || isValidImei(trimmed);
}

export const IMEI_VALIDATION_MESSAGE =
  'Enter a 15-digit IMEI with a valid check digit, or leave blank';
