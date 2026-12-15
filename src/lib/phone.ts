import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min';
import type { CountryIso2 } from 'react-international-phone';

// Phone parsing/validation for the public form. Kept separate from
// InternationalPhoneField (which pulls in the 200-country selector data)
// so the enrollment form can validate without loading that bundle chunk.
// Uses the /min metadata build: identical parse/validate results on the
// tested country matrix, smaller payload. The server re-validates with
// the full metadata build before storing the E.164 number.
function isPlausibleNationalNumber(national: string): boolean {
  if (!national || national.length < 6) return false;
  if (new Set(national.split('')).size < 3) return false;
  let ascending = true;
  let descending = true;
  for (let i = 1; i < national.length; i++) {
    const diff = national.charCodeAt(i) - national.charCodeAt(i - 1);
    if (diff !== 1) ascending = false;
    if (diff !== -1) descending = false;
  }
  return !ascending && !descending;
}

export interface ResolvedPhoneDetails {
  e164: string;
  countryIso2: CountryIso2;
  dialCode: string;
  nationalFormatted: string;
}

export function resolvePhoneDetails(rawValue: string, countryIso2: string, dialCode: string): ResolvedPhoneDetails | null {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) return null;

  const upperIso = (countryIso2 || 'md').toUpperCase() as CountryCode;
  const candidates: string[] = [];

  if (trimmed.startsWith('+')) {
    candidates.push(trimmed);
  } else if (trimmed.startsWith('00')) {
    candidates.push(`+${trimmed.slice(2)}`);
  } else {
    const digits = trimmed.replace(/[^\d]/g, '');
    if (digits) {
      candidates.push(trimmed);
      if (dialCode && !digits.startsWith(dialCode)) {
        candidates.push(`+${dialCode}${digits.replace(/^0+/, '')}`);
      }
      candidates.push(`+${digits}`);
    }
  }

  for (const candidate of candidates) {
    const parsed = parsePhoneNumberFromString(candidate, upperIso);
    if (!parsed || !parsed.isValid()) continue;
    const national = parsed.nationalNumber || '';
    if (!isPlausibleNationalNumber(national)) continue;
    // formatNational() includes the domestic trunk prefix (0 for MD/RO,
    // 8 for RU...), but the dial code is already shown in the country
    // selector — displaying the trunk makes the field look like it
    // auto-inserts a leading 0. Strip the trunk when it is not part of
    // the subscriber number itself (e.g. Italian numbers starting with 0).
    let nationalFormatted = parsed.formatNational();
    for (const trunk of ['0', '8']) {
      if (national.startsWith(trunk)) continue;
      const stripped = nationalFormatted.replace(new RegExp(`^\\(?${trunk}[\\s\\-]?\\)?\\s*`), '');
      if (stripped.replace(/[^\d]/g, '') === national) {
        nationalFormatted = stripped;
        break;
      }
    }
    return {
      e164: parsed.number,
      countryIso2: (parsed.country || upperIso).toLowerCase() as CountryIso2,
      dialCode: parsed.countryCallingCode || dialCode,
      nationalFormatted,
    };
  }
  return null;
}

export function resolveValidPhone(rawValue: string, countryIso2: string, dialCode: string): string | null {
  return resolvePhoneDetails(rawValue, countryIso2, dialCode)?.e164 ?? null;
}

export function sanitizePhoneInput(raw: string): string {
  const hasPlus = /^\D*\+/.test(raw);
  const body = raw.replace(/[^\d\s\-()]/g, '').replace(/\+/g, '');
  return `${hasPlus ? '+' : ''}${body}`.slice(0, 20);
}
