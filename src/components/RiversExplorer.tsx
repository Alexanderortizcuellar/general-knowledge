import React, { useMemo, useState } from 'react';
import {
  Search,
  Waves,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  X,
  Compass,
  Ruler,
  Navigation,
  Eye,
  EyeOff,
  ArrowUpDown,
} from 'lucide-react';
import { REGIONS } from '../data/countriesData';
import { RIVERS_DATA } from '../data/riversData';
import type { CountryMastery, Region } from '../types/geography';
import type { RiverData } from '../types/rivers';
import { CountryFlag } from './CountryFlag';

interface RiversExplorerProps {
  masteryMap: Record<string, CountryMastery>;
  onStartRegionQuiz: (region: Region) => void;
}

export const RiversExplorer: React.FC<RiversExplorerProps> = ({
  masteryMap,
  onStartRegionQuiz,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<Region>('All');
  const [sortBy, setSortBy] = useState<'length' | 'name'>('length');
  const [hideDetails, setHideDetails] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [selectedRiver, setSelectedRiver] = useState<RiverData | null>(null);

  const filteredRivers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = RIVERS_DATA.filter((river) => {
      if (selectedRegion !== 'All' && river.region !== selectedRegion) {
        return false;
      }

      if (!q) return true;

      return (
        river.name.toLowerCase().includes(q) ||
        river.mouth.toLowerCase().includes(q) ||
        river.source.toLowerCase().includes(q) ||
        river.subregion.toLowerCase().includes(q) ||
        river.countries.some((c) => c.toLowerCase().includes(q)) ||
        river.majorCities.some((city) => city.toLowerCase().includes(q)) ||
        river.notableFact.toLowerCase().includes(q)
      );
    });

    return filtered.sort((a, b) =>
      sortBy === 'length' ? b.lengthKm - a.lengthKm : a.name.localeCompare(b.name)
    );
  }, [searchQuery, selectedRegion, sortBy]);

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
              <Waves className="w-6 h-6 text-cyan-400" />
              World Rivers Encyclopedia & Study Deck
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Explore {RIVERS_DATA.length} major global rivers, their lengths, headwater sources, outflow seas, riparian countries, and cities.
            </p>
          </div>

          <button
            onClick={() => onStartRegionQuiz(selectedRegion)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-sm transition shadow-md shadow-cyan-950/50 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            Quiz {selectedRegion === 'All' ? `All ${RIVERS_DATA.length} Rivers` : `${selectedRegion} Rivers (${filteredRivers.length})`}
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
              placeholder="Search by river name, country, city (e.g. 'Vienna', 'Cairo'), or outflow sea (e.g. 'Black Sea')..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 transition"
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
              onClick={() => setSortBy((s) => (s === 'length' ? 'name' : 'length'))}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700 transition cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
              Sort: {sortBy === 'length' ? 'Longest First (km)' : 'Alphabetical (A–Z)'}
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
              {hideDetails ? 'Mouth & Countries Hidden (Click to peek)' : 'Self-Test Mode (Hide Details)'}
            </button>
          </div>
        </div>

        {/* Region Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-800/80">
          {REGIONS.map((region) => {
            const count =
              region === 'All'
                ? RIVERS_DATA.length
                : RIVERS_DATA.filter((r) => r.region === region).length;
            const active = selectedRegion === region;
            return (
              <button
                key={region}
                onClick={() => setSelectedRegion(region)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-cyan-600 text-white shadow-sm'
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredRivers.map((river) => {
          const mastery = masteryMap[`river_${river.id}`];
          const isMastered =
            mastery && mastery.streak >= 2 && mastery.correctCount > mastery.incorrectCount;
          const needsReview = mastery && mastery.incorrectCount > 0 && mastery.streak < 2;
          const isRevealed = Boolean(revealedCards[river.id]);
          const shouldMask = hideDetails && !isRevealed;

          return (
            <div
              key={river.id}
              onClick={(e) => {
                if (hideDetails) {
                  toggleCardReveal(river.id, e);
                } else {
                  setSelectedRiver(river);
                }
              }}
              className="group bg-slate-900/70 hover:bg-slate-900 border border-slate-800/90 hover:border-cyan-500/50 rounded-2xl p-5 transition-all duration-150 flex flex-col justify-between cursor-pointer shadow-sm hover:shadow-md space-y-4"
            >
              <div className="space-y-3">
                {/* Top Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg text-white group-hover:text-cyan-300 transition">
                        {river.name}
                      </h3>
                      {isMastered && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                      {needsReview && <AlertCircle className="w-4 h-4 text-amber-400" />}
                    </div>
                    <span className="text-xs text-slate-400">
                      {river.region} • {river.subregion}
                    </span>
                  </div>

                  <span className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold shrink-0 flex items-center gap-1">
                    <Ruler className="w-3.5 h-3.5" />
                    {river.lengthKm.toLocaleString()} km
                  </span>
                </div>

                {shouldMask ? (
                  <div className="py-6 px-4 rounded-xl bg-slate-950/80 border border-slate-800 text-center text-xs text-amber-300/90">
                    Click card to reveal source, outflow sea & riparian countries
                  </div>
                ) : (
                  <>
                    {/* Source & Mouth */}
                    <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 space-y-2 text-xs">
                      <div className="flex items-start gap-2">
                        <Compass className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-400">Source: </span>
                          <span className="text-slate-200 font-medium">{river.source}</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Navigation className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-400">Outflow / Mouth: </span>
                          <span className="text-white font-semibold">{river.mouth}</span>
                        </div>
                      </div>
                    </div>

                    {/* Countries with miniature SVG Flags */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-slate-400">
                        Flows through ({river.countries.length}{' '}
                        {river.countries.length === 1 ? 'country' : 'countries'}):
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {river.countries.slice(0, 5).map((countryName, idx) => {
                          const cca2 = river.countryCca2s[idx];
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
                        {river.countries.length > 5 && (
                          <span className="text-[11px] text-slate-400 px-1.5">
                            +{river.countries.length - 5} more
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Notable Cities */}
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span className="truncate">
                        Cities: <strong className="text-slate-300">{river.majorCities.join(', ')}</strong>
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="pt-2.5 border-t border-slate-800/70 flex items-center justify-between text-[11px] text-slate-500">
                <span>Primary: {river.primaryCountry}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedRiver(river);
                  }}
                  className="text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer"
                >
                  Full Basin Details →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* River Detail Modal */}
      {selectedRiver && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedRiver(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <CountryFlag
                  cca2={selectedRiver.primaryCountryCca2}
                  countryName={selectedRiver.primaryCountry}
                  size="md"
                />
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 mb-1">
                    {selectedRiver.region} • {selectedRiver.subregion}
                  </span>
                  <h3 className="text-2xl font-bold text-white">{selectedRiver.name} River</h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedRiver(null)}
                className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
              {selectedRiver.notableFact}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <Compass className="w-3.5 h-3.5 text-emerald-400" />
                  Headwaters / Source
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedRiver.source}
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <Navigation className="w-3.5 h-3.5 text-cyan-400" />
                  Outflow / Mouth
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedRiver.mouth}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">
                Riparian Countries ({selectedRiver.countries.length}):
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedRiver.countries.map((cName, idx) => {
                  const cca2 = selectedRiver.countryCca2s[idx];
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

            <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
              <span>
                Major Cities:{' '}
                <strong className="text-slate-200">{selectedRiver.majorCities.join(', ')}</strong>
              </span>
              <span>
                Length:{' '}
                <strong className="text-cyan-300">
                  {selectedRiver.lengthKm.toLocaleString()} km
                </strong>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
