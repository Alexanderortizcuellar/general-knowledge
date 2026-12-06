import rawCountries from 'world-countries';
import type { CountryData, Region } from '../types/geography';

interface CuratedOverride {
  name?: string;
  capital?: string;
  acceptedCapitals?: string[];
  altCountryNames?: string[];
  capitalNote?: string;
}

/**
 * Curated overrides & accuracy enrichments for sovereign states with multiple capitals,
 * common English exonyms, or dual administrative seats.
 */
const CURATED_OVERRIDES: Record<string, CuratedOverride> = {
  ZA: {
    capital: 'Pretoria, Cape Town, Bloemfontein',
    acceptedCapitals: ['Pretoria', 'Cape Town', 'Bloemfontein', 'Tshwane'],
    capitalNote: 'Pretoria (Executive), Cape Town (Legislative), Bloemfontein (Judicial)',
  },
  BO: {
    capital: 'Sucre / La Paz',
    acceptedCapitals: ['Sucre', 'La Paz', 'Sucre / La Paz'],
    capitalNote: 'Sucre (Constitutional & Judicial), La Paz (Executive & Legislative Seat)',
  },
  CL: {
    capital: 'Santiago',
    acceptedCapitals: ['Santiago', 'Santiago de Chile'],
    capitalNote: 'Santiago (Official), Valparaíso (Legislative seat)',
  },
  CI: {
    name: 'Ivory Coast (Côte d’Ivoire)',
    altCountryNames: ['Ivory Coast', 'Cote d Ivoire', "Côte d'Ivoire", 'Republic of Côte d’Ivoire'],
    capital: 'Yamoussoukro',
    acceptedCapitals: ['Yamoussoukro', 'Abidjan'],
    capitalNote: 'Yamoussoukro (Official), Abidjan (De facto executive seat)',
  },
  SZ: {
    name: 'Eswatini',
    altCountryNames: ['Eswatini', 'Swaziland', 'Kingdom of Eswatini'],
    capital: 'Mbabane / Lobamba',
    acceptedCapitals: ['Mbabane', 'Lobamba', 'Mbabane / Lobamba'],
    capitalNote: 'Mbabane (Administrative), Lobamba (Royal & Legislative)',
  },
  LK: {
    capital: 'Sri Jayawardenepura Kotte / Colombo',
    acceptedCapitals: [
      'Sri Jayawardenepura Kotte',
      'Kotte',
      'Colombo',
      'Sri Jayawardenepura Kotte / Colombo',
    ],
    capitalNote: 'Sri Jayawardenepura Kotte (Legislative), Colombo (Executive & Judicial)',
  },
  NL: {
    capital: 'Amsterdam',
    acceptedCapitals: ['Amsterdam', 'The Hague', 'Den Haag'],
    capitalNote: 'Amsterdam (Constitutional Capital), The Hague (Seat of Government)',
  },
  BJ: {
    capital: 'Porto-Novo',
    acceptedCapitals: ['Porto-Novo', 'Porto Novo', 'Cotonou'],
    capitalNote: 'Porto-Novo (Official), Cotonou (Seat of Government)',
  },
  TZ: {
    capital: 'Dodoma',
    acceptedCapitals: ['Dodoma', 'Dar es Salaam'],
    capitalNote: 'Dodoma (Official), Dar es Salaam (Commercial & former capital)',
  },
  MY: {
    capital: 'Kuala Lumpur',
    acceptedCapitals: ['Kuala Lumpur', 'Putrajaya'],
    capitalNote: 'Kuala Lumpur (Official & Royal), Putrajaya (Administrative center)',
  },
  BN: {
    name: 'Brunei',
    altCountryNames: ['Brunei', 'Brunei Darussalam'],
  },
  CV: {
    name: 'Cape Verde (Cabo Verde)',
    altCountryNames: ['Cape Verde', 'Cabo Verde'],
  },
  CZ: {
    name: 'Czechia (Czech Republic)',
    altCountryNames: ['Czechia', 'Czech Republic'],
  },
  CD: {
    name: 'DR Congo',
    altCountryNames: [
      'DR Congo',
      'Democratic Republic of the Congo',
      'DRC',
      'Congo-Kinshasa',
    ],
  },
  CG: {
    name: 'Republic of the Congo',
    altCountryNames: [
      'Republic of the Congo',
      'Congo',
      'Congo Republic',
      'Congo-Brazzaville',
    ],
  },
  TL: {
    name: 'Timor-Leste (East Timor)',
    altCountryNames: ['Timor-Leste', 'East Timor', 'Timor Leste'],
  },
  TR: {
    name: 'Türkiye (Turkey)',
    altCountryNames: ['Turkiye', 'Türkiye', 'Turkey'],
  },
  US: {
    altCountryNames: ['United States', 'USA', 'United States of America', 'US'],
    capital: 'Washington, D.C.',
    acceptedCapitals: ['Washington, D.C.', 'Washington D.C.', 'Washington DC', 'Washington'],
  },
  GB: {
    altCountryNames: ['United Kingdom', 'UK', 'Great Britain', 'Britain'],
  },
  AE: {
    altCountryNames: ['United Arab Emirates', 'UAE'],
  },
  VA: {
    name: 'Vatican City',
    altCountryNames: ['Vatican City', 'Vatican', 'Holy See'],
    capital: 'Vatican City',
    acceptedCapitals: ['Vatican City', 'Vatican'],
  },
  PS: {
    name: 'Palestine',
    altCountryNames: ['Palestine', 'State of Palestine'],
    capital: 'East Jerusalem / Ramallah',
    acceptedCapitals: ['Ramallah', 'East Jerusalem', 'Jerusalem'],
    capitalNote: 'East Jerusalem (Proclaimed), Ramallah (Administrative center)',
  },
  MN: {
    capital: 'Ulaanbaatar',
    acceptedCapitals: ['Ulaanbaatar', 'Ulan Bator'],
  },
  UA: {
    capital: 'Kyiv',
    acceptedCapitals: ['Kyiv', 'Kiev'],
  },
  MD: {
    capital: 'Chișinău',
    acceptedCapitals: ['Chișinău', 'Chisinau'],
  },
  PY: {
    capital: 'Asunción',
    acceptedCapitals: ['Asunción', 'Asuncion'],
  },
  CR: {
    capital: 'San José',
    acceptedCapitals: ['San José', 'San Jose'],
  },
  PA: {
    capital: 'Panama City',
    acceptedCapitals: ['Panama City', 'Panama'],
  },
  GT: {
    capital: 'Guatemala City',
    acceptedCapitals: ['Guatemala City', 'Guatemala'],
  },
  MX: {
    capital: 'Mexico City',
    acceptedCapitals: ['Mexico City', 'CDMX', 'Mexico'],
  },
  KW: {
    capital: 'Kuwait City',
    acceptedCapitals: ['Kuwait City', 'Kuwait'],
  },
  SM: {
    capital: 'San Marino',
    acceptedCapitals: ['San Marino', 'City of San Marino'],
  },
  NR: {
    capital: 'Yaren',
    acceptedCapitals: ['Yaren', 'Yaren District'],
    capitalNote: 'Yaren District (De facto seat of government; no official capital)',
  },
  CH: {
    capital: 'Bern',
    acceptedCapitals: ['Bern', 'Berne'],
    capitalNote: 'Bern (De facto federal city)',
  },
  MM: {
    name: 'Myanmar (Burma)',
    altCountryNames: ['Myanmar', 'Burma'],
    capital: 'Naypyidaw',
    acceptedCapitals: ['Naypyidaw', 'Nay Pyi Taw'],
  },
  FM: {
    name: 'Micronesia',
    altCountryNames: ['Micronesia', 'Federated States of Micronesia', 'FSM'],
  },
  KN: {
    altCountryNames: ['Saint Kitts and Nevis', 'St Kitts and Nevis', 'St. Kitts and Nevis'],
    capital: 'Basseterre',
  },
  LC: {
    altCountryNames: ['Saint Lucia', 'St Lucia', 'St. Lucia'],
  },
  VC: {
    altCountryNames: [
      'Saint Vincent and the Grenadines',
      'St Vincent and the Grenadines',
      'St. Vincent and the Grenadines',
      'Saint Vincent',
    ],
  },
  AG: {
    altCountryNames: ['Antigua and Barbuda', 'Antigua'],
    capital: "Saint John's",
    acceptedCapitals: ["Saint John's", "St. John's", 'St Johns', 'Saint Johns'],
  },
  GD: {
    capital: "St. George's",
    acceptedCapitals: ["St. George's", "Saint George's", 'St Georges', 'Saint Georges'],
  },
  ST: {
    name: 'São Tomé and Príncipe',
    altCountryNames: [
      'São Tomé and Príncipe',
      'Sao Tome and Principe',
      'Sao Tome',
    ],
    capital: 'São Tomé',
    acceptedCapitals: ['São Tomé', 'Sao Tome'],
  },
};

/**
 * Normalizes user input or answer strings for forgiving comparison:
 * strips diacritics, punctuation, extra whitespace, and lowercases.
 */
export function normalizeAnswer(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip accents
    .toLowerCase()
    .replace(/['’‘`.,/-]/g, ' ')
    .replace(/\bst\b/g, 'saint')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks if a user-typed answer matches any accepted answers for a country or capital.
 */
export function isAnswerMatch(userInput: string, acceptedList: string[]): boolean {
  const normUser = normalizeAnswer(userInput);
  if (!normUser || normUser.length < 2) return false;

  for (const candidate of acceptedList) {
    const normCandidate = normalizeAnswer(candidate);
    if (normUser === normCandidate) return true;
  }
  return false;
}

/**
 * Build the 195 Sovereign States dataset (193 UN Member States + 2 UN Observer States: Vatican City & Palestine)
 */
export const COUNTRIES_DATA: CountryData[] = rawCountries
  .filter((c) => c.unMember || c.cca2 === 'VA' || c.cca2 === 'PS')
  .map((c) => {
    const code = c.cca2.toUpperCase();
    const override = CURATED_OVERRIDES[code] || {};

    const primaryName = override.name ?? c.name.common;
    const rawCapitals = c.capital && c.capital.length > 0 ? c.capital : ['N/A'];
    const primaryCapital = override.capital ?? rawCapitals.join(', ');

    const acceptedCapitalsSet = new Set<string>([
      primaryCapital,
      ...rawCapitals,
      ...(override.acceptedCapitals ?? []),
    ]);

    const altCountryNamesSet = new Set<string>([
      primaryName,
      c.name.common,
      c.name.official,
      ...(override.altCountryNames ?? []),
    ]);

    const currencies = c.currencies
      ? Object.values(c.currencies).map((cur) => `${cur.name} (${cur.symbol || ''})`.replace(/\(\)$/, '').trim())
      : [];

    const languages = c.languages ? Object.values(c.languages) : [];

    return {
      cca2: code,
      cca3: c.cca3.toUpperCase(),
      ccn3: String(c.ccn3 || '').padStart(3, '0'),
      name: primaryName,
      officialName: c.name.official,
      altCountryNames: Array.from(altCountryNamesSet),
      capital: primaryCapital,
      acceptedCapitals: Array.from(acceptedCapitalsSet),
      capitalNote: override.capitalNote,
      region: c.region as Exclude<Region, 'All'>,
      subregion: c.subregion || c.region,
      unMember: Boolean(c.unMember),
      statusLabel: (c.unMember ? 'UN Member State' : 'UN Observer State') as
        | 'UN Member State'
        | 'UN Observer State',
      latlng: c.latlng as [number, number],
      area: c.area,
      currencies,
      languages,
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

export const REGIONS: Region[] = ['All', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];

export function getCountriesByRegion(region: Region): CountryData[] {
  if (region === 'All') return COUNTRIES_DATA;
  return COUNTRIES_DATA.filter((c) => c.region === region);
}
