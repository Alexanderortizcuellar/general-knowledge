import React, { useMemo, useState } from 'react';
import {
  Search,
  Compass,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  X,
  Anchor,
  Navigation,
  MapPin,
  Eye,
  EyeOff,
} from 'lucide-react';
import { REGIONS } from '../data/countriesData';
import { MARITIME_DATA } from '../data/maritimeData';
import type { CountryMastery, Region } from '../types/geography';
import type { MaritimeCategory, MaritimeData } from '../types/maritime';
import { CountryFlag } from './CountryFlag';

interface MaritimeExplorerProps {
  masteryMap: Record<string, CountryMastery>;
  onStartRegionQuiz: (region: Region) => void;
}

export const MaritimeExplorer: React.FC<MaritimeExplorerProps> = ({
  masteryMap,
  onStartRegionQuiz,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<Region>('All');
  const [categoryFilter, setCategoryFilter] = useState<'all' | MaritimeCategory>('all');
  const [hideDetails, setHideDetails] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [selectedItem, setSelectedItem] = useState<MaritimeData | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MARITIME_DATA.filter((m) => {
      if (selectedRegion !== 'All' && m.region !== selectedRegion) {
        return false;
      }

      if (categoryFilter !== 'all' && m.category !== categoryFilter) {
        return false;
      }

      if (!q) return true;

      return (
        m.name.toLowerCase().includes(q) ||
        m.connectsWaters.toLowerCase().includes(q) ||
        m.separatesLandmasses.toLowerCase().includes(q) ||
        m.subregion.toLowerCase().includes(q) ||
        m.countries.some((c) => c.toLowerCase().includes(q)) ||
        m.altNames.some((a) => a.toLowerCase().includes(q)) ||
        m.notableFact.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedRegion, categoryFilter]);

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
              <Compass className="w-6 h-6 text-blue-400" />
              Straits, Canals & Marginal Seas Deck
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Master {MARITIME_DATA.length} strategic maritime chokepoints, artificial ship canals, and marginal seas—what waters they connect and what landmasses they divide.
            </p>
          </div>

          <button
            onClick={() => onStartRegionQuiz(selectedRegion)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm transition shadow-md shadow-blue-950/50 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            Quiz {selectedRegion === 'All' ? `All ${MARITIME_DATA.length} Waterways` : `${selectedRegion} (${filteredItems.length})`}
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
              placeholder="Search by strait, canal, sea, connected water body, or bordering country..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition"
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

          <button
            onClick={() => {
              setHideDetails((v) => !v);
              setRevealedCards({});
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border transition cursor-pointer shrink-0 ${
              hideDetails
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            {hideDetails ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {hideDetails ? 'Waters & Lands Hidden (Click to peek)' : 'Self-Test Mode (Hide Details)'}
          </button>
        </div>

        {/* Region Tabs & Category Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
          <div className="flex flex-wrap gap-1.5">
            {REGIONS.map((region) => {
              const count =
                region === 'All'
                  ? MARITIME_DATA.length
                  : MARITIME_DATA.filter((m) => m.region === region).length;
              const active = selectedRegion === region;
              return (
                <button
                  key={region}
                  onClick={() => setSelectedRegion(region)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white shadow-sm'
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
                { id: 'all', label: 'All Types (40)' },
                { id: 'Strait', label: 'Straits (25)' },
                { id: 'Canal', label: 'Canals (5)' },
                { id: 'Marginal Sea & Gulf', label: 'Marginal Seas (10)' },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                onClick={() => setCategoryFilter(c.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  categoryFilter === c.id
                    ? 'bg-slate-800 text-blue-300 border border-blue-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => {
          const mastery = masteryMap[`maritime_${item.id}`];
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
              className="group bg-slate-900/70 hover:bg-slate-900 border border-slate-800/90 hover:border-blue-500/50 rounded-2xl p-5 transition-all duration-150 flex flex-col justify-between cursor-pointer shadow-sm hover:shadow-md space-y-4"
            >
              <div className="space-y-3">
                {/* Top Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg text-white group-hover:text-blue-300 transition leading-snug">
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
                      item.category === 'Strait'
                        ? 'bg-blue-500/10 border-blue-500/30 text-blue-300'
                        : item.category === 'Canal'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                        : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
                    }`}
                  >
                    <Anchor className="w-3 h-3" />
                    {item.category === 'Marginal Sea & Gulf' ? 'Sea / Gulf' : item.category}
                  </span>
                </div>

                {shouldMask ? (
                  <div className="py-6 px-4 rounded-xl bg-slate-950/80 border border-slate-800 text-center text-xs text-amber-300/90">
                    Click card to reveal connected waters, divided landmasses & countries
                  </div>
                ) : (
                  <>
                    {/* Connected Waters & Separated Landmasses */}
                    <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 space-y-2 text-xs">
                      <div className="flex items-start gap-2">
                        <Navigation className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-400">Connects: </span>
                          <span className="text-white font-semibold">{item.connectsWaters}</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-400">Separates / Borders: </span>
                          <span className="text-slate-200 font-medium">
                            {item.separatesLandmasses}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Countries with miniature SVG Flags */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-slate-400">
                        Bordering Nations ({item.countries.length}):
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
                  className="text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
                >
                  Chokepoint Fact Sheet →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Maritime Detail Modal */}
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
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-blue-500/15 text-blue-300 border border-blue-500/30 mb-1">
                    {selectedItem.category} • {selectedItem.region}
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
                  <Navigation className="w-3.5 h-3.5 text-blue-400" />
                  Connects Bodies of Water
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedItem.connectsWaters}
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  Separates / Divides Landmasses
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedItem.separatesLandmasses}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">
                Bordering & Controlling Countries ({selectedItem.countries.length}):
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
