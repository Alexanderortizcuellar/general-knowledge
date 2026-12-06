import React, { useMemo, useState } from 'react';
import {
  Search,
  Sun,
  Palmtree,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  X,
  MapPin,
  Maximize2,
  Eye,
  EyeOff,
  ArrowUpDown,
} from 'lucide-react';
import { REGIONS } from '../data/countriesData';
import { DESERTS_ISLANDS_DATA } from '../data/desertsIslandsData';
import type { DesertIslandData, LandformKind } from '../types/desertsIslands';
import type { CountryMastery, Region } from '../types/geography';
import { CountryFlag } from './CountryFlag';

interface DesertsIslandsExplorerProps {
  masteryMap: Record<string, CountryMastery>;
  onStartRegionQuiz: (region: Region) => void;
}

export const DesertsIslandsExplorer: React.FC<DesertsIslandsExplorerProps> = ({
  masteryMap,
  onStartRegionQuiz,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<Region>('All');
  const [kindFilter, setKindFilter] = useState<'All' | LandformKind>('All');
  const [sortBy, setSortBy] = useState<'area' | 'name'>('area');
  const [hideDetails, setHideDetails] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [selectedItem, setSelectedItem] = useState<DesertIslandData | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = DESERTS_ISLANDS_DATA.filter((item) => {
      if (selectedRegion !== 'All' && item.region !== selectedRegion) {
        return false;
      }

      if (kindFilter !== 'All' && item.kind !== kindFilter) {
        return false;
      }

      if (!q) return true;

      return (
        item.name.toLowerCase().includes(q) ||
        item.subtype.toLowerCase().includes(q) ||
        item.keyFeature.toLowerCase().includes(q) ||
        item.subregion.toLowerCase().includes(q) ||
        item.countries.some((c) => c.toLowerCase().includes(q)) ||
        item.notableFact.toLowerCase().includes(q)
      );
    });

    return filtered.sort((a, b) =>
      sortBy === 'area' ? b.areaKm2 - a.areaKm2 : a.name.localeCompare(b.name)
    );
  }, [searchQuery, selectedRegion, kindFilter, sortBy]);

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
              <Sun className="w-6 h-6 text-orange-400" />
              Major World Deserts & Islands Deck
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Explore {DESERTS_ISLANDS_DATA.length} major global deserts and islands—their surface areas, climatic subtypes, host countries, and records.
            </p>
          </div>

          <button
            onClick={() => onStartRegionQuiz(selectedRegion)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-medium text-sm transition shadow-md shadow-orange-950/50 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            Quiz {selectedRegion === 'All' ? `All ${DESERTS_ISLANDS_DATA.length} Deserts & Islands` : `${selectedRegion} (${filteredItems.length})`}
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
              placeholder="Search by desert, island, country (e.g. 'Atacama', 'Borneo', 'Madagascar', 'Saguaro')..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-orange-500 transition"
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
              onClick={() => setSortBy((s) => (s === 'area' ? 'name' : 'area'))}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700 transition cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-orange-400" />
              Sort: {sortBy === 'area' ? 'Largest Area First (km²)' : 'Alphabetical (A–Z)'}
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
              {hideDetails ? 'Countries & Features Hidden (Click to peek)' : 'Self-Test Mode (Hide Details)'}
            </button>
          </div>
        </div>

        {/* Region Tabs & Desert/Island Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
          <div className="flex flex-wrap gap-1.5">
            {REGIONS.map((region) => {
              const count =
                region === 'All'
                  ? DESERTS_ISLANDS_DATA.length
                  : DESERTS_ISLANDS_DATA.filter((d) => d.region === region).length;
              const active = selectedRegion === region;
              return (
                <button
                  key={region}
                  onClick={() => setSelectedRegion(region)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-orange-600 text-white shadow-sm'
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
                { id: 'All', label: 'All (38)' },
                { id: 'Desert', label: 'Deserts (18)' },
                { id: 'Island', label: 'Islands (20)' },
              ] as const
            ).map((k) => (
              <button
                key={k.id}
                onClick={() => setKindFilter(k.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  kindFilter === k.id
                    ? 'bg-slate-800 text-orange-300 border border-orange-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => {
          const mastery = masteryMap[`landform_${item.id}`];
          const isMastered =
            mastery && mastery.streak >= 2 && mastery.correctCount > mastery.incorrectCount;
          const needsReview = mastery && mastery.incorrectCount > 0 && mastery.streak < 2;
          const isRevealed = Boolean(revealedCards[item.id]);
          const shouldMask = hideDetails && !isRevealed;

          return (
            <div
              key={item.id}
              onClick={(e) => {
                if (hideDetails) {
                  toggleCardReveal(item.id, e);
                } else {
                  setSelectedItem(item);
                }
              }}
              className="group bg-slate-900/70 hover:bg-slate-900 border border-slate-800/90 hover:border-orange-500/50 rounded-2xl p-5 transition-all duration-150 flex flex-col justify-between cursor-pointer shadow-sm hover:shadow-md space-y-4"
            >
              <div className="space-y-3">
                {/* Top Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg text-white group-hover:text-orange-300 transition leading-snug">
                        {item.name}
                      </h3>
                      {isMastered && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      {needsReview && <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />}
                    </div>
                    <span className="text-xs text-slate-400">
                      {item.region} • {item.subregion}
                    </span>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 flex items-center gap-1 border ${
                      item.kind === 'Desert'
                        ? 'bg-orange-500/10 border-orange-500/30 text-orange-300'
                        : 'bg-teal-500/10 border-teal-500/30 text-teal-300'
                    }`}
                  >
                    {item.kind === 'Desert' ? (
                      <Sun className="w-3 h-3" />
                    ) : (
                      <Palmtree className="w-3 h-3" />
                    )}
                    {item.kind}
                  </span>
                </div>

                {shouldMask ? (
                  <div className="py-6 px-4 rounded-xl bg-slate-950/80 border border-slate-800 text-center text-xs text-amber-300/90">
                    Click card to reveal area, key feature & countries
                  </div>
                ) : (
                  <>
                    {/* Key Feature & Area */}
                    <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 space-y-2 text-xs">
                      <div className="flex items-start gap-2">
                        <Maximize2 className="w-3.5 h-3.5 text-orange-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-400">Area & Type: </span>
                          <span className="text-white font-semibold">
                            {item.areaKm2.toLocaleString()} km² • {item.subtype}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-400">Signature Feature: </span>
                          <span className="text-slate-200 font-medium">{item.keyFeature}</span>
                        </div>
                      </div>
                    </div>

                    {/* Countries with miniature SVG Flags */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-slate-400">
                        Countries ({item.countries.length}):
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.countries.slice(0, 5).map((countryName, idx) => {
                          const cca2 = item.countryCca2s[idx];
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
                        {item.countries.length > 5 && (
                          <span className="text-[11px] text-slate-400 px-1.5">
                            +{item.countries.length - 5} more
                          </span>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="pt-2.5 border-t border-slate-800/70 flex items-center justify-between text-[11px] text-slate-500">
                <span>Primary: {item.primaryCountry}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedItem(item);
                  }}
                  className="text-orange-400 hover:text-orange-300 font-medium cursor-pointer"
                >
                  Full Profile →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <CountryFlag
                  cca2={selectedItem.primaryCountryCca2}
                  countryName={selectedItem.primaryCountry}
                  size="md"
                />
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-orange-500/15 text-orange-300 border border-orange-500/30 mb-1">
                    {selectedItem.kind} • {selectedItem.subtype}
                  </span>
                  <h3 className="text-2xl font-bold text-white">{selectedItem.name}</h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
              {selectedItem.notableFact}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <Maximize2 className="w-3.5 h-3.5 text-orange-400" />
                  Surface Area
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedItem.areaKm2.toLocaleString()} km² ({selectedItem.region})
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  Signature Feature
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedItem.keyFeature}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">
                Countries ({selectedItem.countries.length}):
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedItem.countries.map((cName, idx) => {
                  const cca2 = selectedItem.countryCca2s[idx];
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
