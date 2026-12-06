import React, { useMemo, useState } from 'react';
import {
  Search,
  Globe,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  X,
  Compass,
  Coins,
  Languages,
  Eye,
  EyeOff,
} from 'lucide-react';
import { COUNTRIES_DATA, REGIONS } from '../data/countriesData';
import type { CountryData, CountryMastery, Region } from '../types/geography';
import { CountryFlag } from './CountryFlag';

interface AtlasExplorerProps {
  masteryMap: Record<string, CountryMastery>;
  onStartRegionQuiz: (region: Region) => void;
}

export const AtlasExplorer: React.FC<AtlasExplorerProps> = ({
  masteryMap,
  onStartRegionQuiz,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<Region>('All');
  const [masteryFilter, setMasteryFilter] = useState<'all' | 'mastered' | 'needs-review' | 'unseen'>('all');
  const [hideCapitals, setHideCapitals] = useState(false);
  const [hideCountryNames, setHideCountryNames] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [selectedCountry, setSelectedCountry] = useState<CountryData | null>(null);

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return COUNTRIES_DATA.filter((country) => {
      if (selectedRegion !== 'All' && country.region !== selectedRegion) {
        return false;
      }

      if (masteryFilter !== 'all') {
        const m = masteryMap[country.cca2];
        const isMastered = m && m.streak >= 2 && m.correctCount > m.incorrectCount;
        const needsReview = m && (m.incorrectCount > 0 && m.streak < 2);
        const isUnseen = !m;

        if (masteryFilter === 'mastered' && !isMastered) return false;
        if (masteryFilter === 'needs-review' && !needsReview) return false;
        if (masteryFilter === 'unseen' && !isUnseen) return false;
      }

      if (!q) return true;

      return (
        country.name.toLowerCase().includes(q) ||
        country.capital.toLowerCase().includes(q) ||
        country.subregion.toLowerCase().includes(q) ||
        country.cca2.toLowerCase() === q ||
        country.cca3.toLowerCase() === q ||
        country.acceptedCapitals.some((cap) => cap.toLowerCase().includes(q)) ||
        country.altCountryNames.some((alt) => alt.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedRegion, masteryFilter, masteryMap]);

  const toggleCardReveal = (cca2: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRevealedCards((prev) => ({ ...prev, [cca2]: !prev[cca2] }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2.5">
              <Globe className="w-6 h-6 text-indigo-400" />
              World Atlas & Study Deck
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Explore all 195 UN sovereign states, official SVG flags, and capitals. Use study toggles below to self-test.
            </p>
          </div>

          <button
            onClick={() => onStartRegionQuiz(selectedRegion)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition shadow-md shadow-indigo-950/50 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            Quiz {selectedRegion === 'All' ? 'All 195 Countries' : `${selectedRegion} (${filteredCountries.length})`}
          </button>
        </div>

        {/* Search & Self-Study Mask Toggles */}
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by country, capital, subregion, or ISO code (e.g. 'Sucre', 'Oceania', 'CH')..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Flashcard Self-Test Mask Toggles */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setHideCapitals((v) => !v);
                setRevealedCards({});
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                hideCapitals
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                  : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {hideCapitals ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {hideCapitals ? 'Capitals Hidden (Click card to peek)' : 'Hide Capitals'}
            </button>

            <button
              onClick={() => {
                setHideCountryNames((v) => !v);
                setRevealedCards({});
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                hideCountryNames
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                  : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {hideCountryNames ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {hideCountryNames ? 'Countries Hidden (Flag Study)' : 'Hide Country Names'}
            </button>
          </div>
        </div>

        {/* Region Tabs & Mastery Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
          <div className="flex flex-wrap gap-1.5">
            {REGIONS.map((region) => {
              const count =
                region === 'All'
                  ? COUNTRIES_DATA.length
                  : COUNTRIES_DATA.filter((c) => c.region === region).length;
              const active = selectedRegion === region;
              return (
                <button
                  key={region}
                  onClick={() => setSelectedRegion(region)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  {region} <span className="opacity-70 ml-0.5">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            {(['all', 'mastered', 'needs-review', 'unseen'] as const).map((filter) => {
              const labels = {
                all: 'All Status',
                mastered: 'Mastered',
                'needs-review': 'Needs Practice',
                unseen: 'Unpracticed',
              };
              return (
                <button
                  key={filter}
                  onClick={() => setMasteryFilter(filter)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                    masteryFilter === filter
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {labels[filter]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-slate-400 px-1">
        <span>
          Showing <strong className="text-slate-200">{filteredCountries.length}</strong> countries
        </span>
        {(hideCapitals || hideCountryNames) && (
          <span className="text-amber-400">
            Self-test mode active — click any card to reveal hidden info
          </span>
        )}
      </div>

      {/* Countries Grid */}
      {filteredCountries.length === 0 ? (
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-12 text-center">
          <Globe className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-300 font-medium">No matching countries found</p>
          <p className="text-slate-500 text-sm mt-1">
            Try clearing your search filter or switching regions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredCountries.map((country) => {
            const mastery = masteryMap[country.cca2];
            const isMastered =
              mastery && mastery.streak >= 2 && mastery.correctCount > mastery.incorrectCount;
            const needsReview = mastery && mastery.incorrectCount > 0 && mastery.streak < 2;
            const isRevealed = Boolean(revealedCards[country.cca2]);
            const shouldMaskName = hideCountryNames && !isRevealed;
            const shouldMaskCapital = hideCapitals && !isRevealed;

            return (
              <div
                key={country.cca2}
                onClick={(e) => {
                  if (hideCapitals || hideCountryNames) {
                    toggleCardReveal(country.cca2, e);
                  } else {
                    setSelectedCountry(country);
                  }
                }}
                className="group bg-slate-900/70 hover:bg-slate-900 border border-slate-800/90 hover:border-indigo-500/50 rounded-2xl p-4 transition-all duration-150 flex flex-col justify-between cursor-pointer shadow-sm hover:shadow-md"
              >
                <div>
                  {/* Top Row: Flag + Region/Status Badge */}
                  <div className="flex items-start justify-between gap-3 mb-3.5">
                    <CountryFlag cca2={country.cca2} countryName={country.name} size="md" />
                    <div className="flex flex-col items-end gap-1">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800/90 text-slate-300 text-[11px] font-medium">
                        {country.subregion}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-500">
                          {country.cca2} / {country.cca3}
                        </span>
                        {isMastered && (
                          <span title="Mastered">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          </span>
                        )}
                        {needsReview && (
                          <span title="Needs Practice">
                            <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Country Name */}
                  <div className="mb-2">
                    {shouldMaskName ? (
                      <div className="h-6 w-36 bg-slate-800/90 rounded-md animate-pulse flex items-center px-2.5 text-xs text-slate-400">
                        Click to reveal country
                      </div>
                    ) : (
                      <h3 className="font-semibold text-base text-white group-hover:text-indigo-300 transition leading-snug">
                        {country.name}
                      </h3>
                    )}
                  </div>

                  {/* Capital City */}
                  <div className="flex items-start gap-1.5 text-sm">
                    <MapPin className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    {shouldMaskCapital ? (
                      <span className="px-2 py-0.5 bg-slate-800/90 rounded text-xs text-slate-400">
                        Click to reveal capital
                      </span>
                    ) : (
                      <div>
                        <span className="text-slate-200 font-medium">{country.capital}</span>
                        {country.capitalNote && (
                          <p className="text-[11px] text-slate-400 mt-0.5 leading-tight">
                            {country.capitalNote}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer details button when in mask mode */}
                <div className="mt-3 pt-2.5 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{country.region}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCountry(country);
                    }}
                    className="text-indigo-400 hover:text-indigo-300 font-medium cursor-pointer"
                  >
                    Fact Sheet →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detailed Country Fact Sheet Modal */}
      {selectedCountry && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedCountry(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <CountryFlag
                  cca2={selectedCountry.cca2}
                  countryName={selectedCountry.name}
                  size="lg"
                />
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 mb-1.5">
                    {selectedCountry.statusLabel}
                  </span>
                  <h3 className="text-xl font-bold text-white">{selectedCountry.name}</h3>
                  <p className="text-xs text-slate-400">{selectedCountry.officialName}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCountry(null)}
                className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                  Capital City
                </div>
                <div className="font-semibold text-white">{selectedCountry.capital}</div>
                {selectedCountry.capitalNote && (
                  <div className="text-xs text-slate-400 mt-1">{selectedCountry.capitalNote}</div>
                )}
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <Compass className="w-3.5 h-3.5 text-cyan-400" />
                  Region & Subregion
                </div>
                <div className="font-semibold text-white">{selectedCountry.region}</div>
                <div className="text-xs text-slate-400 mt-0.5">{selectedCountry.subregion}</div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <Languages className="w-3.5 h-3.5 text-emerald-400" />
                  Official Languages
                </div>
                <div className="font-medium text-slate-200 text-xs leading-relaxed">
                  {selectedCountry.languages.length > 0
                    ? selectedCountry.languages.join(', ')
                    : 'N/A'}
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  Currencies
                </div>
                <div className="font-medium text-slate-200 text-xs leading-relaxed">
                  {selectedCountry.currencies.length > 0
                    ? selectedCountry.currencies.join(', ')
                    : 'N/A'}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
              <span>
                ISO Codes: <strong className="text-slate-200">{selectedCountry.cca2}</strong> /{' '}
                <strong className="text-slate-200">{selectedCountry.cca3}</strong>
              </span>
              <span>
                Area:{' '}
                <strong className="text-slate-200">
                  {selectedCountry.area.toLocaleString()} km²
                </strong>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
