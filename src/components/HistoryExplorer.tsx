import React, { useMemo, useState } from 'react';
import {
  Search,
  Landmark,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  X,
  Crown,
  MapPin,
  Clock,
  Eye,
  EyeOff,
  ArrowUpDown,
} from 'lucide-react';
import { REGIONS } from '../data/countriesData';
import { CIVILIZATIONS_DATA } from '../data/historyData';
import type { CountryMastery, Region } from '../types/geography';
import type { CivilizationData, HistoricalEra } from '../types/history';
import { CountryFlag } from './CountryFlag';

interface HistoryExplorerProps {
  masteryMap: Record<string, CountryMastery>;
  onStartRegionQuiz: (region: Region) => void;
}

export const HistoryExplorer: React.FC<HistoryExplorerProps> = ({
  masteryMap,
  onStartRegionQuiz,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<Region>('All');
  const [eraFilter, setEraFilter] = useState<'all' | HistoricalEra>('all');
  const [sortBy, setSortBy] = useState<'chronological' | 'name'>('chronological');
  const [hideDetails, setHideDetails] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [selectedCiv, setSelectedCiv] = useState<CivilizationData | null>(null);

  const filteredCivs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = CIVILIZATIONS_DATA.filter((civ) => {
      if (selectedRegion !== 'All' && civ.region !== selectedRegion) {
        return false;
      }

      if (eraFilter !== 'all' && civ.era !== eraFilter) {
        return false;
      }

      if (!q) return true;

      return (
        civ.name.toLowerCase().includes(q) ||
        civ.capital.toLowerCase().includes(q) ||
        civ.notableRulers.toLowerCase().includes(q) ||
        civ.subregion.toLowerCase().includes(q) ||
        civ.modernCountries.some((c) => c.toLowerCase().includes(q)) ||
        civ.notableFact.toLowerCase().includes(q)
      );
    });

    return filtered.sort((a, b) =>
      sortBy === 'chronological' ? a.startYear - b.startYear : a.name.localeCompare(b.name)
    );
  }, [searchQuery, selectedRegion, eraFilter, sortBy]);

  const toggleCardReveal = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRevealedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2.5">
              <Landmark className="w-6 h-6 text-rose-400" />
              Historical Civilizations & World Empires Deck
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Explore {CIVILIZATIONS_DATA.length} major ancient, classical, medieval, and early modern empires—their royal capitals, iconic rulers, dates, and world-shaping monuments.
            </p>
          </div>

          <button
            onClick={() => onStartRegionQuiz(selectedRegion)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-medium text-sm transition shadow-md shadow-rose-950/50 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            Quiz {selectedRegion === 'All' ? `All ${CIVILIZATIONS_DATA.length} Civilizations` : `${selectedRegion} (${filteredCivs.length})`}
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
              placeholder="Search by empire, capital (e.g. 'Persepolis', 'Cusco'), ruler (e.g. 'Mansa Musa', 'Ashoka'), or monument..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500 transition"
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
              onClick={() => setSortBy((s) => (s === 'chronological' ? 'name' : 'chronological'))}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700 transition cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-rose-400" />
              Sort: {sortBy === 'chronological' ? 'Chronological (Oldest First)' : 'Alphabetical (A–Z)'}
            </button>

            <button
              onClick={() => {
                setHideDetails((v) => !v);
                setRevealedCards({});
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                hideDetails
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                  : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {hideDetails ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {hideDetails ? 'Capitals & Rulers Hidden (Click to peek)' : 'Self-Test Mode (Hide Details)'}
            </button>
          </div>
        </div>

        {/* Region Tabs & Era Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
          <div className="flex flex-wrap gap-1.5">
            {REGIONS.map((region) => {
              const count =
                region === 'All'
                  ? CIVILIZATIONS_DATA.length
                  : CIVILIZATIONS_DATA.filter((c) => c.region === region).length;
              const active = selectedRegion === region;
              return (
                <button
                  key={region}
                  onClick={() => setSelectedRegion(region)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  {region} <span className="opacity-70 ml-0.5">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Eras' },
                { id: 'Ancient', label: 'Ancient' },
                { id: 'Classical', label: 'Classical' },
                { id: 'Medieval & Post-Classical', label: 'Medieval / Post-Classical' },
                { id: 'Early Modern', label: 'Early Modern' },
              ] as const
            ).map((e) => (
              <button
                key={e.id}
                onClick={() => setEraFilter(e.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  eraFilter === e.id
                    ? 'bg-slate-800 text-rose-300 border border-rose-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {e.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCivs.map((civ) => {
          const mastery = masteryMap[`history_${civ.id}`];
          const isMastered =
            mastery && mastery.streak >= 2 && mastery.correctCount > mastery.incorrectCount;
          const needsReview = mastery && mastery.incorrectCount > 0 && mastery.streak < 2;
          const isRevealed = Boolean(revealedCards[civ.id]);
          const shouldMask = hideDetails && !isRevealed;

          return (
            <div
              key={civ.id}
              onClick={(e) => {
                if (hideDetails) {
                  toggleCardReveal(civ.id, e);
                } else {
                  setSelectedCiv(civ);
                }
              }}
              className="group bg-slate-900/70 hover:bg-slate-900 border border-slate-800/90 hover:border-rose-500/50 rounded-2xl p-5 transition-all duration-150 flex flex-col justify-between cursor-pointer shadow-sm hover:shadow-md space-y-4"
            >
              <div className="space-y-3">
                {/* Top Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg text-white group-hover:text-rose-300 transition leading-snug">
                        {civ.name}
                      </h3>
                      {isMastered && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      {needsReview && <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />}
                    </div>
                    <span className="text-xs text-slate-400">
                      {civ.region} • {civ.subregion}
                    </span>
                  </div>

                  <span className="px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] font-semibold shrink-0 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {civ.periodLabel.split('(')[0].trim()}
                  </span>
                </div>

                {shouldMask ? (
                  <div className="py-6 px-4 rounded-xl bg-slate-950/80 border border-slate-800 text-center text-xs text-amber-300/90">
                    Click card to reveal royal capital, notable rulers & historical legacy
                  </div>
                ) : (
                  <>
                    {/* Capital & Rulers */}
                    <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 space-y-2 text-xs">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-400">Royal Capital(s): </span>
                          <span className="text-white font-semibold">{civ.capital}</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-400">Notable Rulers: </span>
                          <span className="text-slate-200 font-medium">{civ.notableRulers}</span>
                        </div>
                      </div>
                    </div>

                    {/* Modern Countries with miniature SVG Flags */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-slate-400">
                        Modern Heartland & Territory:
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {civ.modernCountries.slice(0, 5).map((countryName, idx) => {
                          const cca2 = civ.countryCca2s[idx];
                          return (
                            <span
                              key={countryName}
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-800/90 text-slate-200 text-[11px]"
                            >
                              {cca2 && (
                                <span
                                  className={`fi fi-${cca2.toLowerCase()} rounded-xs`}
                                  style={{ width: '14px', height: '10px' }}
                                />
                              )}
                              {countryName}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="pt-2.5 border-t border-slate-800/70 flex items-center justify-between text-[11px] text-slate-500">
                <span>Era: {civ.era}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCiv(civ);
                  }}
                  className="text-rose-400 hover:text-rose-300 font-medium cursor-pointer"
                >
                  Historical Profile →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Civilization Detail Modal */}
      {selectedCiv && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedCiv(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <CountryFlag
                  cca2={selectedCiv.primaryCountryCca2}
                  countryName={selectedCiv.primaryCountry}
                  size="md"
                />
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-rose-500/15 text-rose-300 border border-rose-500/30 mb-1">
                    {selectedCiv.era} • {selectedCiv.periodLabel}
                  </span>
                  <h3 className="text-2xl font-bold text-white">{selectedCiv.name}</h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedCiv(null)}
                className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
              {selectedCiv.notableFact}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-rose-400" />
                  Historical Capital(s)
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedCiv.capital}
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  Iconic Rulers & Figures
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedCiv.notableRulers}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">
                Modern Countries Encompassed ({selectedCiv.modernCountries.length}):
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedCiv.modernCountries.map((cName, idx) => {
                  const cca2 = selectedCiv.countryCca2s[idx];
                  return (
                    <span
                      key={cName}
                      className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200"
                    >
                      {cca2 && (
                        <span
                          className={`fi fi-${cca2.toLowerCase()} rounded-xs`}
                          style={{ width: '16px', height: '12px' }}
                        />
                      )}
                      {cName}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
