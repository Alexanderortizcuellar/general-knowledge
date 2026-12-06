import React, { useMemo, useState } from 'react';
import {
  Search,
  Atom,
  Orbit,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
  Eye,
  EyeOff,
  UserCheck,
  Zap,
} from 'lucide-react';
import { SCIENCE_ASTRONOMY_DATA, SCIENCE_CATEGORIES } from '../data/scienceData';
import type { CountryMastery } from '../types/geography';
import type { ScienceCategory, ScienceTopicData } from '../types/science';

interface ScienceExplorerProps {
  masteryMap: Record<string, CountryMastery>;
  onStartQuiz: (category?: 'All' | ScienceCategory) => void;
}

export const ScienceExplorer: React.FC<ScienceExplorerProps> = ({
  masteryMap,
  onStartQuiz,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ScienceCategory>('All');
  const [hideDetails, setHideDetails] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [selectedTopic, setSelectedTopic] = useState<ScienceTopicData | null>(null);

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SCIENCE_ASTRONOMY_DATA.filter((topic) => {
      if (selectedCategory !== 'All' && topic.category !== selectedCategory) {
        return false;
      }

      if (!q) return true;

      return (
        topic.name.toLowerCase().includes(q) ||
        topic.signatureProperty.toLowerCase().includes(q) ||
        topic.parentOrDiscoverer.toLowerCase().includes(q) ||
        topic.keyMetricOrSymbol.toLowerCase().includes(q) ||
        topic.notableFact.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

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
              <Atom className="w-6 h-6 text-purple-400" />
              Science, Space & Astronomy Study Deck
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Master {SCIENCE_ASTRONOMY_DATA.length} foundational topics across the Solar System, astrophysics & cosmology, and fundamental physics, chemistry & Earth science.
            </p>
          </div>

          <button
            onClick={() => onStartQuiz(selectedCategory)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium text-sm transition shadow-md shadow-purple-950/50 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            Quiz {selectedCategory === 'All' ? `All ${SCIENCE_ASTRONOMY_DATA.length} Science Topics` : `${selectedCategory} (${filteredTopics.length})`}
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
              placeholder="Search by planet, moon, star, physical law, or scientist (e.g. 'Titan', 'Chandrasekhar', 'Higgs')..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-950/90 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-purple-500 transition"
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
            {hideDetails ? 'Properties & Scientists Hidden (Click to peek)' : 'Self-Test Mode (Hide Details)'}
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-800/80">
          {SCIENCE_CATEGORIES.map((cat) => {
            const count =
              cat === 'All'
                ? SCIENCE_ASTRONOMY_DATA.length
                : SCIENCE_ASTRONOMY_DATA.filter((t) => t.category === cat).length;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                {cat} <span className="opacity-70 ml-0.5">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTopics.map((topic) => {
          const mastery = masteryMap[`science_${topic.id}`];
          const isMastered =
            mastery && mastery.streak >= 2 && mastery.correctCount > mastery.incorrectCount;
          const needsReview = mastery && mastery.incorrectCount > 0 && mastery.streak < 2;
          const isRevealed = Boolean(revealedCards[topic.id]);
          const shouldMask = hideDetails && !isRevealed;

          return (
            <div
              key={topic.id}
              onClick={(e) => {
                if (hideDetails) {
                  toggleCardReveal(topic.id, e);
                } else {
                  setSelectedTopic(topic);
                }
              }}
              className="group bg-slate-900/70 hover:bg-slate-900 border border-slate-800/90 hover:border-purple-500/50 rounded-2xl p-5 transition-all duration-150 flex flex-col justify-between cursor-pointer shadow-sm hover:shadow-md space-y-4"
            >
              <div className="space-y-3">
                {/* Top Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg text-white group-hover:text-purple-300 transition leading-snug">
                        {topic.name}
                      </h3>
                      {isMastered && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      {needsReview && <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />}
                    </div>
                    <span className="text-xs text-purple-300/80 font-medium">
                      {topic.category}
                    </span>
                  </div>

                  <span className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-300 shrink-0">
                    <Orbit className="w-4 h-4" />
                  </span>
                </div>

                {/* Metric / Constant Pill */}
                <div className="text-xs font-mono text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-1.5">
                  {topic.keyMetricOrSymbol}
                </div>

                {shouldMask ? (
                  <div className="py-6 px-4 rounded-xl bg-slate-950/80 border border-slate-800 text-center text-xs text-amber-300/90">
                    Click card to reveal signature property & discoverer / system
                  </div>
                ) : (
                  <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 space-y-2 text-xs">
                    <div className="flex items-start gap-2">
                      <Zap className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-400">Signature Property: </span>
                        <span className="text-white font-semibold">{topic.signatureProperty}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-400">System / Scientist: </span>
                        <span className="text-slate-200 font-medium">
                          {topic.parentOrDiscoverer}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-slate-800/70 flex items-center justify-between text-[11px] text-slate-500">
                <span>Science & Astronomy</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedTopic(topic);
                  }}
                  className="text-purple-400 hover:text-purple-300 font-medium cursor-pointer"
                >
                  Deep-Dive Fact Sheet →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Topic Detail Modal */}
      {selectedTopic && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedTopic(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-purple-500/15 text-purple-300 border border-purple-500/30 mb-1">
                  {selectedTopic.category}
                </span>
                <h3 className="text-2xl font-bold text-white">{selectedTopic.name}</h3>
                <p className="text-xs font-mono text-amber-300 mt-1">
                  {selectedTopic.keyMetricOrSymbol}
                </p>
              </div>
              <button
                onClick={() => setSelectedTopic(null)}
                className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
              {selectedTopic.notableFact}
            </p>

            <div className="grid grid-cols-1 gap-3 text-sm">
              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <Zap className="w-3.5 h-3.5 text-purple-400" />
                  Signature Distinguishing Property
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedTopic.signatureProperty}
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 mb-1">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Parent System / Key Scientists
                </div>
                <div className="font-semibold text-white text-xs leading-snug">
                  {selectedTopic.parentOrDiscoverer}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
