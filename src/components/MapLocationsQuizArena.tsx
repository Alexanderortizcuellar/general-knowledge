import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Trophy,
  Flame,
  ArrowRight,
  MapPin,
  Puzzle,
  Tags,
  Shapes,
  Lightbulb,
  BookOpen,
  Keyboard,
  LayoutGrid,
  ZoomIn,
  ZoomOut,
  Eye,
  EyeOff,
  HelpCircle,
} from 'lucide-react';
import { COUNTRIES_DATA, isAnswerMatch } from '../data/countriesData';
import {
  MAP_HEIGHT,
  MAP_REGIONS,
  MAP_WIDTH,
  buildIsolatedCountryShape,
  getPlayableCountriesForRegion,
  getProjectedMapForRegion,
  type IsolatedCountryShape,
  type MapRegion,
  type ProjectedCountry,
} from '../data/worldMapData';
import type { CountryData, CountryMastery, QuizFormat, Region } from '../types/geography';
import { CountryFlag } from './CountryFlag';

export type MapExerciseMode = 'identify' | 'drag-shapes' | 'drag-names' | 'label-shapes';

interface MapLocationsQuizArenaProps {
  initialRegion?: MapRegion;
  masteryMap: Record<string, CountryMastery>;
  onRecordAnswer: (key: string, isCorrect: boolean) => void;
  onRecordSession: (session: {
    questionType: string;
    format: QuizFormat;
    region: Region;
    score: number;
    total: number;
    durationSeconds: number;
  }) => void;
  onSwitchToExplorer: () => void;
}

interface IdentifyQuestion {
  target: ProjectedCountry;
  country: CountryData;
  options: CountryData[];
}

interface DragState {
  ccn3: string;
  country: CountryData;
  clientX: number;
  clientY: number;
  startX: number;
  startY: number;
  isDragging: boolean;
  svgScale: number;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function toHistoryRegion(r: MapRegion): Region {
  if (r === 'World') return 'All';
  if (r === 'South America' || r === 'North & Central America') return 'Americas';
  return r;
}

function pickRegionalDistractors(
  target: CountryData,
  regionPool: CountryData[],
  count = 3
): CountryData[] {
  const sameSub = regionPool.filter(
    (c) => c.cca2 !== target.cca2 && c.subregion === target.subregion
  );
  const sameReg = regionPool.filter(
    (c) => c.cca2 !== target.cca2 && c.subregion !== target.subregion
  );
  const rest = COUNTRIES_DATA.filter(
    (c) => c.cca2 !== target.cca2 && !regionPool.some((r) => r.cca2 === c.cca2)
  );
  return [...shuffle(sameSub), ...shuffle(sameReg), ...shuffle(rest)].slice(0, count);
}

const EXERCISE_CARDS: {
  id: MapExerciseMode;
  title: string;
  hint: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'identify',
    title: 'Identify on Map',
    hint: 'A country highlights — name it',
    icon: MapPin,
  },
  {
    id: 'drag-shapes',
    title: 'Drag Shapes to Map',
    hint: 'Drop country silhouettes into place',
    icon: Puzzle,
  },
  {
    id: 'drag-names',
    title: 'Drag Names to Map',
    hint: 'Drop country names onto the map',
    icon: Tags,
  },
  {
    id: 'label-shapes',
    title: 'Name the Shapes',
    hint: 'Match or type names for silhouettes',
    icon: Shapes,
  },
];

export const MapLocationsQuizArena: React.FC<MapLocationsQuizArenaProps> = ({
  initialRegion = 'Europe',
  onRecordAnswer,
  onRecordSession,
  onSwitchToExplorer,
}) => {
  // Setup state
  const [mode, setMode] = useState<MapExerciseMode>('identify');
  const [region, setRegion] = useState<MapRegion>(initialRegion);
  const [identifyFormat, setIdentifyFormat] = useState<QuizFormat>('multiple-choice');
  const [labelShapesFormat, setLabelShapesFormat] = useState<'drag' | 'type'>('drag');
  const [roundSize, setRoundSize] = useState<number>(8);

  // Session state
  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [startTime, setStartTime] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  // Identify mode state
  const [identifyQuestions, setIdentifyQuestions] = useState<IdentifyQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedChoiceCca2, setSelectedChoiceCca2] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [missedCountries, setMissedCountries] = useState<CountryData[]>([]);
  const [zoom, setZoom] = useState(1);

  // Drag-shapes / Drag-names / Label-shapes shared puzzle state
  const [puzzleTargets, setPuzzleTargets] = useState<ProjectedCountry[]>([]);
  const [puzzleShapes, setPuzzleShapes] = useState<Record<string, IsolatedCountryShape>>({});
  const [trayOrder, setTrayOrder] = useState<string[]>([]);
  const [placedSet, setPlacedSet] = useState<Set<string>>(new Set());
  const [selectedCcn3, setSelectedCcn3] = useState<string | null>(null);
  const [hintCcn3, setHintCcn3] = useState<string | null>(null);
  const [wrongFlashCcn3, setWrongFlashCcn3] = useState<string | null>(null);
  const [hoveredDropCcn3, setHoveredDropCcn3] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [showShapeLabels, setShowShapeLabels] = useState(true);
  const [showChipFlags, setShowChipFlags] = useState(false);

  // Label-shapes typing state
  const [shapeInputs, setShapeInputs] = useState<Record<string, string>>({});
  const [shapeErrors, setShapeErrors] = useState<Record<string, boolean>>({});

  const svgRef = useRef<SVGSVGElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const projectedAll = useMemo(() => getProjectedMapForRegion(region), [region]);

  const playableForRegion = useMemo(() => {
    const minArea =
      mode === 'drag-shapes' || mode === 'label-shapes'
        ? region === 'World'
          ? 150
          : region === 'Oceania'
          ? 12
          : 95
        : mode === 'drag-names'
        ? region === 'World'
          ? 120
          : region === 'Oceania'
          ? 10
          : 60
        : 0;
    const strict = getPlayableCountriesForRegion(region, minArea);
    if (strict.length >= 4) return strict;
    return getPlayableCountriesForRegion(region, 0);
  }, [region, mode]);

  const finishSession = useCallback(
    (finalScore: number, total: number) => {
      const duration = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      setElapsedSeconds(duration);
      onRecordSession({
        questionType: `Map: ${mode}`,
        format:
          mode === 'identify'
            ? identifyFormat
            : mode === 'label-shapes' && labelShapesFormat === 'type'
            ? 'typing'
            : 'multiple-choice',
        region: toHistoryRegion(region),
        score: finalScore,
        total,
        durationSeconds: duration,
      });
      setPhase('summary');
      if (total > 0 && finalScore / total >= 0.8) {
        try {
          confetti({ particleCount: 65, spread: 60, origin: { y: 0.6 } });
        } catch {
          // ignore
        }
      }
    },
    [startTime, mode, identifyFormat, labelShapesFormat, region, onRecordSession]
  );

  const startExercise = () => {
    const pool = playableForRegion;
    if (pool.length === 0) return;

    const count = Math.min(roundSize, pool.length);
    const chosen = shuffle(pool).slice(0, count);

    setScore(0);
    setMistakes(0);
    setStreak(0);
    setBestStreak(0);
    setMissedCountries([]);
    setTotalItems(chosen.length);
    setZoom(1);
    setStartTime(Date.now());

    if (mode === 'identify') {
      const allCountriesInRegion = pool
        .map((p) => p.country)
        .filter((c): c is CountryData => Boolean(c));
      const qs: IdentifyQuestion[] = chosen.map((target) => {
        const country = target.country!;
        const distractors = pickRegionalDistractors(country, allCountriesInRegion, 3);
        return {
          target,
          country,
          options: shuffle([country, ...distractors]),
        };
      });
      setIdentifyQuestions(qs);
      setCurrentIdx(0);
      setSelectedChoiceCca2(null);
      setTypedInput('');
      setIsSubmitted(false);
      setWasCorrect(false);
    } else {
      setPuzzleTargets(chosen);
      const shapesMap: Record<string, IsolatedCountryShape> = {};
      for (const item of chosen) {
        if (!item.country) continue;
        const iso = buildIsolatedCountryShape(item.country, region);
        if (iso) shapesMap[item.ccn3] = iso;
      }
      setPuzzleShapes(shapesMap);
      setTrayOrder(shuffle(chosen.map((c) => c.ccn3)));
      setPlacedSet(new Set());
      setSelectedCcn3(null);
      setHintCcn3(null);
      setWrongFlashCcn3(null);
      setHoveredDropCcn3(null);
      setDragState(null);
      setShapeInputs({});
      setShapeErrors({});
    }

    setPhase('active');
  };

  // Focus typing input in identify mode
  useEffect(() => {
    if (phase === 'active' && mode === 'identify' && identifyFormat === 'typing' && !isSubmitted) {
      inputRef.current?.focus();
    }
  }, [phase, mode, identifyFormat, currentIdx, isSubmitted]);

  // Attempt to place an item (ccn3) onto a target slot (targetCcn3)
  const attemptPlace = useCallback(
    (draggedCcn3: string, targetCcn3: string) => {
      if (placedSet.has(targetCcn3)) return;
      const targetItem = puzzleTargets.find((t) => t.ccn3 === targetCcn3);
      if (!targetItem || !targetItem.country) return;

      if (draggedCcn3 === targetCcn3) {
        const nextPlaced = new Set(placedSet);
        nextPlaced.add(targetCcn3);
        setPlacedSet(nextPlaced);
        setSelectedCcn3(null);
        setHintCcn3(null);

        const nextScore = score + 1;
        setScore(nextScore);
        setStreak((s) => {
          const n = s + 1;
          setBestStreak((b) => Math.max(b, n));
          return n;
        });
        onRecordAnswer(`map_${targetItem.country.cca2}`, true);

        if (nextPlaced.size === puzzleTargets.length) {
          setTimeout(() => {
            const cleanAccuracyScore = Math.max(0, puzzleTargets.length - mistakes);
            finishSession(cleanAccuracyScore, puzzleTargets.length);
          }, 550);
        }
      } else {
        setMistakes((m) => m + 1);
        setStreak(0);
        setWrongFlashCcn3(targetCcn3);
        const draggedItem = puzzleTargets.find((t) => t.ccn3 === draggedCcn3);
        if (draggedItem?.country) {
          onRecordAnswer(`map_${draggedItem.country.cca2}`, false);
          setMissedCountries((prev) =>
            prev.some((c) => c.cca2 === draggedItem.country!.cca2)
              ? prev
              : [...prev, draggedItem.country!]
          );
        }
        setTimeout(() => setWrongFlashCcn3((cur) => (cur === targetCcn3 ? null : cur)), 550);
      }
    },
    [placedSet, puzzleTargets, score, mistakes, onRecordAnswer, finishSession]
  );

  // Resolve which drop target is under (clientX, clientY)
  const detectDropTargetAtPoint = useCallback(
    (clientX: number, clientY: number): string | null => {
      // 1. Direct DOM hit-test via data-drop-ccn3 (works for both SVG paths and shape cards!)
      const els = document.elementsFromPoint(clientX, clientY);
      for (const el of els) {
        const attr = el.getAttribute('data-drop-ccn3');
        if (attr && !placedSet.has(attr)) {
          return attr;
        }
      }

      // 2. For SVG map modes, also check generous proximity snap to unplaced target centroids
      if ((mode === 'drag-shapes' || mode === 'drag-names') && svgRef.current) {
        const rect = svgRef.current.getBoundingClientRect();
        if (
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
        ) {
          const svgX = ((clientX - rect.left) / rect.width) * MAP_WIDTH;
          const svgY = ((clientY - rect.top) / rect.height) * MAP_HEIGHT;

          let closest: string | null = null;
          let bestDist = 36; // forgiving snap radius in SVG units
          for (const t of puzzleTargets) {
            if (placedSet.has(t.ccn3)) continue;
            const dx = t.anchor[0] - svgX;
            const dy = t.anchor[1] - svgY;
            const dist = Math.hypot(dx, dy);
            if (dist < bestDist) {
              bestDist = dist;
              closest = t.ccn3;
            }
          }
          return closest;
        }
      }

      return null;
    },
    [mode, placedSet, puzzleTargets]
  );

  // Global pointer move/up listeners while dragging
  useEffect(() => {
    if (!dragState) return;

    const onPointerMove = (e: PointerEvent) => {
      const moved =
        dragState.isDragging ||
        Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) > 5;

      setDragState((prev) =>
        prev
          ? {
              ...prev,
              clientX: e.clientX,
              clientY: e.clientY,
              isDragging: moved,
            }
          : null
      );

      if (moved) {
        setHoveredDropCcn3(detectDropTargetAtPoint(e.clientX, e.clientY));
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragState.isDragging) {
        const dropCcn3 = detectDropTargetAtPoint(e.clientX, e.clientY);
        if (dropCcn3) {
          attemptPlace(dragState.ccn3, dropCcn3);
        }
      } else {
        // Treat as click-to-select toggle
        setSelectedCcn3((cur) => (cur === dragState.ccn3 ? null : dragState.ccn3));
      }
      setHoveredDropCcn3(null);
      setDragState(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [dragState, detectDropTargetAtPoint, attemptPlace]);

  const beginDrag = (e: React.PointerEvent, ccn3: string, country: CountryData) => {
    e.preventDefault();
    const measuredScale = svgRef.current
      ? svgRef.current.getBoundingClientRect().width / MAP_WIDTH
      : 0.9;
    setDragState({
      ccn3,
      country,
      clientX: e.clientX,
      clientY: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      isDragging: false,
      svgScale: measuredScale,
    });
  };

  const triggerHint = () => {
    const candidate =
      selectedCcn3 && !placedSet.has(selectedCcn3)
        ? selectedCcn3
        : trayOrder.find((id) => !placedSet.has(id)) ?? null;
    if (!candidate) return;
    setSelectedCcn3(candidate);
    setHintCcn3(candidate);
    setTimeout(() => setHintCcn3((cur) => (cur === candidate ? null : cur)), 2200);
  };

  // Identify mode handlers
  const currentIdentify = identifyQuestions[currentIdx];

  const handleIdentifyChoice = (option: CountryData) => {
    if (isSubmitted || !currentIdentify) return;
    const correct = option.cca2 === currentIdentify.country.cca2;
    setSelectedChoiceCca2(option.cca2);
    setIsSubmitted(true);
    setWasCorrect(correct);
    onRecordAnswer(`map_${currentIdentify.country.cca2}`, correct);

    if (correct) {
      setScore((s) => s + 1);
      setStreak((st) => {
        const next = st + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
      setMissedCountries((prev) => [...prev, currentIdentify.country]);
    }
  };

  const handleIdentifyTypeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentIdentify) return;
    if (isSubmitted) {
      handleNextIdentify();
      return;
    }
    if (!typedInput.trim()) return;
    const correct = isAnswerMatch(typedInput, currentIdentify.country.altCountryNames);
    setIsSubmitted(true);
    setWasCorrect(correct);
    onRecordAnswer(`map_${currentIdentify.country.cca2}`, correct);

    if (correct) {
      setScore((s) => s + 1);
      setStreak((st) => {
        const next = st + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
      setMissedCountries((prev) => [...prev, currentIdentify.country]);
    }
  };

  const handleGiveUpIdentify = () => {
    if (isSubmitted || !currentIdentify) return;
    setIsSubmitted(true);
    setWasCorrect(false);
    setStreak(0);
    onRecordAnswer(`map_${currentIdentify.country.cca2}`, false);
    setMissedCountries((prev) => [...prev, currentIdentify.country]);
  };

  const handleNextIdentify = useCallback(() => {
    if (currentIdx + 1 < identifyQuestions.length) {
      setCurrentIdx((i) => i + 1);
      setSelectedChoiceCca2(null);
      setTypedInput('');
      setIsSubmitted(false);
      setWasCorrect(false);
    } else {
      finishSession(score, identifyQuestions.length);
    }
  }, [currentIdx, identifyQuestions.length, finishSession, score]);

  // Enter to advance in identify mode
  useEffect(() => {
    if (phase !== 'active' || mode !== 'identify' || !isSubmitted) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleNextIdentify();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, mode, isSubmitted, handleNextIdentify]);

  // Label-shapes typing handler
  const handleShapeTypeCheck = (item: ProjectedCountry) => {
    if (!item.country || placedSet.has(item.ccn3)) return;
    const val = (shapeInputs[item.ccn3] || '').trim();
    if (!val) return;
    const correct = isAnswerMatch(val, item.country.altCountryNames);
    if (correct) {
      setShapeErrors((prev) => ({ ...prev, [item.ccn3]: false }));
      attemptPlace(item.ccn3, item.ccn3);
    } else {
      setShapeErrors((prev) => ({ ...prev, [item.ccn3]: true }));
      setMistakes((m) => m + 1);
      onRecordAnswer(`map_${item.country.cca2}`, false);
    }
  };

  // Compute SVG viewBox (with optional zoom centered on target in identify mode)
  const mapViewBox = useMemo(() => {
    if (zoom <= 1) return `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`;
    const cx =
      mode === 'identify' && currentIdentify ? currentIdentify.target.anchor[0] : MAP_WIDTH / 2;
    const cy =
      mode === 'identify' && currentIdentify ? currentIdentify.target.anchor[1] : MAP_HEIGHT / 2;
    const vw = MAP_WIDTH / zoom;
    const vh = MAP_HEIGHT / zoom;
    const vx = Math.max(0, Math.min(MAP_WIDTH - vw, cx - vw / 2));
    const vy = Math.max(0, Math.min(MAP_HEIGHT - vh, cy - vh / 2));
    return `${vx} ${vy} ${vw} ${vh}`;
  }, [zoom, mode, currentIdentify]);

  // ============================================================================
  // RENDER: SETUP SCREEN
  // ============================================================================
  if (phase === 'setup') {
    const maxPlayable = playableForRegion.length;

    return (
      <div className="max-w-3xl mx-auto">
        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 shadow-xs space-y-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Countries by Location
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Choose a map exercise and region.
              </p>
            </div>
            <button
              onClick={onSwitchToExplorer}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
              Explore Map
            </button>
          </div>

          {/* 1. Exercise Selector */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Exercise
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {EXERCISE_CARDS.map((card) => {
                const Icon = card.icon;
                const active = mode === card.id;
                return (
                  <button
                    key={card.id}
                    onClick={() => {
                      setMode(card.id);
                      if (card.id === 'label-shapes') setRoundSize(6);
                      else if (card.id === 'identify') setRoundSize(10);
                      else setRoundSize(8);
                    }}
                    className={`text-left p-4 rounded-xl border transition cursor-pointer flex items-start gap-3 ${
                      active
                        ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-500 ring-1 ring-sky-500/30'
                        : 'bg-slate-50/70 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        active
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-slate-900 dark:text-white">
                        {card.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {card.hint}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Region Selector */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Region
            </div>
            <div className="flex flex-wrap gap-1.5">
              {MAP_REGIONS.map((r) => {
                const active = region === r;
                return (
                  <button
                    key={r}
                    onClick={() => setRegion(r)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Compact Mode-Specific Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {mode === 'identify' && (
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Answer Format
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setIdentifyFormat('multiple-choice')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      identifyFormat === 'multiple-choice'
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />4 Choices
                  </button>
                  <button
                    onClick={() => setIdentifyFormat('typing')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      identifyFormat === 'typing'
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Keyboard className="w-3.5 h-3.5" />
                    Type Name
                  </button>
                </div>
              </div>
            )}

            {mode === 'label-shapes' && (
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Answer Style
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setLabelShapesFormat('drag')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      labelShapesFormat === 'drag'
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Tags className="w-3.5 h-3.5" />
                    Drag Names
                  </button>
                  <button
                    onClick={() => setLabelShapesFormat('type')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      labelShapesFormat === 'type'
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Keyboard className="w-3.5 h-3.5" />
                    Type Names
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Countries per Round
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(mode === 'identify' ? [10, 20, maxPlayable] : [6, 8, Math.min(12, maxPlayable)]).map(
                  (num, i) => {
                    const uniqueVal = Math.max(4, Math.min(num, maxPlayable));
                    const active = roundSize === uniqueVal;
                    return (
                      <button
                        key={`${i}-${uniqueVal}`}
                        onClick={() => setRoundSize(uniqueVal)}
                        className={`py-2 px-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-sky-600 border-sky-600 text-white'
                            : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {mode === 'identify' && i === 2 ? `All (${maxPlayable})` : uniqueVal}
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          </div>

          {/* Start CTA */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {maxPlayable} countries available in {region}
            </span>
            <button
              onClick={startExercise}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm shadow-sm transition cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Exercise
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER: SUMMARY SCREEN
  // ============================================================================
  if (phase === 'summary') {
    const accuracy = totalItems > 0 ? Math.round((score / totalItems) * 100) : 0;

    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 shadow-xs text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center mx-auto">
            <Trophy className="w-7 h-7" />
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {mode === 'identify' ? `${score} / ${totalItems} (${accuracy}%)` : 'Round Complete!'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {region} · {elapsedSeconds}s
              {mode !== 'identify' && ` · ${mistakes} mistake${mistakes === 1 ? '' : 's'}`}
              {bestStreak > 1 && ` · Best streak ${bestStreak}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              onClick={startExercise}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
            <button
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm transition cursor-pointer"
            >
              Change Exercise
            </button>
          </div>
        </div>

        {missedCountries.length > 0 && (
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Review Missed</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {missedCountries.map((c) => (
                <div
                  key={c.cca2}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800"
                >
                  <CountryFlag cca2={c.cca2} countryName={c.name} size="sm" />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                      {c.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {c.capital}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // RENDER: EXERCISE 1 — IDENTIFY HIGHLIGHTED COUNTRY ON MAP
  // ============================================================================
  if (mode === 'identify' && currentIdentify) {
    const target = currentIdentify.target;
    const targetCountry = currentIdentify.country;
    const progressPct = Math.round(
      ((currentIdx + (isSubmitted ? 1 : 0)) / Math.max(1, identifyQuestions.length)) * 100
    );

    return (
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Compact HUD */}
        <div className="flex items-center justify-between text-xs font-semibold">
          <button
            onClick={() => setPhase('setup')}
            className="px-2.5 py-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            ← Exercises
          </button>

          <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300 tabular-nums">
            <span className="text-slate-400 dark:text-slate-500">{region}</span>
            <span>
              {currentIdx + 1}/{identifyQuestions.length}
            </span>
            <span className="text-emerald-600 dark:text-emerald-400">{score} pts</span>
            {streak > 1 && (
              <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                <Flame className="w-3.5 h-3.5" />
                {streak}
              </span>
            )}
          </div>
        </div>

        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-sky-600 dark:bg-sky-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Map Canvas */}
        <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-sky-50/70 dark:bg-[#081226]">
          <div className="absolute top-3 left-3 z-10 px-3 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
            Which country is highlighted?
          </div>

          <div className="absolute top-3 right-3 z-10 flex items-center gap-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200 dark:border-slate-800 rounded-xl p-1">
            <button
              onClick={() => setZoom((z) => Math.min(3.5, +(z + 0.75).toFixed(2)))}
              title="Zoom in on highlighted country"
              className="p-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(1, +(z - 0.75).toFixed(2)))}
              title="Zoom out"
              className="p-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
          </div>

          <svg viewBox={mapViewBox} className="w-full max-h-[380px] aspect-[1000/560] block select-none">
            {projectedAll.map((item) => {
              const isTarget = item.ccn3 === target.ccn3;
              let cls =
                'fill-slate-200/80 dark:fill-slate-800/55 stroke-slate-300/80 dark:stroke-slate-700/60';
              if (isTarget) {
                cls = isSubmitted
                  ? wasCorrect
                    ? 'fill-emerald-500 stroke-white dark:stroke-slate-950'
                    : 'fill-rose-500 stroke-white dark:stroke-slate-950'
                  : 'fill-sky-500 dark:fill-sky-400 stroke-sky-800 dark:stroke-white';
              } else if (item.inRegion) {
                cls =
                  'fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700';
              }
              return (
                <path
                  key={item.ccn3}
                  d={item.pathD}
                  strokeWidth={isTarget ? 1.5 / zoom : 0.65 / zoom}
                  className={`transition-colors duration-150 ${cls}`}
                />
              );
            })}

            {/* Pulsing beacon ring for tiny nations/islands */}
            {target.isTinyOnMap && (
              <g pointerEvents="none">
                <circle
                  cx={target.anchor[0]}
                  cy={target.anchor[1]}
                  r={14 / zoom}
                  className="fill-sky-500/20 stroke-sky-500 dark:stroke-sky-400 animate-pulse"
                  strokeWidth={2 / zoom}
                />
                <circle
                  cx={target.anchor[0]}
                  cy={target.anchor[1]}
                  r={4.5 / zoom}
                  className={
                    isSubmitted
                      ? wasCorrect
                        ? 'fill-emerald-500'
                        : 'fill-rose-500'
                      : 'fill-sky-600 dark:fill-sky-300'
                  }
                />
              </g>
            )}
          </svg>
        </div>

        {/* Answer Controls */}
        <div className="bg-white dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          {identifyFormat === 'multiple-choice' ? (
            <div className="grid grid-cols-2 gap-3">
              {currentIdentify.options.map((opt) => {
                const isTarget = opt.cca2 === targetCountry.cca2;
                const isSelected = selectedChoiceCca2 === opt.cca2;

                let btnStyle =
                  'bg-slate-50/80 dark:bg-slate-950/70 border-slate-200 dark:border-slate-800 hover:border-sky-500 text-slate-900 dark:text-slate-100';
                if (isSubmitted) {
                  if (isTarget) {
                    btnStyle =
                      'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                  } else if (isSelected && !isTarget) {
                    btnStyle =
                      'bg-rose-50 dark:bg-rose-500/20 border-rose-500 text-rose-800 dark:text-rose-200';
                  } else {
                    btnStyle =
                      'bg-slate-50/40 dark:bg-slate-950/40 border-slate-200/60 dark:border-slate-800/60 text-slate-400 opacity-60';
                  }
                }

                return (
                  <button
                    key={opt.cca2}
                    disabled={isSubmitted}
                    onClick={() => handleIdentifyChoice(opt)}
                    className={`p-3.5 rounded-xl border-2 text-left transition flex items-center justify-between gap-2 cursor-pointer ${btnStyle}`}
                  >
                    <span className="font-semibold text-sm sm:text-base truncate">{opt.name}</span>
                    {isSubmitted && isTarget && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                    )}
                    {isSubmitted && isSelected && !isTarget && (
                      <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <form onSubmit={handleIdentifyTypeSubmit} className="space-y-3 max-w-md mx-auto">
              <input
                ref={inputRef}
                type="text"
                disabled={isSubmitted}
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="Type the highlighted country..."
                className={`w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border-2 text-base text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none transition ${
                  !isSubmitted
                    ? 'border-slate-300 dark:border-slate-700 focus:border-sky-500'
                    : wasCorrect
                    ? 'border-emerald-500'
                    : 'border-rose-500'
                }`}
              />
              {!isSubmitted && (
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={handleGiveUpIdentify}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    Reveal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm cursor-pointer"
                  >
                    Check
                  </button>
                </div>
              )}
            </form>
          )}

          {isSubmitted && (
            <div
              className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                wasCorrect
                  ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200'
              }`}
            >
              <div className="flex items-center gap-2.5 text-sm">
                <CountryFlag
                  cca2={targetCountry.cca2}
                  countryName={targetCountry.name}
                  size="sm"
                />
                <div>
                  <span className="font-bold">{targetCountry.name}</span>
                  <span className="text-xs opacity-80 ml-2">Capital: {targetCountry.capital}</span>
                </div>
              </div>
              <button
                onClick={handleNextIdentify}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold text-xs transition cursor-pointer shrink-0"
              >
                {currentIdx + 1 < identifyQuestions.length ? 'Next' : 'Results'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER: EXERCISE 4 — NAME THE ISOLATED COUNTRY SHAPES
  // ============================================================================
  if (mode === 'label-shapes') {
    const remainingIds = trayOrder.filter((id) => !placedSet.has(id));
    const progressPct = Math.round((placedSet.size / Math.max(1, puzzleTargets.length)) * 100);

    return (
      <div className="max-w-5xl mx-auto space-y-4 select-none">
        {/* Compact HUD */}
        <div className="flex items-center justify-between gap-3 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPhase('setup')}
              className="px-2.5 py-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              ← Exercises
            </button>
            <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">
              {labelShapesFormat === 'drag'
                ? 'Drag each name onto its country shape (or click both)'
                : 'Type the country name for each shape'}
            </span>
          </div>

          <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300 tabular-nums">
            <span>
              {placedSet.size}/{puzzleTargets.length}
            </span>
            {labelShapesFormat === 'drag' && (
              <button
                onClick={triggerHint}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/12 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 transition cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                Hint
              </button>
            )}
          </div>
        </div>

        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-sky-600 dark:bg-sky-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Name Chips Tray (for Drag mode) */}
        {labelShapesFormat === 'drag' && (
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center gap-2">
            {remainingIds.length === 0 ? (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                All shapes named!
              </span>
            ) : (
              remainingIds.map((ccn3) => {
                const item = puzzleTargets.find((t) => t.ccn3 === ccn3);
                if (!item?.country) return null;
                const isSel = selectedCcn3 === ccn3;
                const isBeingDragged = dragState?.isDragging && dragState.ccn3 === ccn3;
                return (
                  <button
                    key={ccn3}
                    onPointerDown={(e) => beginDrag(e, ccn3, item.country!)}
                    className={`px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition touch-none cursor-grab active:cursor-grabbing ${
                      isBeingDragged
                        ? 'opacity-35 border-dashed border-sky-400'
                        : isSel
                        ? 'bg-sky-600 border-sky-600 text-white shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-sky-400 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {item.country.name}
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* Country Shapes Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {puzzleTargets.map((item) => {
            const shape = puzzleShapes[item.ccn3];
            const isPlaced = placedSet.has(item.ccn3);
            const isHovered = hoveredDropCcn3 === item.ccn3;
            const isHinted = hintCcn3 === item.ccn3;
            const isWrong = wrongFlashCcn3 === item.ccn3;

            return (
              <div
                key={item.ccn3}
                data-drop-ccn3={item.ccn3}
                onClick={() => {
                  if (labelShapesFormat === 'drag' && selectedCcn3 && !isPlaced) {
                    attemptPlace(selectedCcn3, item.ccn3);
                  }
                }}
                className={`rounded-2xl p-4 border-2 transition flex flex-col items-center justify-between gap-3 ${
                  isPlaced
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-500/70'
                    : isWrong
                    ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-500'
                    : isHovered
                    ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-500 scale-[1.01]'
                    : isHinted
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-400 animate-pulse'
                    : 'bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                } ${labelShapesFormat === 'drag' && selectedCcn3 && !isPlaced ? 'cursor-pointer' : ''}`}
              >
                <div className="w-full aspect-square max-h-40 flex items-center justify-center pointer-events-none">
                  {shape && (
                    <svg viewBox="0 0 200 200" className="w-full h-full">
                      <path
                        d={shape.shapePathD}
                        className={`transition-colors ${
                          isPlaced
                            ? 'fill-emerald-500/85 stroke-emerald-700 dark:stroke-emerald-300'
                            : isHovered
                            ? 'fill-sky-500 stroke-sky-700 dark:stroke-sky-200'
                            : 'fill-slate-700/80 dark:fill-sky-400/80 stroke-slate-900/30 dark:stroke-sky-200/40'
                        }`}
                        strokeWidth={1.5}
                      />
                    </svg>
                  )}
                </div>

                {isPlaced && item.country ? (
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    <CountryFlag cca2={item.country.cca2} countryName={item.country.name} size="xs" />
                    <span className="truncate">{item.country.name}</span>
                  </div>
                ) : labelShapesFormat === 'type' ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleShapeTypeCheck(item);
                    }}
                    className="w-full flex gap-1.5"
                  >
                    <input
                      type="text"
                      value={shapeInputs[item.ccn3] || ''}
                      onChange={(e) => {
                        setShapeInputs((prev) => ({ ...prev, [item.ccn3]: e.target.value }));
                        if (shapeErrors[item.ccn3]) {
                          setShapeErrors((prev) => ({ ...prev, [item.ccn3]: false }));
                        }
                      }}
                      placeholder="Country name..."
                      className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border text-xs text-slate-900 dark:text-white focus:outline-none ${
                        shapeErrors[item.ccn3]
                          ? 'border-rose-500'
                          : 'border-slate-300 dark:border-slate-700 focus:border-sky-500'
                      }`}
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      OK
                    </button>
                  </form>
                ) : (
                  <div className="text-xs font-medium text-slate-400 dark:text-slate-500">
                    Drop name here
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Floating Drag Chip Ghost */}
        {dragState?.isDragging && (
          <div
            className="fixed z-50 pointer-events-none px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs sm:text-sm font-semibold shadow-xl -translate-x-1/2 -translate-y-1/2"
            style={{ left: dragState.clientX, top: dragState.clientY }}
          >
            {dragState.country.name}
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // RENDER: EXERCISES 2 & 3 — DRAG SHAPES TO MAP & DRAG NAMES TO MAP
  // ============================================================================
  const targetCcn3Set = new Set(puzzleTargets.map((t) => t.ccn3));
  const remainingIds = trayOrder.filter((id) => !placedSet.has(id));
  const progressPct = Math.round((placedSet.size / Math.max(1, puzzleTargets.length)) * 100);
  const draggedShape = dragState ? puzzleShapes[dragState.ccn3] : null;

  return (
    <div className="max-w-5xl mx-auto space-y-4 select-none">
      {/* Compact HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPhase('setup')}
            className="px-2.5 py-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            ← Exercises
          </button>
          <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">
            {mode === 'drag-shapes'
              ? 'Drag each country shape into its dashed slot on the map'
              : 'Drag each country name onto its highlighted spot on the map'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'drag-shapes' && (
            <button
              onClick={() => setShowShapeLabels((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
            >
              {showShapeLabels ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showShapeLabels ? 'Hide Names' : 'Show Names'}
            </button>
          )}
          {mode === 'drag-names' && (
            <button
              onClick={() => setShowChipFlags((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
            >
              {showChipFlags ? 'Hide Flags' : 'Show Flags'}
            </button>
          )}
          <button
            onClick={triggerHint}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/12 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 transition cursor-pointer"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            Hint
          </button>
          <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 tabular-nums">
            {placedSet.size}/{puzzleTargets.length}
          </span>
        </div>
      </div>

      <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-sky-600 dark:bg-sky-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Interactive Drop-Target Map */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-sky-50/70 dark:bg-[#081226]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          className="w-full max-h-[430px] aspect-[1000/560] block touch-none"
        >
          {projectedAll.map((item) => {
            const isTarget = targetCcn3Set.has(item.ccn3);
            const isPlaced = placedSet.has(item.ccn3);
            const isHovered = hoveredDropCcn3 === item.ccn3;
            const isHinted = hintCcn3 === item.ccn3;
            const isWrong = wrongFlashCcn3 === item.ccn3;

            let cls =
              'fill-slate-200/75 dark:fill-slate-800/45 stroke-slate-300/75 dark:stroke-slate-700/50';
            let dashArray: string | undefined;

            if (isTarget) {
              if (isPlaced) {
                cls = 'fill-emerald-500/90 dark:fill-emerald-500/80 stroke-white dark:stroke-slate-950';
              } else if (isWrong) {
                cls = 'fill-rose-400/70 dark:fill-rose-500/50 stroke-rose-600';
              } else if (isHovered) {
                cls = 'fill-sky-400/75 dark:fill-sky-500/55 stroke-sky-700 dark:stroke-sky-200';
              } else if (isHinted) {
                cls = 'fill-amber-300/75 dark:fill-amber-500/45 stroke-amber-600 animate-pulse';
              } else if (mode === 'drag-shapes') {
                // Empty dashed cavity slot for puzzle piece
                cls =
                  'fill-sky-100/70 dark:fill-sky-950/55 stroke-sky-500/80 dark:stroke-sky-400/75';
                dashArray = '4 3';
              } else {
                // Highlighted target for drag-names
                cls =
                  'fill-sky-200/85 dark:fill-sky-900/65 stroke-sky-500/80 dark:stroke-sky-400/75';
              }
            } else if (item.inRegion) {
              cls =
                'fill-white/85 dark:fill-slate-800/70 stroke-slate-300/90 dark:stroke-slate-700/70';
            }

            return (
              <path
                key={item.ccn3}
                d={item.pathD}
                data-drop-ccn3={isTarget ? item.ccn3 : undefined}
                strokeWidth={isTarget ? (isHovered ? 1.8 : 1.1) : 0.6}
                strokeDasharray={dashArray}
                onClick={() => {
                  if (isTarget && !isPlaced && selectedCcn3) {
                    attemptPlace(selectedCcn3, item.ccn3);
                  }
                }}
                className={`transition-colors duration-100 ${cls} ${
                  isTarget && !isPlaced ? 'cursor-pointer' : ''
                }`}
              />
            );
          })}

          {/* Crisp labels on placed countries */}
          {puzzleTargets.map((item) => {
            if (!placedSet.has(item.ccn3) || !item.country) return null;
            return (
              <g key={`lbl-${item.ccn3}`} pointerEvents="none">
                <text
                  x={item.anchor[0]}
                  y={item.anchor[1]}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-slate-900 dark:fill-white text-[10px] font-bold"
                  style={{
                    paintOrder: 'stroke',
                    stroke: 'rgba(15, 23, 42, 0.55)',
                    strokeWidth: 2.5,
                    strokeLinejoin: 'round',
                    fill: '#ffffff',
                  }}
                >
                  {item.country.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Draggable Pieces Tray */}
      <div className="bg-white dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
        {remainingIds.length === 0 ? (
          <div className="text-center py-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
            All countries placed!
          </div>
        ) : mode === 'drag-shapes' ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5">
            {remainingIds.map((ccn3) => {
              const item = puzzleTargets.find((t) => t.ccn3 === ccn3);
              const shape = puzzleShapes[ccn3];
              if (!item?.country || !shape) return null;
              const isSel = selectedCcn3 === ccn3;
              const isBeingDragged = dragState?.isDragging && dragState.ccn3 === ccn3;

              return (
                <button
                  key={ccn3}
                  onPointerDown={(e) => beginDrag(e, ccn3, item.country!)}
                  className={`p-2.5 rounded-xl border-2 transition flex flex-col items-center justify-center gap-1.5 touch-none cursor-grab active:cursor-grabbing ${
                    isBeingDragged
                      ? 'opacity-30 border-dashed border-sky-400'
                      : isSel
                      ? 'bg-sky-50 dark:bg-sky-500/20 border-sky-500 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-950/70 border-slate-200 dark:border-slate-800 hover:border-sky-400'
                  }`}
                >
                  <svg viewBox="0 0 200 200" className="w-14 h-14 pointer-events-none">
                    <path
                      d={shape.shapePathD}
                      className="fill-sky-600 dark:fill-sky-400 stroke-sky-900/30 dark:stroke-sky-200/40"
                      strokeWidth={2}
                    />
                  </svg>
                  {showShapeLabels && (
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate w-full text-center">
                      {item.country.name}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {remainingIds.map((ccn3) => {
              const item = puzzleTargets.find((t) => t.ccn3 === ccn3);
              if (!item?.country) return null;
              const isSel = selectedCcn3 === ccn3;
              const isBeingDragged = dragState?.isDragging && dragState.ccn3 === ccn3;

              return (
                <button
                  key={ccn3}
                  onPointerDown={(e) => beginDrag(e, ccn3, item.country!)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition touch-none cursor-grab active:cursor-grabbing ${
                    isBeingDragged
                      ? 'opacity-35 border-dashed border-sky-400'
                      : isSel
                      ? 'bg-sky-600 border-sky-600 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-sky-400 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {showChipFlags && (
                    <CountryFlag
                      cca2={item.country.cca2}
                      countryName={item.country.name}
                      size="xs"
                    />
                  )}
                  {item.country.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Drag Floating Ghost */}
      {dragState?.isDragging && (
        mode === 'drag-shapes' && draggedShape ? (
          <div
            className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 drop-shadow-xl"
            style={{ left: dragState.clientX, top: dragState.clientY }}
          >
            <svg
              width={Math.max(36, draggedShape.mapScaleWidth * dragState.svgScale)}
              height={Math.max(36, draggedShape.mapScaleHeight * dragState.svgScale)}
              viewBox={`${draggedShape.mapOrigin[0] - 4} ${draggedShape.mapOrigin[1] - 4} ${
                draggedShape.mapScaleWidth + 8
              } ${draggedShape.mapScaleHeight + 8}`}
              className="overflow-visible"
            >
              <path
                d={draggedShape.mapScalePathD}
                className="fill-sky-500/85 stroke-white dark:stroke-slate-950"
                strokeWidth={1.5}
              />
            </svg>
          </div>
        ) : (
          <div
            className="fixed z-50 pointer-events-none px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs sm:text-sm font-semibold shadow-xl -translate-x-1/2 -translate-y-1/2"
            style={{ left: dragState.clientX, top: dragState.clientY }}
          >
            {dragState.country.name}
          </div>
        )
      )}
    </div>
  );
};
