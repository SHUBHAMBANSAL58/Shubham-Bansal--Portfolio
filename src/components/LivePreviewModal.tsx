import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Monitor,
  Tablet,
  Smartphone,
  RotateCw,
  ExternalLink,
  Lock,
  Sparkles,
  CheckCircle2,
  Circle,
  ShoppingCart,
  Plus,
  Minus,
  Users,
  CalendarCheck,
  Search,
  Kanban,
  ArrowRight,
  Layers,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Share2,
  Check
} from 'lucide-react';
import { Project } from '../types/portfolio';
import { useSavedProjects, buildProjectShareUrl } from '../utils/savedProjects';
import {
  AethergridSimulatedApp,
  NexoraSimulatedApp,
  TracenestSimulatedApp,
  QuizverseSimulatedApp,
  GenericProjectSimulatedApp,
} from './LivePreviewExtraApps';

export type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

interface LivePreviewModalProps {
  project: Project | null;
  onClose: () => void;
  onOpenCaseStudy?: (project: Project) => void;
}

const VIEWPORT_META: Record<
  PreviewViewport,
  { label: string; widthClass: string; dimensions: string }
> = {
  desktop: { label: 'Desktop', widthClass: 'w-full max-w-5xl', dimensions: '1280 × 800' },
  tablet: { label: 'Tablet', widthClass: 'w-full max-w-[768px]', dimensions: '768 × 1024' },
  mobile: { label: 'Mobile', widthClass: 'w-full max-w-[390px]', dimensions: '390 × 844' }
};

/* -------------------------------------------------------------------------- */
/* Simulated Project UIs (Interactive Mockups adapted per viewport breakpoint) */
/* -------------------------------------------------------------------------- */

const SkillSyncSimulatedApp: React.FC<{ viewport: PreviewViewport }> = ({ viewport }) => {
  const [targetRole, setTargetRole] = useState<'fullstack' | 'ai' | 'frontend'>('fullstack');
  const [completedMilestones, setCompletedMilestones] = useState<Record<string, boolean>>({
    m1: true,
    m2: false,
    m3: false
  });

  const roleConfigs = {
    fullstack: {
      title: 'Full Stack Software Engineer',
      readiness: 88,
      matched: ['React 19', 'TypeScript', 'Node.js', 'Express.js', 'REST APIs'],
      gaps: ['Distributed Caching (Redis)', 'Docker Multi-Stage CI'],
      milestones: [
        { id: 'm1', title: 'RESTful Service & Auth Architecture', eta: 'Completed' },
        { id: 'm2', title: 'Containerized Microservice Deployment', eta: 'Week 2' },
        { id: 'm3', title: 'Automated Integration Test Pipeline', eta: 'Week 3' }
      ]
    },
    ai: {
      title: 'AI Systems & LLM Developer',
      readiness: 82,
      matched: ['Python', 'Prompt Orchestration', 'Gemini SDK', 'Search Grounding'],
      gaps: ['Vector Embeddings Tuning', 'Evaluation Benchmarks'],
      milestones: [
        { id: 'm1', title: 'Grounded Multi-Turn AI Orchestration', eta: 'Completed' },
        { id: 'm2', title: 'Semantic Skill Vector Matching', eta: 'Week 2' },
        { id: 'm3', title: 'Retrieval Augmented Generation Pipeline', eta: 'Week 4' }
      ]
    },
    frontend: {
      title: 'Senior Frontend UI Architect',
      readiness: 92,
      matched: ['React.js', 'Tailwind CSS', 'WCAG 2.2 AA', 'Framer Motion'],
      gaps: ['WebAssembly Workers'],
      milestones: [
        { id: 'm1', title: 'Design System Tokens & Dual-Theme Parity', eta: 'Completed' },
        { id: 'm2', title: 'Core Web Vitals & Route Prefetching', eta: 'Week 2' },
        { id: 'm3', title: 'Zero-Runtime CSS Performance Audit', eta: 'Week 3' }
      ]
    }
  };

  const active = roleConfigs[targetRole];
  const completedCount = Object.values(completedMilestones).filter(Boolean).length;
  const dynamicScore = Math.min(99, active.readiness + (completedCount - 1) * 3);

  const toggleMilestone = (id: string) => {
    setCompletedMilestones((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 text-slate-900 dark:text-slate-100">
      {/* Simulated App Nav */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-bold">SkillSync AI Workspace</div>
            <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
              Career Readiness &amp; Gap Simulator
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'fullstack', label: 'Full Stack' },
              { id: 'ai', label: 'AI / LLM' },
              { id: 'frontend', label: 'Frontend' }
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTargetRole(tab.id)}
              className={`px-2.5 py-1 text-[11px] font-mono rounded-lg border transition-colors cursor-pointer ${
                targetRole === tab.id
                  ? 'bg-indigo-600 text-white border-indigo-500 font-semibold'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Responsive Grid */}
      <div
        className={`grid gap-4 ${
          viewport === 'mobile'
            ? 'grid-cols-1'
            : viewport === 'tablet'
            ? 'grid-cols-1 md:grid-cols-2'
            : 'grid-cols-1 lg:grid-cols-3'
        }`}
      >
        {/* Readiness Score Card */}
        <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 space-y-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-700 dark:text-indigo-300 font-semibold">
            Target Role Match
          </span>
          <div className="text-base font-bold">{active.title}</div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-indigo-700 dark:text-cyan-300 font-mono">
              {dynamicScore}%
            </span>
            <span className="text-xs text-slate-600 dark:text-slate-400">readiness index</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-600 to-cyan-500 transition-all duration-300"
              style={{ width: `${dynamicScore}%` }}
            />
          </div>
          <div className="pt-1 flex flex-wrap gap-1.5">
            {active.matched.map((s) => (
              <span
                key={s}
                className="px-2 py-0.5 text-[10px] font-mono rounded bg-white dark:bg-slate-900 border border-indigo-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              >
                ✓ {s}
              </span>
            ))}
          </div>
        </div>

        {/* Skill Gap Diagnosis */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-300 font-semibold">
            Priority Growth Targets
          </span>
          <ul className="space-y-2">
            {active.gaps.map((gap) => (
              <li
                key={gap}
                className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center justify-between gap-2"
              >
                <span>{gap}</span>
                <span className="text-[10px] font-mono text-amber-700 dark:text-amber-300 font-semibold">
                  Queued
                </span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            Click milestones to simulate completion and watch readiness update live.
          </p>
        </div>

        {/* Interactive Learning Roadmap */}
        <div
          className={`p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3 ${
            viewport === 'tablet' ? 'md:col-span-2' : ''
          }`}
        >
          <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold">
            Interactive Milestone Graph
          </span>
          <div className="space-y-2">
            {active.milestones.map((m) => {
              const done = Boolean(completedMilestones[m.id]);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMilestone(m.id)}
                  className={`w-full text-left p-2.5 rounded-lg border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    done
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700/70'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className={`text-xs font-medium truncate ${done ? 'line-through opacity-75' : ''}`}>
                      {m.title}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-600 dark:text-slate-400 shrink-0">
                    {done ? 'Done' : m.eta}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface KanbanTask {
  id: string;
  title: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'todo' | 'in_progress' | 'done';
}

const KanbanSimulatedApp: React.FC<{ viewport: PreviewViewport }> = ({ viewport }) => {
  const [tasks, setTasks] = useState<KanbanTask[]>([
    { id: 't1', title: 'Design Sprint API Schema', priority: 'HIGH', status: 'done' },
    { id: 't2', title: 'Optimistic Drag & State Sync', priority: 'HIGH', status: 'in_progress' },
    { id: 't3', title: 'Milestone Burndown Analytics', priority: 'MEDIUM', status: 'todo' },
    { id: 't4', title: 'Express Rate Limit Middleware', priority: 'LOW', status: 'todo' }
  ]);

  const advanceTask = (id: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== id) return task;
        const nextStatus =
          task.status === 'todo'
            ? 'in_progress'
            : task.status === 'in_progress'
            ? 'done'
            : 'todo';
        return { ...task, status: nextStatus };
      })
    );
  };

  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const progressPct = Math.round((doneCount / tasks.length) * 100);

  const columns: Array<{ key: KanbanTask['status']; title: string }> = [
    { key: 'todo', title: 'To Do' },
    { key: 'in_progress', title: 'In Progress' },
    { key: 'done', title: 'Done' }
  ];

  return (
    <div className="p-4 sm:p-6 space-y-5 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-cyan-600 text-white flex items-center justify-center">
            <Kanban className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-bold">Agile Sprint #14 Board</div>
            <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
              Click any card&apos;s Move button to cycle status
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs font-mono font-semibold text-indigo-700 dark:text-cyan-300">
            Sprint Velocity: {progressPct}%
          </span>
          <div className="w-24 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      <div
        className={`grid gap-3.5 ${
          viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'
        }`}
      >
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.key);
          return (
            <div
              key={col.key}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs font-mono font-semibold pb-1 border-b border-slate-200 dark:border-slate-800">
                <span>{col.title}</span>
                <span className="text-slate-600 dark:text-slate-400">{colTasks.length}</span>
              </div>

              {colTasks.length === 0 ? (
                <div className="py-6 text-center text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  No tasks in {col.title}
                </div>
              ) : (
                colTasks.map((task) => (
                  <div
                    key={task.id}
                    className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-mono font-bold ${
                          task.priority === 'HIGH'
                            ? 'text-rose-600 dark:text-rose-400'
                            : task.priority === 'MEDIUM'
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {task.priority}
                      </span>
                      <button
                        type="button"
                        onClick={() => advanceTask(task.id)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono rounded bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900 cursor-pointer"
                      >
                        <span>Move</span>
                        <ArrowRight className="w-2.5 h-2.5" />
                      </button>
                    </div>
                    <div className="text-xs font-semibold">{task.title}</div>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const EcommerceSimulatedApp: React.FC<{ viewport: PreviewViewport }> = ({ viewport }) => {
  const [category, setCategory] = useState<string>('All');
  const [cart, setCart] = useState<Record<string, number>>({ p1: 1 });

  const products = [
    { id: 'p1', name: 'Mechanical Tactile Keyboard', price: 89, category: 'Peripherals' },
    { id: 'p2', name: 'Studio ANC Headphones', price: 149, category: 'Audio' },
    { id: 'p3', name: 'USB-C NVMe Enclosure', price: 42, category: 'Accessories' },
    { id: 'p4', name: 'Ergonomic Vertical Mouse', price: 59, category: 'Peripherals' }
  ];

  const filteredProducts =
    category === 'All' ? products : products.filter((p) => p.category === category);

  const totalItems = Object.values(cart).reduce((sum, q) => sum + q, 0);
  const totalPrice = products.reduce((sum, p) => sum + (cart[p.id] || 0) * p.price, 0);

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => ({
      ...prev,
      [id]: Math.max(0, (prev[id] || 0) + delta)
    }));
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-sm font-bold">Minimalist DevGear Store</div>
          <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
            SQLite Cart Session Simulator
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-mono font-semibold">
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>{totalItems} items</span>
          <span aria-hidden="true">·</span>
          <span>${totalPrice}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {['All', 'Peripherals', 'Audio', 'Accessories'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-2.5 py-1 text-[11px] font-mono rounded-lg border transition-colors cursor-pointer ${
              category === cat
                ? 'bg-indigo-600 text-white border-indigo-500 font-semibold'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div
        className={`grid gap-3.5 ${
          viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {filteredProducts.map((item) => {
          const qty = cart[item.id] || 0;
          return (
            <div
              key={item.id}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase text-cyan-700 dark:text-cyan-400 font-semibold">
                  {item.category}
                </div>
                <div className="text-xs sm:text-sm font-bold truncate">{item.name}</div>
                <div className="text-xs font-mono font-semibold text-indigo-700 dark:text-indigo-300 mt-0.5">
                  ${item.price}
                </div>
              </div>

              {qty === 0 ? (
                <button
                  type="button"
                  onClick={() => updateQty(item.id, 1)}
                  className="px-2.5 py-1.5 text-[11px] font-mono font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shrink-0 cursor-pointer"
                >
                  Add to Cart
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg p-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, -1)}
                    aria-label={`Remove one ${item.name}`}
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-xs font-mono font-bold px-1">{qty}</span>
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, 1)}
                    aria-label={`Add one ${item.name}`}
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const HrmsSimulatedApp: React.FC<{ viewport: PreviewViewport }> = ({ viewport }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [leaveApproved, setLeaveApproved] = useState(false);

  const staff = [
    { id: 'e1', name: 'Aarav Sharma', role: 'Backend Lead', dept: 'Engineering', status: 'Present' },
    { id: 'e2', name: 'Priya Verma', role: 'UI/UX Designer', dept: 'Product', status: 'Present' },
    { id: 'e3', name: 'Rohan Mehta', role: 'QA Engineer', dept: 'Engineering', status: 'Remote' },
    { id: 'e4', name: 'Neha Kapoor', role: 'People Ops', dept: 'HR', status: 'Present' }
  ];

  const matchingStaff = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return staff;
    return staff.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.dept.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q)
    );
  }, [searchTerm]);

  return (
    <div className="p-4 sm:p-6 space-y-5 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-bold">Enterprise HRMS Portal</div>
            <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
              RBAC Staff Directory &amp; Attendance Console
            </div>
          </div>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter staff or dept..."
            aria-label="Filter simulated staff directory"
            className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Pending Leave Approval Banner */}
      <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CalendarCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <div className="text-xs">
            <span className="font-semibold">Pending Leave Request:</span> Rohan Mehta (2 Days Annual Leave)
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLeaveApproved((prev) => !prev)}
          className={`px-3 py-1 text-[11px] font-mono font-semibold rounded-lg transition-colors cursor-pointer ${
            leaveApproved
              ? 'bg-emerald-600 text-white'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white'
          }`}
        >
          {leaveApproved ? '✓ Approved' : 'Approve Request'}
        </button>
      </div>

      <div
        className={`grid gap-3 ${
          viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {matchingStaff.map((member) => (
          <div
            key={member.id}
            className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
          >
            <div>
              <div className="text-xs sm:text-sm font-bold">{member.name}</div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400">
                {member.role} · {member.dept}
              </div>
            </div>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
              {member.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Main LivePreviewModal Shell                                                */
/* -------------------------------------------------------------------------- */

export const LivePreviewModal: React.FC<LivePreviewModalProps> = ({
  project,
  onClose,
  onOpenCaseStudy
}) => {
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [isReloading, setIsReloading] = useState<boolean>(false);
  const [shareCopied, setShareCopied] = useState<boolean>(false);
  const { savedIds, toggleSaved } = useSavedProjects();
  const isSaved = Boolean(project && savedIds.includes(project.id));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (project) {
      setViewport('desktop');
      setShareCopied(false);
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [project, onClose]);

  const handleCopyShareLink = async () => {
    if (!project || typeof window === 'undefined') return;
    const url = buildProjectShareUrl(window.location.origin, project.id);
    if (!url) return;
    let copied = false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch {
      // Fallback below
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2000);
    }
  };

  const handleSimulatedReload = () => {
    setIsReloading(true);
    setTimeout(() => setIsReloading(false), 380);
  };

  if (typeof document === 'undefined') return null;

  const viewportConfig = VIEWPORT_META[viewport];

  return createPortal(
    <AnimatePresence>
      {project && (
        <motion.div
          key="live-preview-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/80 backdrop-blur-md"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="live-preview-modal-title"
        >
          <motion.div
            key="live-preview-dialog"
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-6xl max-h-[92vh] bg-slate-100 dark:bg-[#090d1c] border border-slate-300 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Toolbar: Browser Title, Responsive Device Switcher, Actions */}
            <div className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500/85" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/85" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/85" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <h2
                      id="live-preview-modal-title"
                      className="text-sm font-bold text-slate-900 dark:text-white truncate"
                    >
                      {project.title} — Simulated Live Preview
                    </h2>
                    <span className="text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0">
                      Interactive Sandbox
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                    <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="truncate">https://{project.id}.shubham.local</span>
                  </div>
                </div>
              </div>

              {/* Viewport Switcher (Desktop / Tablet / Mobile) */}
              <div
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                role="group"
                aria-label="Simulated viewport size"
              >
                {(
                  [
                    { id: 'desktop', icon: Monitor, label: 'Desktop' },
                    { id: 'tablet', icon: Tablet, label: 'Tablet' },
                    { id: 'mobile', icon: Smartphone, label: 'Mobile' }
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const active = viewport === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setViewport(mode.id)}
                      aria-pressed={active}
                      aria-label={`${mode.label} viewport`}
                      title={`${mode.label} viewport (${VIEWPORT_META[mode.id].dimensions})`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded-lg transition-colors cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white font-semibold shadow-2xs'
                          : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Action Controls */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden lg:inline text-[11px] font-mono text-slate-600 dark:text-slate-400">
                  {viewportConfig.dimensions}
                </span>

                <button
                  type="button"
                  data-testid="live-preview-bookmark-btn"
                  aria-pressed={isSaved}
                  onClick={() => toggleSaved(project.id)}
                  title={isSaved ? 'Remove from saved shortlist' : 'Save project to shortlist'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    isSaved
                      ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/50 text-amber-800 dark:text-amber-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-400/60 hover:text-amber-700 dark:hover:text-amber-300'
                  }`}
                >
                  {isSaved ? (
                    <BookmarkCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
                </button>

                <button
                  type="button"
                  data-testid="live-preview-share-btn"
                  onClick={handleCopyShareLink}
                  title="Copy direct link to this project case study"
                  aria-label={shareCopied ? 'Project link copied' : `Copy share link for ${project.title}`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    shareCopied
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/50 text-emerald-800 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400/60 hover:text-indigo-700 dark:hover:text-indigo-300'
                  }`}
                >
                  {shareCopied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{shareCopied ? 'Copied!' : 'Share'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSimulatedReload}
                  title="Reload simulated preview"
                  aria-label="Reload simulated preview"
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                >
                  <RotateCw className={`w-4 h-4 ${isReloading ? 'animate-spin text-indigo-600 dark:text-cyan-400' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Live Preview"
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Responsive Mockup Stage */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-slate-200/70 dark:bg-[#050814] flex flex-col items-center">
              <div
                data-testid="live-preview-viewport-frame"
                data-viewport={viewport}
                className={`${viewportConfig.widthClass} transition-all duration-300 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 shadow-2xl overflow-hidden`}
              >
                {/* Simulated Page Hero Banner inside Viewport */}
                <div className="px-4 sm:px-6 py-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-cyan-700 text-white flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-cyan-200" />
                    <span>{project.title}</span>
                  </span>
                  <span className="font-mono text-[11px] text-indigo-100">
                    Viewport: {viewportConfig.label} ({viewportConfig.dimensions})
                  </span>
                </div>

                {/* Simulated Interactive App Canvas */}
                <div className={`transition-opacity duration-200 ${isReloading ? 'opacity-40' : 'opacity-100'}`}>
                  {project.id === 'skillsync-ai' ? (
                    <SkillSyncSimulatedApp viewport={viewport} />
                  ) : project.id === 'project-management-tool' ? (
                    <KanbanSimulatedApp viewport={viewport} />
                  ) : project.id === 'simple-ecommerce-store' ? (
                    <EcommerceSimulatedApp viewport={viewport} />
                  ) : project.id === 'hrms-system' ? (
                    <HrmsSimulatedApp viewport={viewport} />
                  ) : project.id === 'aethergrid' ? (
                    <AethergridSimulatedApp viewport={viewport} />
                  ) : project.id === 'nexora-v3' ? (
                    <NexoraSimulatedApp viewport={viewport} />
                  ) : project.id === 'tracenest' ? (
                    <TracenestSimulatedApp viewport={viewport} />
                  ) : project.id === 'quizverse-nexus' ? (
                    <QuizverseSimulatedApp viewport={viewport} />
                  ) : (
                    <GenericProjectSimulatedApp project={project} />
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
                >
                  <span>Inspect Source on GitHub</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                {onOpenCaseStudy && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCaseStudy(project);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-400 hover:text-cyan-900 dark:hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Read Full Case Study</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="theme-btn-secondary px-4 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
