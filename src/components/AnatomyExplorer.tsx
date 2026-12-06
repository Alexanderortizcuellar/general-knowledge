import React, { useMemo, useState } from 'react';
import {
  Search,
  HeartPulse,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
  Eye,
  EyeOff,
  MapPin,
  Activity,
} from 'lucide-react';
import {
  ANATOMY_DATA,
  ANATOMY_SYSTEM_DESCRIPTIONS,
  BODY_SYSTEMS,
} from '../data/anatomyData';
import type { AnatomyItemData, BodySystem } from '../types/anatomy';
import type { CountryMastery } from '../types/geography';

interface AnatomyExplorerProps {
  initialSystem?: 'All' | BodySystem;
  masteryMap: Record<string, CountryMastery>;
  onStartQuiz: (systemFilter?: 'All' | BodySystem) => void;
}

export const AnatomyExplorer: React.FC<AnatomyExplorerProps> = ({
  initialSystem = 'All',
  masteryMap,
  onStartQuiz,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSystem, setSelectedSystem] = useState<'All' | BodySystem>(initialSystem);
  const [hideDetails, setHideDetails] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [selectedItem, setSelectedItem] = useState<AnatomyItemData | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ANATOMY_DATA.filter((item) => {
      if (selectedSystem !== 'All' && item.system !== selectedSystem) {
        return false;
      }

      if (!q) return true;

      return (
        item.name.toLowerCase().includes(q) ||
        item.system.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.primaryFunction.toLowerCase().includes(q) ||
        item.keyMetricOrFact.toLowerCase().includes(q) ||
        item.notableFact.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedSystem]);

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
              <HeartPulse className="w-6 h-6 text-teal-400" />
              Human Body & Organ Systems Study Deck
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Organized into 5 physiological system sub-modules ({ANATOMY_DATA.length} total anatomical structures). Pick a single system below or browse all.
            </p>
          </div>

          <button
            onClick={() => onStartQuiz(selectedSystem)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-medium text-sm transition shadow-md shadow-teal-950/50 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            Quiz {selectedSystem === 'All' ? `All ${ANATOMY_DATA.length} Structures` : `${selectedSystem} (${filteredItems.length})`}
          </button>
        </div>

        {/* 5 Sub-Module System Selector Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {(BODY_SYSTEMS.filter((s) => s !== 'All') as BodySystem[]).map((sys) => {
            const itemsInSys = ANATOMY_DATA.filter((i) => i.system === sys);
            const masteredInSys = itemsInSys.filter((i) => {
              const m = masteryMap[`anatomy_${i.id}`];
              return m && m.streak >= 2 && m.correctCount > m.incorrectCount;
            }).length;
            const active = selectedSystem === sys;

            return (
              <button
                key={sys}
                onClick={() => setSelectedSystem(active ? 'All' : sys)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                  active
                    ? 'bg-teal-600/20 border-teal-500 text-white shadow-sm'
                    : 'bg-slate-950/70 border-slate-800/90 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-xs text-white leading-tight">{sys}</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-teal-300 shrink-0">
                      {masteredInSys}/{itemsInSys.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    {ANATOMY_SYSTEM_DESCRIPTIONS[sys].subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Search & Self-Study Mask Toggles */}
        <div className="flex flex-col lg:flex-row gap-3 pt-1 border-t border-slate-800/80">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by organ, bone, nerve, hormone, or function (e.g. 'Femur', 'Vagus', 'Alveoli', 'Nephron')..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-500 transition"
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
            {selectedSystem !== 'All' && (
              <button
                onClick={() => setSelectedSystem('All')}
                className="px-3 py-2.5 rounded-xl text-xs font-medium bg-slate-800 text-slate-200 hover:bg-slate-700 transition cursor-pointer"
              >
                Show All 5 Systems ({ANATOMY_DATA.length})
              </button>
            )}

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
              {hideDetails ? 'Functions & Locations Hidden (Click to peek)' : 'Self-Test Mode (Hide Details)'}
            </button>
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => {
          const mastery = masteryMap[`anatomy_${item.id}`];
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
              className="group bg-slate-900/70 hover:bg-slate-900 border border-slate-800/90 hover:border-teal-500/50 rounded-2xl p-5 transition-all duration-150 flex flex-col justify-between cursor-pointer shadow-sm hover:shadow-md space-y-4"
            >
              <div className="space-y-3">
                {/* Top Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg text-white group-hover:text-teal-300 transition leading-snug">
                        {item.name}
                      </h3>
                      {isMastered && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      {needsReview && <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />}
                    </div>
                    <span className="text-xs text-teal-400 font-medium">{item.system}</span>
                  </div>
                </div>

                {/* Metric / Fact Pill */}
                <div className="text-xs font-medium text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-1.5">
                  {item.keyMetricOrFact}
                </div>

                {shouldMask ? (
                  <div className="py-6 px-4 rounded-xl bg-slate-950/80 border border-slate-800 text-center text-xs text-amber-300/90">
                    Click card to reveal physiological function & anatomical location
                  </div>
                ) : (
                  <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 space-y-2 text-xs">
                    <div className="flex items-start gap-2">
                      <Activity className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-400">Function: </span>
                        <span className="text-white font-semibold">{item.primaryFunction}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-400">Location: </span>
                        <span className="text-slate-200 font-medium">{item.location}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-slate-800/70 flex items-center justify-between text-[11px] text-slate-500">
                <span>Human Anatomy</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedItem(item);
                  }}
                  className="text-teal-400 hover:text-teal-300 font-medium cursor-pointer"
                >
                  Clinical & Anatomy Profile →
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
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-teal-500/15 text-teal-300 border border-teal-500/30 mb-1">
                  {selectedItem.system}
                </span>
                <h3 className="text-2xl font-bold text-white">{selectedItem.name}</h3>
                <p className="text-xs text-amber-300 mt-1">{selectedItem.keyMetricOrFact}</p>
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

            <div className="grid grid-cols-1 gap-3 text-sm">
              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <Activity className="w-3.5 h-3.5 text-teal-400" />
                  Primary Physiological Function
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedItem.primaryFunction}
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                  Anatomical Location
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedItem.location}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
