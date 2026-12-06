import rawCountries from 'world-countries';
import { COUNTRIES_DATA } from './countriesData';
import type { CountryCurrencyLanguageData } from '../types/currencies';
import type { Region } from '../types/geography';

interface CurrencyOverride {
  currencyCode: string;
  currencyName: string;
  currencySymbol: string;
  extraAcceptedCurrencies?: string[];
  primaryLanguage?: string;
}

/**
 * Curated overrides for special currency updates (e.g., Croatia EUR, Sierra Leone SLE,
 * Zimbabwe ZiG, Micronesia USD, Palestine ILS/JOD) and clean primary currency selections.
 */
const CURRENCY_OVERRIDES: Record<string, CurrencyOverride> = {
  FM: {
    currencyCode: 'USD',
    currencyName: 'United States dollar',
    currencySymbol: '$',
    extraAcceptedCurrencies: ['US dollar', 'Dollar', 'USD'],
  },
  HR: {
    currencyCode: 'EUR',
    currencyName: 'Euro',
    currencySymbol: '€',
    extraAcceptedCurrencies: ['Euro', 'EUR'],
  },
  ZW: {
    currencyCode: 'ZWG',
    currencyName: 'Zimbabwe Gold (ZiG)',
    currencySymbol: 'ZiG',
    extraAcceptedCurrencies: ['ZiG', 'Zimbabwe Gold', 'ZWG', 'Zimbabwean dollar', 'USD'],
  },
  SL: {
    currencyCode: 'SLE',
    currencyName: 'Sierra Leonean leone',
    currencySymbol: 'Le',
    extraAcceptedCurrencies: ['Leone', 'Sierra Leonean leone', 'SLE', 'SLL'],
  },
  VE: {
    currencyCode: 'VES',
    currencyName: 'Venezuelan bolívar',
    currencySymbol: 'Bs.S',
    extraAcceptedCurrencies: ['Bolivar', 'Bolívar', 'Venezuelan bolivar', 'VES', 'VED'],
  },
  PS: {
    currencyCode: 'ILS / JOD',
    currencyName: 'Israeli new shekel / Jordanian dinar',
    currencySymbol: '₪ / د.أ',
    extraAcceptedCurrencies: ['Shekel', 'New shekel', 'Jordanian dinar', 'Dinar', 'ILS', 'JOD'],
  },
  PA: {
    currencyCode: 'PAB',
    currencyName: 'Panamanian balboa (and US dollar)',
    currencySymbol: 'B/.',
    extraAcceptedCurrencies: ['Balboa', 'Panamanian balboa', 'PAB', 'United States dollar', 'USD'],
  },
  CU: {
    currencyCode: 'CUP',
    currencyName: 'Cuban peso',
    currencySymbol: '$',
    extraAcceptedCurrencies: ['Cuban peso', 'Peso', 'CUP'],
  },
  SD: {
    currencyCode: 'SDG',
    currencyName: 'Sudanese pound',
    currencySymbol: 'ج.س',
    extraAcceptedCurrencies: ['Sudanese pound', 'Pound', 'SDG'],
  },
  CH: {
    currencyCode: 'CHF',
    currencyName: 'Swiss franc',
    currencySymbol: 'Fr.',
    extraAcceptedCurrencies: ['Swiss franc', 'Franc', 'CHF'],
    primaryLanguage: 'German, French, Italian, Romansh',
  },
  ZA: {
    currencyCode: 'ZAR',
    currencyName: 'South African rand',
    currencySymbol: 'R',
    extraAcceptedCurrencies: ['Rand', 'South African rand', 'ZAR'],
    primaryLanguage: 'Zulu, Xhosa, Afrikaans, English (11 official)',
  },
  IN: {
    currencyCode: 'INR',
    currencyName: 'Indian rupee',
    currencySymbol: '₹',
    extraAcceptedCurrencies: ['Rupee', 'Indian rupee', 'INR'],
    primaryLanguage: 'Hindi, English',
  },
  PK: {
    currencyCode: 'PKR',
    currencyName: 'Pakistani rupee',
    currencySymbol: '₨',
    extraAcceptedCurrencies: ['Rupee', 'Pakistani rupee', 'PKR'],
    primaryLanguage: 'Urdu, English',
  },
  SG: {
    currencyCode: 'SGD',
    currencyName: 'Singapore dollar',
    currencySymbol: '$',
    extraAcceptedCurrencies: ['Singapore dollar', 'Dollar', 'SGD'],
    primaryLanguage: 'English, Malay, Mandarin, Tamil',
  },
  CA: {
    currencyCode: 'CAD',
    currencyName: 'Canadian dollar',
    currencySymbol: '$',
    extraAcceptedCurrencies: ['Canadian dollar', 'Dollar', 'CAD'],
    primaryLanguage: 'English, French',
  },
  BE: {
    currencyCode: 'EUR',
    currencyName: 'Euro',
    currencySymbol: '€',
    primaryLanguage: 'Dutch, French, German',
  },
  BO: {
    currencyCode: 'BOB',
    currencyName: 'Bolivian boliviano',
    currencySymbol: 'Bs.',
    extraAcceptedCurrencies: ['Boliviano', 'Bolivian boliviano', 'BOB'],
    primaryLanguage: 'Spanish, Quechua, Aymara',
  },
  PY: {
    currencyCode: 'PYG',
    currencyName: 'Paraguayan guaraní',
    currencySymbol: '₲',
    extraAcceptedCurrencies: ['Guarani', 'Guaraní', 'Paraguayan guarani', 'PYG'],
    primaryLanguage: 'Spanish, Guaraní',
  },
  IE: {
    currencyCode: 'EUR',
    currencyName: 'Euro',
    currencySymbol: '€',
    primaryLanguage: 'Irish, English',
  },
  NZ: {
    currencyCode: 'NZD',
    currencyName: 'New Zealand dollar',
    currencySymbol: '$',
    extraAcceptedCurrencies: ['New Zealand dollar', 'Dollar', 'NZD'],
    primaryLanguage: 'English, Māori',
  },
};

const rawMap = new Map(rawCountries.map((c) => [c.cca2.toUpperCase(), c]));

export const CURRENCIES_LANGUAGES_DATA: CountryCurrencyLanguageData[] = COUNTRIES_DATA.map(
  (country) => {
    const raw = rawMap.get(country.cca2);
    const override = CURRENCY_OVERRIDES[country.cca2];

    let currencyCode = 'USD';
    let currencyName = 'United States dollar';
    let currencySymbol = '$';

    if (override) {
      currencyCode = override.currencyCode;
      currencyName = override.currencyName;
      currencySymbol = override.currencySymbol;
    } else if (raw?.currencies && Object.keys(raw.currencies).length > 0) {
      const [firstCode, firstObj] = Object.entries(raw.currencies)[0];
      currencyCode = firstCode.toUpperCase();
      currencyName = firstObj.name;
      currencySymbol = firstObj.symbol || firstCode;
    }

    // Build forgiving accepted currency terms (full name, base unit noun like "yen" or "zloty", and ISO code)
    const baseNoun = currencyName.split(' ').slice(-1)[0];
    const acceptedCurrenciesSet = new Set<string>([
      currencyName,
      currencyCode,
      baseNoun,
      ...(override?.extraAcceptedCurrencies ?? []),
    ]);

    const languages = country.languages.length > 0 ? country.languages : ['English'];
    const primaryLanguage =
      override?.primaryLanguage ??
      (languages.length <= 2 ? languages.join(', ') : `${languages.slice(0, 2).join(', ')} (+${languages.length - 2})`);

    return {
      cca2: country.cca2,
      countryName: country.name,
      altCountryNames: country.altCountryNames,
      capital: country.capital,
      region: country.region,
      subregion: country.subregion,
      currencyCode,
      currencyName,
      currencySymbol,
      acceptedCurrencies: Array.from(acceptedCurrenciesSet),
      primaryLanguage,
      languages,
    };
  }
);

export function getCurrenciesByRegion(region: Region): CountryCurrencyLanguageData[] {
  if (region === 'All') return CURRENCIES_LANGUAGES_DATA;
  return CURRENCIES_LANGUAGES_DATA.filter((item) => item.region === region);
}
