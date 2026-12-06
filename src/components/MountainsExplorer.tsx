import React, { useMemo, useState } from 'react';
import {
  Search,
  Mountain,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  X,
  Compass,
  ArrowUp,
  Eye,
  EyeOff,
  ArrowUpDown,
  Award,
} from 'lucide-react';
import { REGIONS } from '../data/countriesData';
import { MOUNTAINS_DATA } from '../data/mountainsData';
import type { CountryMastery, Region } from '../types/geography';
import type { MountainData } from '../types/mountains';
import { CountryFlag } from './CountryFlag';

interface MountainsExplorerProps {
  masteryMap: Record<string, CountryMastery>;
  onStartRegionQuiz: (region: Region) => void;
}

export const MountainsExplorer: React.FC<MountainsExplorerProps> = ({
  masteryMap,
  onStartRegionQuiz,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<Region>('All');
  const [badgeFilter, setBadgeFilter] = useState<'all' | 'Eight-Thousander' | 'Seven Summits' | 'Stratovolcano'>('all');
  const [sortBy, setSortBy] = useState<'elevation' | 'name'>('elevation');
  const [hideDetails, setHideDetails] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [selectedMountain, setSelectedMountain] = useState<MountainData | null>(null);

  const filteredMountains = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = MOUNTAINS_DATA.filter((m) => {
      if (selectedRegion !== 'All' && m.region !== selectedRegion) {
        return false;
      }

      if (badgeFilter !== 'all' && !m.classifications.some((c) => c.includes(badgeFilter))) {
        return false;
      }

      if (!q) return true;

      return (
        m.name.toLowerCase().includes(q) ||
        m.range.toLowerCase().includes(q) ||
        m.subregion.toLowerCase().includes(q) ||
        m.countries.some((c) => c.toLowerCase().includes(q)) ||
        m.altNames.some((a) => a.toLowerCase().includes(q)) ||
        m.notableFact.toLowerCase().includes(q)
      );
    });

    return filtered.sort((a, b) =>
      sortBy === 'elevation' ? b.elevationM - a.elevationM : a.name.localeCompare(b.name)
    );
  }, [searchQuery, selectedRegion, badgeFilter, sortBy]);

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
              <Mountain className="w-6 h-6 text-emerald-400" />
              Mountain Ranges & Highest Peaks Deck
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Explore all 14 Eight-Thousanders, the Seven Summits, major cordilleras, and iconic volcanic peaks ({MOUNTAINS_DATA.length} total peaks).
            </p>
          </div>

          <button
            onClick={() => onStartRegionQuiz(selectedRegion)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm transition shadow-md shadow-emerald-950/50 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            Quiz {selectedRegion === 'All' ? `All ${MOUNTAINS_DATA.length} Peaks` : `${selectedRegion} Peaks (${filteredMountains.length})`}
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
              placeholder="Search by peak name, mountain range (e.g. 'Karakoram', 'Andes'), or country..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition"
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
              onClick={() => setSortBy((s) => (s === 'elevation' ? 'name' : 'elevation'))}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700 transition cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-emerald-400" />
              Sort: {sortBy === 'elevation' ? 'Highest First (m)' : 'Alphabetical (A–Z)'}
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
              {hideDetails ? 'Range & Countries Hidden (Click to peek)' : 'Self-Test Mode (Hide Details)'}
            </button>
          </div>
        </div>

        {/* Region Tabs & Mountaineering Classification Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
          <div className="flex flex-wrap gap-1.5">
            {REGIONS.map((region) => {
              const count =
                region === 'All'
                  ? MOUNTAINS_DATA.length
                  : MOUNTAINS_DATA.filter((m) => m.region === region).length;
              const active = selectedRegion === region;
              return (
                <button
                  key={region}
                  onClick={() => setSelectedRegion(region)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm'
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
                { id: 'all', label: 'All Peaks' },
                { id: 'Eight-Thousander', label: 'Eight-Thousanders (14)' },
                { id: 'Seven Summits', label: 'Seven Summits' },
                { id: 'Stratovolcano', label: 'Volcanoes' },
              ] as const
            ).map((b) => (
              <button
                key={b.id}
                onClick={() => setBadgeFilter(b.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  badgeFilter === b.id
                    ? 'bg-slate-800 text-emerald-300 border border-emerald-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredMountains.map((mountain) => {
          const mastery = masteryMap[`mountain_${mountain.id}`];
          const isMastered =
            mastery && mastery.streak >= 2 && mastery.correctCount > mastery.incorrectCount;
          const needsReview = mastery && mastery.incorrectCount > 0 && mastery.streak < 2;
          const isRevealed = Boolean(revealedCards[mountain.id]);
          const shouldMask = hideDetails && !isRevealed;

          return (
            <div
              key={mountain.id}
              onClick={(e) => {
                if (hideDetails) {
                  toggleCardReveal(mountain.id, e);
                } else {
                  setSelectedMountain(mountain);
                }
              }}
              className="group bg-slate-900/70 hover:bg-slate-900 border border-slate-800/90 hover:border-emerald-500/50 rounded-2xl p-5 transition-all duration-150 flex flex-col justify-between cursor-pointer shadow-sm hover:shadow-md space-y-4"
            >
              <div className="space-y-3">
                {/* Top Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg text-white group-hover:text-emerald-300 transition leading-snug">
                        {mountain.name}
                      </h3>
                      {isMastered && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      {needsReview && <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />}
                    </div>
                    <span className="text-xs text-slate-400">
                      {mountain.region} • {mountain.subregion}
                    </span>
                  </div>

                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold shrink-0 flex items-center gap-1">
                    <ArrowUp className="w-3.5 h-3.5" />
                    {mountain.elevationM.toLocaleString()} m
                  </span>
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-1.5">
                  {mountain.classifications.map((badge) => (
                    <span
                      key={badge}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                        badge === 'Eight-Thousander'
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          : badge === 'Seven Summits'
                          ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      <Award className="w-2.5 h-2.5" />
                      {badge}
                    </span>
                  ))}
                </div>

                {shouldMask ? (
                  <div className="py-6 px-4 rounded-xl bg-slate-950/80 border border-slate-800 text-center text-xs text-amber-300/90">
                    Click card to reveal mountain range & countries
                  </div>
                ) : (
                  <>
                    {/* Range */}
                    <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 text-xs">
                      <div className="flex items-start gap-2">
                        <Compass className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-400">Mountain Range: </span>
                          <span className="text-white font-semibold">{mountain.range}</span>
                        </div>
                      </div>
                    </div>

                    {/* Countries with miniature SVG Flags */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-slate-400">
                        Located in:
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {mountain.countries.map((countryName, idx) => {
                          const cca2 = mountain.countryCca2s[idx];
                          return (
                            <span
                              key={countryName}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800/90 text-slate-200 text-xs"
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
                <span>{Math.round(mountain.elevationM * 3.28084).toLocaleString()} ft</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedMountain(mountain);
                  }}
                  className="text-emerald-400 hover:text-emerald-300 font-medium cursor-pointer"
                >
                  Peak Profile →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mountain Detail Modal */}
      {selectedMountain && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedMountain(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <CountryFlag
                  cca2={selectedMountain.primaryCountryCca2}
                  countryName={selectedMountain.primaryCountry}
                  size="md"
                />
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 mb-1">
                    {selectedMountain.region} • {selectedMountain.subregion}
                  </span>
                  <h3 className="text-2xl font-bold text-white">{selectedMountain.name}</h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedMountain(null)}
                className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
              {selectedMountain.notableFact}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <Compass className="w-3.5 h-3.5 text-emerald-400" />
                  Mountain Range / Massif
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedMountain.range}
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <ArrowUp className="w-3.5 h-3.5 text-amber-400" />
                  Summit Elevation
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedMountain.elevationM.toLocaleString()} m (
                  {Math.round(selectedMountain.elevationM * 3.28084).toLocaleString()} ft)
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">
                Countries ({selectedMountain.countries.length}):
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedMountain.countries.map((cName, idx) => {
                  const cca2 = selectedMountain.countryCca2s[idx];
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
