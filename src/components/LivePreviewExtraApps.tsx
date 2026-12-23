import React, { useState } from 'react';
import {
  Globe,
  Wind,
  Thermometer,
  Activity,
  ShoppingBag,
  Store,
  ShieldCheck,
  Receipt,
  Truck,
  Package,
  AlertTriangle,
  CheckCircle2,
  Search,
  Trophy,
  Zap,
  Sparkles,
  RotateCcw,
  Layers,
} from 'lucide-react';
import type { Project } from '../types/portfolio';
import type { PreviewViewport } from './LivePreviewModal';

/* -------------------------------------------------------------------------- */
/* AETHERGRID — Planetary & Urban Environmental Intelligence (Demo Sandbox)   */
/* -------------------------------------------------------------------------- */

export const AethergridSimulatedApp: React.FC<{ viewport: PreviewViewport }> = ({ viewport }) => {
  const [region, setRegion] = useState<'delhi' | 'mumbai' | 'bengaluru'>('delhi');
  const [layer, setLayer] = useState<'aqi' | 'heat' | 'wind'>('aqi');

  const regions = {
    delhi: {
      name: 'Delhi NCR Corridor',
      aqi: 142,
      status: 'Moderate Advisory',
      temp: '29°C',
      wind: '11 km/h NW',
      summary: 'Elevated particulate dispersion expected in evening peak hours; indoor filtration advised for sensitive groups.',
      riskBar: 62,
    },
    mumbai: {
      name: 'Mumbai Coastal Zone',
      aqi: 68,
      status: 'Satisfactory',
      temp: '31°C',
      wind: '19 km/h WSW',
      summary: 'Strong sea breeze keeps coastal particulate concentrations low with high humidity near shoreline wards.',
      riskBar: 34,
    },
    bengaluru: {
      name: 'Bengaluru Urban Basin',
      aqi: 54,
      status: 'Good Air Quality',
      temp: '24°C',
      wind: '14 km/h E',
      summary: 'Balanced thermal canopy and steady cross-ventilation sustain favorable outdoor visibility across corridors.',
      riskBar: 24,
    },
  };

  const active = regions[region];
  const isCompact = viewport === 'mobile';

  return (
    <div className="p-4 sm:p-6 space-y-5 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-cyan-600 text-white flex items-center justify-center">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-bold">AETHERGRID Environmental View</div>
            <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
              Interactive Telemetry Demo Snapshot
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {([
            { id: 'delhi', label: 'Delhi NCR' },
            { id: 'mumbai', label: 'Mumbai' },
            { id: 'bengaluru', label: 'Bengaluru' },
          ] as const).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRegion(r.id)}
              className={`px-2.5 py-1 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
                region === r.id
                  ? 'bg-cyan-600 text-white border-cyan-500 font-semibold'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-cyan-400/60'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className={`grid gap-3 ${isCompact ? 'grid-cols-1' : 'grid-cols-3'}`}>
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-cyan-700 dark:text-cyan-400">
            <Activity className="w-3.5 h-3.5" />
            <span>Air Quality Index</span>
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums">{active.aqi}</div>
          <div className="text-xs text-slate-600 dark:text-slate-400">{active.status}</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-amber-700 dark:text-amber-400">
            <Thermometer className="w-3.5 h-3.5" />
            <span>Surface Temp</span>
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums">{active.temp}</div>
          <div className="text-xs text-slate-600 dark:text-slate-400">Urban canopy baseline</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-indigo-700 dark:text-indigo-400">
            <Wind className="w-3.5 h-3.5" />
            <span>Wind Vector</span>
          </div>
          <div className="text-xl font-bold font-mono">{active.wind}</div>
          <div className="text-xs text-slate-600 dark:text-slate-400">Surface dispersion stream</div>
        </div>
      </div>

      <div className="p-4 rounded-xl bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/60 text-slate-100 border border-cyan-500/30 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-mono uppercase tracking-wider text-cyan-300 font-semibold">
            {active.name} · Grounded Risk Brief
          </div>
          <div className="flex items-center gap-1">
            {([
              { id: 'aqi', label: 'AQI' },
              { id: 'heat', label: 'Heat' },
              { id: 'wind', label: 'Wind' },
            ] as const).map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLayer(l.id)}
                className={`px-2 py-0.5 text-[11px] font-mono rounded border cursor-pointer ${
                  layer === l.id
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200 font-semibold'
                    : 'bg-slate-900/60 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{active.summary}</p>
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-mono text-slate-400">
            <span>Composite Exposure Score ({layer.toUpperCase()} layer)</span>
            <span className="text-cyan-300">{active.riskBar}/100</span>
          </div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-cyan-400 transition-all duration-300"
              style={{ width: `${active.riskBar}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* NEXORA V3 — AI Multi-Vendor Indian Marketplace (Demo Sandbox)              */
/* -------------------------------------------------------------------------- */

export const NexoraSimulatedApp: React.FC<{ viewport: PreviewViewport }> = ({ viewport }) => {
  const [portal, setPortal] = useState<'customer' | 'seller' | 'admin'>('customer');
  const [qty, setQty] = useState(2);
  const [step, setStep] = useState(2);

  const unitPrice = 1499;
  const subtotal = unitPrice * qty;
  const gst = Math.round(subtotal * 0.18);
  const total = subtotal + gst;

  const trackingSteps = ['Placed', 'Packed', 'BlueDart Transit', 'Delivered'];
  const isCompact = viewport === 'mobile';

  return (
    <div className="p-4 sm:p-6 space-y-5 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-bold">NEXORA V3 Marketplace</div>
            <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
              Multi-Vendor INR GST &amp; Logistics Demo
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {([
            { id: 'customer', label: 'Customer', icon: ShoppingBag },
            { id: 'seller', label: 'Seller', icon: Store },
            { id: 'admin', label: 'Admin', icon: ShieldCheck },
          ] as const).map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPortal(p.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono rounded-lg border cursor-pointer ${
                  portal === p.id
                    ? 'bg-indigo-600 text-white border-indigo-500 font-semibold'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={`grid gap-4 ${isCompact ? 'grid-cols-1' : 'grid-cols-2'}`}>
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-indigo-700 dark:text-indigo-400 font-semibold inline-flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" />
              <span>INR GST Invoice Preview</span>
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              {portal.toUpperCase()} VIEW
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">NOVA Wireless Headset</span>
            <div className="inline-flex items-center gap-2 font-mono">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-6 h-6 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                aria-label="Decrease quantity"
              >
                -
              </button>
              <span>{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(9, q + 1))}
                className="w-6 h-6 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1 text-xs font-mono">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Subtotal</span>
              <span>₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>GST (18%)</span>
              <span>₹{gst.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1">
              <span>Payable Total</span>
              <span>₹{total.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-emerald-700 dark:text-emerald-400 font-semibold inline-flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" />
              <span>BlueDart Order Tracking</span>
            </span>
            <button
              type="button"
              onClick={() => setStep((s) => (s + 1) % trackingSteps.length)}
              className="text-[11px] font-mono text-indigo-600 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              Advance Stage
            </button>
          </div>
          <div className="space-y-2">
            {trackingSteps.map((label, idx) => {
              const done = idx <= step;
              return (
                <div key={label} className="flex items-center gap-2.5 text-xs">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      done ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)]' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  />
                  <span className={done ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-500'}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* TRACENEST — Product Safety, Recall Intelligence & Inventory (Demo Sandbox) */
/* -------------------------------------------------------------------------- */

export const TracenestSimulatedApp: React.FC<{ viewport: PreviewViewport }> = () => {
  const [filter, setFilter] = useState<'all' | 'safe' | 'recall'>('all');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState([
    { id: 'i1', name: 'Ceramic Space Heater', brand: 'Demo Home', status: 'recall' as const, note: 'Batch check recommended' },
    { id: 'i2', name: 'USB-C 65W Travel Adapter', brand: 'VoltSample', status: 'safe' as const, note: 'No active advisories' },
    { id: 'i3', name: 'Stainless Water Kettle', brand: 'KitchenLab', status: 'safe' as const, note: 'Warranty active' },
  ]);

  const toggleStatus = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: item.status === 'safe' ? ('recall' as const) : ('safe' as const),
              note: item.status === 'safe' ? 'Flagged for manual review' : 'Cleared in demo check',
            }
          : item
      )
    );
  };

  const visible = items.filter((item) => {
    const matchesFilter = filter === 'all' || item.status === filter;
    const matchesQuery =
      !query.trim() ||
      item.name.toLowerCase().includes(query.toLowerCase()) ||
      item.brand.toLowerCase().includes(query.toLowerCase());
    return matchesFilter && matchesQuery;
  });

  return (
    <div className="p-4 sm:p-6 space-y-4 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
            <Package className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-bold">TRACENEST Safety Inventory</div>
            <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
              Recall Intelligence &amp; Catalog Demo
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {([
            { id: 'all', label: 'All' },
            { id: 'safe', label: 'Safe' },
            { id: 'recall', label: 'Flagged' },
          ] as const).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-2.5 py-1 text-xs font-mono rounded-lg border cursor-pointer ${
                filter === f.id
                  ? 'bg-emerald-600 text-white border-emerald-500 font-semibold'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter demo inventory items..."
          className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-emerald-500"
        />
      </div>

      <div className="space-y-2.5">
        {visible.map((item) => {
          const isRecall = item.status === 'recall';
          return (
            <div
              key={item.id}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                {isRecall ? (
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-xs sm:text-sm font-semibold">{item.name}</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                    {item.brand} · {item.note}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleStatus(item.id)}
                className={`px-2.5 py-1 text-[11px] font-mono rounded-lg border font-semibold cursor-pointer ${
                  isRecall
                    ? 'bg-amber-500/15 border-amber-400/60 text-amber-800 dark:text-amber-300'
                    : 'bg-emerald-500/15 border-emerald-400/60 text-emerald-800 dark:text-emerald-300'
                }`}
              >
                {isRecall ? 'Mark Safe' : 'Flag Check'}
              </button>
            </div>
          );
        })}
        {visible.length === 0 && (
          <div className="text-center py-6 text-xs text-slate-500 font-mono">
            No demo items match your filter.
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* QuizVerse Nexus — AI Quiz & Live Multiplayer Assessment (Demo Sandbox)     */
/* -------------------------------------------------------------------------- */

const QUIZ_BANK = [
  {
    topic: 'TypeScript',
    question: 'Which utility type makes all properties of an object optional?',
    options: ['Required<T>', 'Partial<T>', 'Readonly<T>', 'Pick<T, K>'],
    answer: 1,
    explanation: 'Partial<T> marks every top-level property as optional for patch updates.',
  },
  {
    topic: 'React',
    question: 'Which hook memoizes a derived value across re-renders?',
    options: ['useEffect', 'useRef', 'useMemo', 'useId'],
    answer: 2,
    explanation: 'useMemo caches the computed result until one of its dependencies changes.',
  },
];

export const QuizverseSimulatedApp: React.FC<{ viewport: PreviewViewport }> = () => {
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  const q = QUIZ_BANK[idx];
  const isCorrect = selected === q.answer;

  const choose = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    if (optIdx === q.answer) setScore((s) => s + 1);
  };

  const next = () => {
    setSelected(null);
    setIdx((prev) => (prev + 1) % QUIZ_BANK.length);
  };

  const reset = () => {
    setIdx(0);
    setSelected(null);
    setScore(0);
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-violet-600 text-white flex items-center justify-center">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-bold">QuizVerse Nexus Arena</div>
            <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
              Interactive Assessment Demo Round
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/50 text-amber-800 dark:text-amber-300 font-semibold">
            <Trophy className="w-3.5 h-3.5" />
            <span>Score: {score}</span>
          </span>
          <button
            type="button"
            onClick={reset}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Reset demo round"
            aria-label="Reset demo round"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between text-[11px] font-mono text-violet-700 dark:text-violet-300 uppercase font-semibold">
          <span>{q.topic}</span>
          <span>Question {idx + 1} / {QUIZ_BANK.length}</span>
        </div>
        <div className="text-sm sm:text-base font-semibold leading-snug">{q.question}</div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          {q.options.map((opt, optIdx) => {
            const chosen = selected === optIdx;
            const correctOpt = selected !== null && optIdx === q.answer;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => choose(optIdx)}
                className={`text-left px-3 py-2 rounded-lg border text-xs font-mono transition-colors cursor-pointer ${
                  correctOpt
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold'
                    : chosen
                      ? 'bg-rose-500/20 border-rose-500 text-rose-900 dark:text-rose-200'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 hover:border-violet-400'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {selected !== null && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className={isCorrect ? 'text-emerald-700 dark:text-emerald-300 font-medium' : 'text-amber-700 dark:text-amber-300 font-medium'}>
              {isCorrect ? 'Correct! ' : 'Not quite — '}{q.explanation}
            </span>
            <button
              type="button"
              onClick={next}
              className="px-3 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer"
            >
              Next Question
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Clean Data-Driven Fallback for any future CMS-added projects               */
/* -------------------------------------------------------------------------- */

export const GenericProjectSimulatedApp: React.FC<{ project: Project }> = ({ project }) => (
  <div className="p-4 sm:p-6 space-y-4 text-slate-900 dark:text-slate-100">
    <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
      <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
        <Layers className="w-4 h-4" />
      </div>
      <div>
        <div className="text-sm font-bold">{project.title}</div>
        <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400">{project.category}</div>
      </div>
    </div>
    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
      {project.description}
    </p>
    {project.features.length > 0 && (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {project.features.slice(0, 4).map((feat) => (
          <div
            key={feat}
            className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs flex items-start gap-2"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
            <span>{feat}</span>
          </div>
        ))}
      </div>
    )}
    <div className="flex flex-wrap gap-1.5 pt-2">
      {project.technologies.slice(0, 8).map((tech) => (
        <span
          key={tech}
          className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300"
        >
          {tech}
        </span>
      ))}
    </div>
  </div>
);
