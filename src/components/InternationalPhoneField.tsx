import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';
import {
  defaultCountries,
  guessCountryByPartialPhoneNumber,
  parseCountry,
  type CountryIso2,
  type ParsedCountry,
} from 'react-international-phone';
import type { Lang } from '../types';

const PREFERRED_COUNTRIES: CountryIso2[] = ['md', 'ro', 'ua', 'ru', 'de', 'gb', 'us', 'fr', 'it', 'es'];

const ALL_COUNTRIES: ParsedCountry[] = (() => {
  const parsed = defaultCountries.map((c) => parseCountry(c));
  const preferred: ParsedCountry[] = [];
  const rest: ParsedCountry[] = [];

  for (const iso of PREFERRED_COUNTRIES) {
    const match = parsed.find((c) => c.iso2 === iso);
    if (match) preferred.push(match);
  }
  for (const item of parsed) {
    if (!PREFERRED_COUNTRIES.includes(item.iso2)) {
      rest.push(item);
    }
  }
  return [...preferred, ...rest];
})();

function isoToFlagEmoji(iso2: string): string {
  const upper = iso2.toUpperCase();
  if (upper.length !== 2) return '';
  return String.fromCodePoint(
    0x1f1e6 + upper.charCodeAt(0) - 65,
    0x1f1e6 + upper.charCodeAt(1) - 65
  );
}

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

interface InternationalPhoneFieldProps {
  id: string;
  lang: Lang;
  value: string;
  countryIso2: CountryIso2;
  onChange: (value: string, country: ParsedCountry) => void;
  placeholder?: string;
  hasError?: boolean;
  errorId?: string;
  onBlur?: () => void;
}

export function InternationalPhoneField({
  id,
  lang,
  value,
  countryIso2,
  onChange,
  placeholder,
  hasError = false,
  errorId,
  onBlur,
}: InternationalPhoneFieldProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedCountry = useMemo(
    () => ALL_COUNTRIES.find((c) => c.iso2 === countryIso2) || ALL_COUNTRIES[0],
    [countryIso2]
  );

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ALL_COUNTRIES;
    const digitsQ = q.replace(/^\+/, '');
    return ALL_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso2.toLowerCase().includes(q) ||
        c.dialCode.includes(digitsQ) ||
        `+${c.dialCode}`.includes(q)
    );
  }, [search]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 20);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleInputChange = (nextRaw: string) => {
    const cleaned = sanitizePhoneInput(nextRaw);
    const trimmed = cleaned.trim();
    if (trimmed.startsWith('+')) {
      const guessed = guessCountryByPartialPhoneNumber({
        phone: trimmed,
        countries: defaultCountries,
        currentCountryIso2: selectedCountry.iso2,
      });
      if (guessed.country && guessed.fullDialCodeMatch) {
        onChange(cleaned, guessed.country);
        return;
      }
    }
    onChange(cleaned, selectedCountry);
  };

  const searchPlaceholder =
    lang === 'ru' ? 'Поиск страны или кода…' : lang === 'en' ? 'Search country or code…' : 'Caută țara sau codul…';
  const emptyText =
    lang === 'ru' ? 'Страна не найдена' : lang === 'en' ? 'No country found' : 'Țara nu a fost găsită';

  return (
    <div ref={containerRef} className="relative flex gap-2">
      <button
        type="button"
        aria-label="Country calling code"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((prev) => !prev);
          setSearch('');
        }}
        className={`inline-flex items-center gap-1.5 px-2.5 py-2.5 text-sm bg-[#0A0A0A] border rounded-lg text-[#FAFAFA] hover:bg-[#131316] transition-colors tabular-nums focus:outline-none focus:ring-2 focus:ring-[#E43232] shrink-0 ${
          hasError ? 'border-[#F87171]' : 'border-[#303036]'
        }`}
      >
        <span aria-hidden="true" className="text-base leading-none">
          {isoToFlagEmoji(selectedCountry.iso2)}
        </span>
        <span className="text-xs sm:text-sm font-medium">+{selectedCountry.dialCode}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#B0B0B5] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <input
        ref={inputRef}
        id={id}
        name="phone"
        type="tel"
        inputMode="tel"
        required
        autoComplete="tel"
        value={value}
        onChange={(e) => handleInputChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        className={`min-w-0 flex-1 px-3.5 py-2.5 text-sm bg-[#0A0A0A] border rounded-lg text-[#FAFAFA] placeholder:text-[#A1A1AA] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#E43232] ${
          hasError ? 'border-[#F87171]' : 'border-[#303036]'
        }`}
      />

      {open && (
        <div className="absolute left-0 right-0 sm:right-auto sm:w-80 top-full mt-1.5 z-50 bg-[#131316] border border-[#303036] rounded-xl shadow-2xl overflow-hidden">
          <div className="p-2 border-b border-[#242429] bg-[#0A0A0A]/80">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#131316] border border-[#303036] rounded-lg text-[#FAFAFA] placeholder:text-[#A1A1AA] focus:outline-none focus:ring-1 focus:ring-[#E43232]"
              />
            </div>
          </div>

          <ul role="listbox" aria-label="Country codes" className="max-h-60 overflow-y-auto py-1">
            {filteredCountries.length === 0 ? (
              <li className="px-3 py-3 text-xs text-[#9CA3AF] text-center">{emptyText}</li>
            ) : (
              filteredCountries.map((country, idx) => {
                const isSelected = country.iso2 === selectedCountry.iso2;
                const isLastPreferred =
                  !search.trim() && idx === PREFERRED_COUNTRIES.length - 1;

                return (
                  <React.Fragment key={country.iso2}>
                    <li role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onClick={() => {
                          onChange(value, country);
                          setOpen(false);
                          setSearch('');
                          window.setTimeout(() => inputRef.current?.focus(), 10);
                        }}
                        className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                          isSelected
                            ? 'bg-[#E43232]/20 text-[#FAFAFA] font-semibold'
                            : 'text-[#D4D4D8] hover:bg-[#252528] hover:text-[#FAFAFA]'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span aria-hidden="true" className="text-base leading-none shrink-0">
                            {isoToFlagEmoji(country.iso2)}
                          </span>
                          <span className="truncate">{country.name}</span>
                        </span>
                        <span className="text-[#9CA3AF] tabular-nums shrink-0">+{country.dialCode}</span>
                      </button>
                    </li>
                    {isLastPreferred && <li aria-hidden="true" className="my-1 border-t border-[#242429]" />}
                  </React.Fragment>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
