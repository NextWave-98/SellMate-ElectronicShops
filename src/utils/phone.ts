import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/max';
import { getClientRegion } from './regionalRuntime';

// Utilities for handling Sri Lankan phone numbers
// Behavior:
// - Accept input in formats: `+94xxxxxxxxx`, `+94 xx xxx xxxx`, `0xxxxxxxxx`, `07xxxxxxxx` or `9-digit local` (e.g., 771234567)
// - `formatSriLankaPhone` normalizes the number to `+94 XX XXX XXXX` (spaces added for readability)
// - `isValidSriLankaPhone` returns true for acceptable input (including `0` prefixed 10-digit)

export const normalizePhone = (phone?: string | null, country: CountryCode = getClientRegion().countryCode as CountryCode): string | null => {
  if (!phone || /[a-z]/i.test(phone)) return null;
  let value = phone.trim().replace(/[\s().-]/g, '');
  if (value.startsWith('00')) value = '+' + value.slice(2);
  if (country === 'LK' && /^94\d{9}$/.test(value)) value = '+' + value;
  try {
    const parsed = parsePhoneNumberFromString(value, { defaultCountry: country, extract: false });
    if(parsed?.isValid()&&!parsed.ext)return parsed.number;
    if(/^[1-9]\d{7,14}$/.test(value)){
      const international=parsePhoneNumberFromString('+'+value,{extract:false});
      if(international?.isValid()&&!international.ext)return international.number;
    }
    return null;
  } catch { return null; }
};
export const isValidPhone = (phone?: string | null, country: CountryCode = getClientRegion().countryCode as CountryCode) => !!parsePhoneContact(phone, country);
export type PhoneInputDetails=Record<string,{original:string;number:string;country:string;extension?:string}|null>;
export const parsePhoneContact=(raw?:string|null,country:CountryCode=getClientRegion().countryCode as CountryCode)=>{
  const original=raw?.trim()||'';if(original.length>80)return null;
  const match=/^(.*?)(?:\s*(?:ext\.?|x|#)\s*(\d{1,10}))?$/i.exec(original);if(!match)return null;
  const number=normalizePhone(match[1].trim(),country);return number?{original,number,extension:match[2]}:null;
};

export const isValidSriLankaPhone = (phone?: string | null): boolean => {
  return !!parsePhoneContact(phone);

};

export const formatSriLankaPhone = (phone?: string | null): string => {
  if (!phone) return '';
  const contact=parsePhoneContact(phone);if(contact?.extension)return `${contact.number} ext ${contact.extension}`;
  const international = normalizePhone(phone);
  if (international && !international.startsWith('+94')) return parsePhoneNumberFromString(international)!.formatInternational();
  // Remove spaces and non-digit except +
  const cleaned = phone.replace(/\s+/g, '').replace(/[^+\d]/g, '');
  let normalized = cleaned;

  // Strip leading + if present when determining the national part
  if (normalized.startsWith('+')) {
    normalized = normalized.slice(1);
  }

  // Remove country code if present
  if (normalized.startsWith('94')) {
    normalized = normalized.slice(2);
  }

  // If it begins with a leading zero, drop it
  if (normalized.startsWith('0') && normalized.length === 10) {
    normalized = normalized.slice(1);
  }

  // At this point we expect 9 digits (e.g., 771234567 or 112345678)
  if (!/^\d{9}$/.test(normalized)) {
    // If the input was something else, just return trimmed original and allow backend to validate
    return phone.trim();
  }

  const part1 = normalized.slice(0, 2);
  const part2 = normalized.slice(2, 5);
  const part3 = normalized.slice(5);

  return `+94 ${part1} ${part2} ${part3}`;
};

// Convert international +94 or 94 or +94-format to local 0-prefixed format (e.g., +94771234567 -> 0771234567)
export const toLocalSriLankaPhone = (phone?: string | null): string => {
  if (!phone) return '';
  const contact=parsePhoneContact(phone);if(contact?.extension)return `${contact.number} ext ${contact.extension}`;

  const canonical = normalizePhone(phone);
  if (!canonical) return phone.trim();
  return canonical.startsWith('+94') ? '0' + canonical.slice(3) : canonical;

};

export default {
  isValidSriLankaPhone,
  formatSriLankaPhone,
  toLocalSriLankaPhone,
};
