import React, { useMemo, useState } from 'react';
import {
  Search,
  Coins,
  Languages,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';
import { REGIONS } from '../data/countriesData';
import { CURRENCIES_LANGUAGES_DATA } from '../data/currenciesData';
import type { CountryMastery, Region } from '../types/geography';
import { CountryFlag } from './CountryFlag';

interface CurrenciesExplorerProps {
  masteryMap: Record<string, CountryMastery>;
  onStartRegionQuiz: (region: Region) => void;
}

export const CurrenciesExplorer: React.FC<CurrenciesExplorerProps> = ({
  masteryMap,
  onStartRegionQuiz,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<Region>('All');
  const [hideCurrencies, setHideCurrencies] = useState(false);
  const [hideLanguages, setHideLanguages] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CURRENCIES_LANGUAGES_DATA.filter((item) => {
      if (selectedRegion !== 'All' && item.region !== selectedRegion) {
        return false;
      }

      if (!q) return true;

      return (
        item.countryName.toLowerCase().includes(q) ||
        item.currencyName.toLowerCase().includes(q) ||
        item.currencyCode.toLowerCase().includes(q) ||
        item.currencySymbol.toLowerCase().includes(q) ||
        item.primaryLanguage.toLowerCase().includes(q) ||
        item.languages.some((l) => l.toLowerCase().includes(q)) ||
        item.subregion.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedRegion]);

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
              <Coins className="w-6 h-6 text-amber-400" />
              World Currencies & Official Languages Deck
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Explore all 195 sovereign countries’ official currencies, ISO 4217 codes, symbols, and national languages.
            </p>
          </div>

          <button
            onClick={() => onStartRegionQuiz(selectedRegion)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-medium text-sm transition shadow-md shadow-amber-950/50 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            Quiz {selectedRegion === 'All' ? 'All 195 Currencies & Languages' : `${selectedRegion} (${filteredItems.length})`}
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
              placeholder="Search by country, currency (e.g. 'Franc', 'Dinar', 'PLN', '¥'), or language (e.g. 'Swahili', 'Arabic')..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 transition"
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

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setHideCurrencies((v) => !v);
                setRevealedCards({});
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                hideCurrencies
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                  : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {hideCurrencies ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {hideCurrencies ? 'Currencies Hidden (Click to peek)' : 'Hide Currencies'}
            </button>

            <button
              onClick={() => {
                setHideLanguages((v) => !v);
                setRevealedCards({});
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                hideLanguages
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                  : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {hideLanguages ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {hideLanguages ? 'Languages Hidden (Click to peek)' : 'Hide Languages'}
            </button>
          </div>
        </div>

        {/* Region Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-800/80">
          {REGIONS.map((region) => {
            const count =
              region === 'All'
                ? CURRENCIES_LANGUAGES_DATA.length
                : CURRENCIES_LANGUAGES_DATA.filter((c) => c.region === region).length;
            const active = selectedRegion === region;
            return (
              <button
                key={region}
                onClick={() => setSelectedRegion(region)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                {region} <span className="opacity-70 ml-0.5">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredItems.map((item) => {
          const mastery = masteryMap[`currency_${item.cca2}`];
          const isMastered =
            mastery && mastery.streak >= 2 && mastery.correctCount > mastery.incorrectCount;
          const needsReview = mastery && mastery.incorrectCount > 0 && mastery.streak < 2;
          const isRevealed = Boolean(revealedCards[item.cca2]);
          const shouldMaskCurrency = hideCurrencies && !isRevealed;
          const shouldMaskLanguage = hideLanguages && !isRevealed;

          return (
            <div
              key={item.cca2}
              onClick={(e) => {
                if (hideCurrencies || hideLanguages) {
                  toggleCardReveal(item.cca2, e);
                }
              }}
              className="group bg-slate-900/70 hover:bg-slate-900 border border-slate-800/90 hover:border-amber-500/50 rounded-2xl p-4 transition-all duration-150 flex flex-col justify-between cursor-pointer shadow-sm hover:shadow-md space-y-3"
            >
              <div className="space-y-3">
                {/* Top Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <CountryFlag cca2={item.cca2} countryName={item.countryName} size="sm" />
                    <div>
                      <h3 className="font-bold text-sm text-white group-hover:text-amber-300 transition leading-snug">
                        {item.countryName}
                      </h3>
                      <span className="text-[11px] text-slate-400">{item.subregion}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {isMastered && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                    {needsReview && <AlertCircle className="w-4 h-4 text-amber-400" />}
                  </div>
                </div>

                {/* Currency Box */}
                <div className="bg-slate-950/75 border border-slate-800/80 rounded-xl p-3 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Coins className="w-3.5 h-3.5 text-amber-400" />
                      Official Currency
                    </span>
                    {!shouldMaskCurrency && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono font-bold text-[10px]">
                        {item.currencyCode} ({item.currencySymbol})
                      </span>
                    )}
                  </div>

                  {shouldMaskCurrency ? (
                    <div className="text-xs text-amber-300/80 py-1">
                      Click card to reveal currency
                    </div>
                  ) : (
                    <div className="font-semibold text-white text-sm">{item.currencyName}</div>
                  )}
                </div>

                {/* Language Box */}
                <div className="bg-slate-950/75 border border-slate-800/80 rounded-xl p-3 space-y-1">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Languages className="w-3.5 h-3.5 text-emerald-400" />
                    Official / National Languages
                  </div>

                  {shouldMaskLanguage ? (
                    <div className="text-xs text-amber-300/80 py-1">
                      Click card to reveal languages
                    </div>
                  ) : (
                    <div className="font-medium text-slate-200 text-xs leading-relaxed">
                      {item.languages.join(', ')}
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-500">
                <span>Capital: {item.capital}</span>
                <span>{item.region}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
