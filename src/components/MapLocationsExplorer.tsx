import React, { useMemo, useState } from 'react';
import { Search, ZoomIn, ZoomOut, RotateCcw, Play, X, CheckCircle2 } from 'lucide-react';
import {
  MAP_HEIGHT,
  MAP_REGIONS,
  MAP_WIDTH,
  getProjectedMapForRegion,
  type MapRegion,
  type ProjectedCountry,
} from '../data/worldMapData';
import type { CountryMastery } from '../types/geography';
import { CountryFlag } from './CountryFlag';

interface MapLocationsExplorerProps {
  masteryMap: Record<string, CountryMastery>;
  onStartRegionPractice: (region: MapRegion) => void;
}

export const MapLocationsExplorer: React.FC<MapLocationsExplorerProps> = ({
  masteryMap,
  onStartRegionPractice,
}) => {
  const [region, setRegion] = useState<MapRegion>('World');
  const [search, setSearch] = useState('');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number; px: number; py: number } | null>(
    null
  );
  const [hovered, setHovered] = useState<ProjectedCountry | null>(null);
  const [selected, setSelected] = useState<ProjectedCountry | null>(null);

  const projected = useMemo(() => getProjectedMapForRegion(region), [region]);

  const matchingSet = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    const matched = new Set<string>();
    for (const item of projected) {
      if (!item.country) continue;
      if (
        item.country.name.toLowerCase().includes(q) ||
        item.country.capital.toLowerCase().includes(q) ||
        item.country.cca2.toLowerCase() === q
      ) {
        matched.add(item.ccn3);
      }
    }
    return matched;
  }, [projected, search]);

  const isMastered = (cca2: string) => {
    const m = masteryMap[`map_${cca2}`];
    return Boolean(m && m.streak >= 2 && m.correctCount > m.incorrectCount);
  };

  const handleRegionChange = (next: MapRegion) => {
    setRegion(next);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelected(null);
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (zoom <= 1) return;
    setIsPanning(true);
    setPanStart({ x: e.clientX, y: e.clientY, px: pan.x, py: pan.y });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isPanning || !panStart) return;
    const dx = (e.clientX - panStart.x) / zoom;
    const dy = (e.clientY - panStart.y) / zoom;
    setPan({
      x: Math.max(-350, Math.min(350, panStart.px + dx)),
      y: Math.max(-220, Math.min(220, panStart.py + dy)),
    });
  };

  const handlePointerUp = () => {
    setIsPanning(false);
    setPanStart(null);
  };

  const viewBox = useMemo(() => {
    const vw = MAP_WIDTH / zoom;
    const vh = MAP_HEIGHT / zoom;
    const vx = (MAP_WIDTH - vw) / 2 - pan.x;
    const vy = (MAP_HEIGHT - vh) / 2 - pan.y;
    return `${vx} ${vy} ${vw} ${vh}`;
  }, [zoom, pan]);

  const regionCount = useMemo(
    () => projected.filter((p) => p.country && p.inRegion).length,
    [projected]
  );

  return (
    <div className="space-y-4">
      {/* Compact Top Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {MAP_REGIONS.map((r) => (
            <button
              key={r}
              onClick={() => handleRegionChange(r)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                region === r
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find country or capital..."
              className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={() => onStartRegionPractice(region)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition cursor-pointer shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Practice ({regionCount})
          </button>
        </div>
      </div>

      {/* Interactive Map Card */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-sky-50/70 dark:bg-[#081226] shadow-xs">
        {/* Zoom Controls */}
        <div className="absolute top-3 right-3 z-20 flex flex-col gap-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200 dark:border-slate-800 rounded-xl p-1 shadow-xs">
          <button
            onClick={() => setZoom((z) => Math.min(4, +(z * 1.35).toFixed(2)))}
            title="Zoom in"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() =>
              setZoom((z) => {
                const next = Math.max(1, +(z / 1.35).toFixed(2));
                if (next === 1) setPan({ x: 0, y: 0 });
                return next;
              })
            }
            title="Zoom out"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          {zoom > 1 && (
            <button
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              title="Reset view"
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Hover Pill */}
        {hovered && hovered.country && (
          <div className="absolute top-3 left-3 z-20 pointer-events-none flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 shadow-sm text-xs">
            <CountryFlag cca2={hovered.country.cca2} countryName={hovered.country.name} size="xs" />
            <span className="font-semibold text-slate-900 dark:text-white">
              {hovered.country.name}
            </span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500 dark:text-slate-400">{hovered.country.capital}</span>
          </div>
        )}

        {/* Map SVG */}
        <svg
          viewBox={viewBox}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            handlePointerUp();
            setHovered(null);
          }}
          className={`w-full aspect-[1000/560] block select-none touch-none ${
            zoom > 1 ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : ''
          }`}
        >
          {projected.map((item) => {
            const isSelected = selected?.ccn3 === item.ccn3;
            const isHovered = hovered?.ccn3 === item.ccn3;
            const isSearchMatch = matchingSet ? matchingSet.has(item.ccn3) : false;
            const mastered = item.country ? isMastered(item.country.cca2) : false;

            let fillClass =
              'fill-slate-200/75 dark:fill-slate-800/60 stroke-slate-300/90 dark:stroke-slate-700/70';

            if (item.country && item.inRegion) {
              if (isSelected) {
                fillClass =
                  'fill-sky-500 dark:fill-sky-500 stroke-white dark:stroke-slate-950';
              } else if (isSearchMatch) {
                fillClass =
                  'fill-amber-400 dark:fill-amber-500 stroke-amber-700 dark:stroke-amber-200';
              } else if (isHovered) {
                fillClass =
                  'fill-sky-300 dark:fill-sky-600/80 stroke-sky-600 dark:stroke-sky-300';
              } else if (mastered) {
                fillClass =
                  'fill-emerald-200 dark:fill-emerald-700/50 stroke-emerald-500/60 dark:stroke-emerald-500/50';
              } else {
                fillClass =
                  'fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700';
              }
            }

            return (
              <path
                key={item.ccn3}
                d={item.pathD}
                strokeWidth={isSelected || isHovered || isSearchMatch ? 1.2 / zoom : 0.65 / zoom}
                className={`transition-colors duration-100 ${fillClass} ${
                  item.country ? 'cursor-pointer' : ''
                }`}
                onMouseEnter={() => item.country && setHovered(item)}
                onClick={(e) => {
                  if (!item.country) return;
                  e.stopPropagation();
                  setSelected(item);
                }}
              />
            );
          })}
        </svg>

        {/* Selected Country Minimal Floating Card */}
        {selected && selected.country && (
          <div className="absolute bottom-3 left-3 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 shadow-lg max-w-xs w-[calc(100%-1.5rem)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <CountryFlag
                cca2={selected.country.cca2}
                countryName={selected.country.name}
                size="md"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                    {selected.country.name}
                  </span>
                  {isMastered(selected.country.cca2) && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  Capital: <strong className="text-slate-700 dark:text-slate-200">{selected.country.capital}</strong>
                </div>
                <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                  {selected.country.subregion} · {selected.country.area.toLocaleString()} km²
                </div>
              </div>
            </div>
            <button
              onClick={() => setSelected(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer self-start"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
