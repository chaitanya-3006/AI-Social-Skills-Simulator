import { useEffect, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { 
  LineChart, 
  Sparkles, 
  Flame, 
  Clock, 
  Trophy, 
  ArrowRight, 
  TrendingUp, 
  TrendingDown,
  BarChart3,
  Award, 
  ShieldCheck, 
  CheckCircle2, 
  Target,
  MessageCircle,
  Mic,
  Ear,
  Users,
  ShieldAlert,
  Play,
  Calendar,
  Zap
} from 'lucide-react';
import { api } from '../lib/api';
import { UserProgressData, ScoreHistoryPoint } from '../lib/mock-data';

export const Route = createFileRoute('/progress')({
  component: ProgressComponent,
});

const skillIcons: Record<string, React.ReactNode> = {
  'communication': <MessageCircle className="w-5 h-5 text-violet-400" />,
  'confidence': <Mic className="w-5 h-5 text-blue-400" />,
  'active-listening': <Ear className="w-5 h-5 text-emerald-400" />,
  'small-talk': <Users className="w-5 h-5 text-amber-400" />,
  'conflict': <ShieldAlert className="w-5 h-5 text-rose-400" />,
};

const getSkillLevel = (score: number, sessionsCount: number = 0) => {
  if (sessionsCount === 0 || score === 0) {
    return { label: 'Unrated', color: 'text-slate-400 bg-white/5 border-white/10', barColor: 'bg-slate-600' };
  }
  if (score >= 85) return { label: 'Master', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20', barColor: 'bg-gradient-to-r from-emerald-500 to-teal-400' };
  if (score >= 70) return { label: 'Advanced', color: 'text-blue-400 bg-blue-500/10 border-blue-500/20', barColor: 'bg-gradient-to-r from-blue-500 to-cyan-400' };
  if (score >= 50) return { label: 'Intermediate', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20', barColor: 'bg-gradient-to-r from-amber-500 to-orange-400' };
  return { label: 'Developing', color: 'text-rose-400 bg-rose-500/10 border-rose-500/20', barColor: 'bg-gradient-to-r from-rose-500 to-red-400' };
};

const getScoreBadge = (avg: number) => {
  if (avg === 0) return { label: 'New Learner', color: 'text-slate-400 border-white/10 bg-white/5' };
  if (avg >= 8.5) return { label: 'Mastery Tier', color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' };
  if (avg >= 7.5) return { label: 'Proficient Tier', color: 'text-blue-400 border-blue-500/30 bg-blue-500/10' };
  if (avg >= 6.0) return { label: 'Solid Tier', color: 'text-amber-400 border-amber-500/30 bg-amber-500/10' };
  return { label: 'Developing Tier', color: 'text-rose-400 border-rose-500/30 bg-rose-500/10' };
};

const getPointColor = (score: number) => {
  if (score >= 8.5) return '#10b981'; // emerald
  if (score >= 7.5) return '#38bdf8'; // sky
  if (score >= 6.0) return '#a78bfa'; // violet
  return '#f59e0b'; // amber
};

const getPointBadge = (score: number) => {
  if (score >= 8.5) return { label: 'Mastery', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' };
  if (score >= 7.5) return { label: 'Strong', color: 'text-sky-400 bg-sky-500/10 border-sky-500/20' };
  if (score >= 6.0) return { label: 'Solid', color: 'text-violet-400 bg-violet-500/10 border-violet-500/20' };
  return { label: 'Developing', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' };
};

function getSvgCurvePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const cpX1 = curr.x + (next.x - curr.x) / 2;
    const cpY1 = curr.y;
    const cpX2 = curr.x + (next.x - curr.x) / 2;
    const cpY2 = next.y;
    d += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${next.x} ${next.y}`;
  }
  return d;
}

function getSvgAreaPath(points: { x: number; y: number }[], baselineY: number): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x - 24} ${baselineY} L ${p.x - 24} ${p.y} L ${p.x + 24} ${p.y} L ${p.x + 24} ${baselineY} Z`;
  }
  const curve = getSvgCurvePath(points);
  const firstX = points[0].x;
  const lastX = points[points.length - 1].x;
  return `${curve} L ${lastX} ${baselineY} L ${firstX} ${baselineY} Z`;
}

const badgeIconMap: Record<string, any> = {
  'trophy': Trophy,
  'shield-check': ShieldCheck,
  'flame': Flame,
  'target': Target,
  'sparkles': Sparkles,
  'award': Award
};

function ProgressComponent() {
  const [progress, setProgress] = useState<UserProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [activeScorePoint, setActiveScorePoint] = useState<ScoreHistoryPoint | null>(null);
  const [chartView, setChartView] = useState<'curve' | 'bars'>('curve');

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.getProgress();
        setProgress(data);
      } catch (e) {
        console.error('Failed to load progress', e);
      } finally {
        setLoading(false);
      }
    };
    load();
    const t = setTimeout(() => setMounted(true), 150);
    return () => clearTimeout(t);
  }, []);

  const scorePoints = progress?.scoreHistory || [];
  const maxScoreInHistory = scorePoints.length > 0 ? Math.max(...scorePoints.map(p => p.score)) : 0;
  const recentAvg = scorePoints.length > 0 
    ? (scorePoints.slice(-3).reduce((acc, p) => acc + p.score, 0) / Math.min(3, scorePoints.length)).toFixed(1)
    : '0.0';

  const trendDelta = scorePoints.length >= 2
    ? Number((scorePoints[scorePoints.length - 1].score - scorePoints[scorePoints.length - 2].score).toFixed(1))
    : null;

  const displayedPoint = activeScorePoint || (scorePoints.length > 0 ? scorePoints[scorePoints.length - 1] : null);
  const displayedPointIdx = displayedPoint 
    ? scorePoints.findIndex(p => p.sessionId === displayedPoint.sessionId) 
    : -1;

  const scoreTier = getScoreBadge(progress?.averageScore || 0);

  // SVG Chart Geometry
  const svgWidth = 840;
  const svgHeight = 250;
  const chartPad = { left: 48, right: 36, top: 40, bottom: 45 };
  const chartW = svgWidth - chartPad.left - chartPad.right;
  const chartH = svgHeight - chartPad.top - chartPad.bottom;
  const baselineY = chartPad.top + chartH;

  const getPtX = (index: number) => {
    if (scorePoints.length <= 1) return chartPad.left + chartW / 2;
    return chartPad.left + (index / (scorePoints.length - 1)) * chartW;
  };

  const getPtY = (score: number) => {
    const clamped = Math.min(10, Math.max(0, score));
    return chartPad.top + ((10 - clamped) / 10) * chartH;
  };

  const svgPoints = scorePoints.map((pt, i) => ({
    x: getPtX(i),
    y: getPtY(pt.score),
    pt,
    i
  }));

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto animate-fade-in pb-28">
      {/* Header */}
      <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-slate-400 font-medium mb-2 flex items-center gap-2 text-sm">
            <Sparkles className="w-4 h-4 text-violet-400" />
            Performance & Analytics
          </p>
          <h1 className="text-4xl font-bold text-white leading-tight">
            Your Skills <span className="text-gradient">Progress</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Track conversational mastery, practice consistency, and confidence growth
          </p>
        </div>
        <Link to="/practice/skill" className="btn btn-primary no-underline self-start md:self-auto shadow-lg shadow-violet-500/20">
          Start Practice Session <ArrowRight className="w-4 h-4" />
        </Link>
      </header>

      {/* Metrics Overview Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {/* Total Sessions */}
        <div className="glass-card p-5 flex items-center gap-4 border border-white/5 hover:border-violet-500/20 transition-all">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/10 flex items-center justify-center flex-shrink-0 text-violet-400">
            <LineChart className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Sessions</p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <p className="text-2xl font-bold text-white m-0">
                {loading ? '...' : progress?.totalSessions || 0}
              </p>
              <span className="text-xs text-slate-500">completed</span>
            </div>
          </div>
        </div>

        {/* Average Score */}
        <div className="glass-card p-5 flex items-center gap-4 border border-white/5 hover:border-emerald-500/20 transition-all">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0 text-emerald-400">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Average Score</p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <p className="text-2xl font-bold text-white m-0">
                {loading ? '...' : (progress?.averageScore ? `${progress.averageScore}/10` : '0.0/10')}
              </p>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${scoreTier.color}`}>
                {scoreTier.label}
              </span>
            </div>
          </div>
        </div>

        {/* Practice Streak */}
        <div className="glass-card p-5 flex items-center gap-4 border border-white/5 hover:border-amber-500/20 transition-all">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${
            (progress?.streakDays || 0) > 0 ? 'bg-amber-500/10 text-amber-400' : 'bg-white/5 text-slate-500'
          }`}>
            <Flame className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Practice Streak</p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <p className="text-2xl font-bold text-white m-0">
                {loading ? '...' : `${progress?.streakDays || 0} ${progress?.streakDays === 1 ? 'Day' : 'Days'}`}
              </p>
              {(progress?.streakDays || 0) > 0 ? (
                <span className="text-[10px] text-amber-300 font-semibold uppercase tracking-wider">Active</span>
              ) : (
                <span className="text-[10px] text-slate-500">Practice today!</span>
              )}
            </div>
          </div>
        </div>

        {/* Practice Time */}
        <div className="glass-card p-5 flex items-center gap-4 border border-white/5 hover:border-blue-500/20 transition-all">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center flex-shrink-0 text-blue-400">
            <Clock className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Practice Time</p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <p className="text-2xl font-bold text-white m-0">
                {loading ? '...' : (
                  (progress?.totalPracticeMinutes || 0) >= 60 
                    ? `${((progress?.totalPracticeMinutes || 0) / 60).toFixed(1)}h`
                    : `${progress?.totalPracticeMinutes || 0}m`
                )}
              </p>
              <span className="text-xs text-slate-500">focused</span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Score Progression Timeline / Visualizer */}
      <section className="glass-card p-6 md:p-8 mb-10 border border-white/5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-lg bg-violet-500/10 text-violet-400">
                <TrendingUp className="w-4 h-4" />
              </span>
              <h2 className="text-xl font-bold text-white m-0">
                Score Progression History
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1 m-0">
              Interactive data points tracking your conversational performance trajectory across consecutive simulation sessions
            </p>
          </div>

          {scorePoints.length > 0 && (
            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Trend Delta Pill */}
              {trendDelta !== null && (
                <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs flex items-center gap-1.5">
                  <span className="text-slate-500">Trend:</span>
                  {trendDelta > 0 ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                      <TrendingUp className="w-3.5 h-3.5" /> +{trendDelta}
                    </span>
                  ) : trendDelta < 0 ? (
                    <span className="text-rose-400 font-bold flex items-center gap-0.5">
                      <TrendingDown className="w-3.5 h-3.5" /> {trendDelta}
                    </span>
                  ) : (
                    <span className="text-slate-300 font-bold">Steady (0.0)</span>
                  )}
                </div>
              )}

              {/* Highest Score */}
              <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-slate-300">
                <span className="text-slate-500 mr-1.5">Highest:</span>
                <strong className="text-emerald-400 font-bold">{maxScoreInHistory.toFixed(1)}/10</strong>
              </div>

              {/* Recent Avg */}
              <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-slate-300">
                <span className="text-slate-500 mr-1.5">Recent Avg:</span>
                <strong className="text-violet-300 font-bold">{recentAvg}/10</strong>
              </div>

              {/* View Switcher: Curve with Data Points vs Bars */}
              <div className="flex items-center p-0.5 rounded-lg bg-white/5 border border-white/10 ml-auto sm:ml-0">
                <button
                  type="button"
                  onClick={() => setChartView('curve')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    chartView === 'curve'
                      ? 'bg-violet-600/30 text-violet-300 border border-violet-500/40 shadow-glow-purple'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="View as Trend Curve with interactive data points"
                >
                  <LineChart className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Data Points</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChartView('bars')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    chartView === 'bars'
                      ? 'bg-violet-600/30 text-violet-300 border border-violet-500/40 shadow-glow-purple'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="View as comparative bars"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Bars</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {scorePoints.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white/[0.02] border border-dashed border-white/10 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/10 flex items-center justify-center text-violet-400">
              <Zap className="w-6 h-6" />
            </div>
            <p className="text-base font-semibold text-white m-0">No Completed Simulations Yet</p>
            <p className="text-xs text-slate-400 max-w-md m-0">
              Complete your first AI practice roleplay to start generating your personalized performance trend and evaluation breakdown.
            </p>
            <Link to="/practice/skill" className="btn btn-primary py-2 px-5 text-xs no-underline mt-2">
              Start First Simulation <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {chartView === 'curve' ? (
              /* SVG Interactive Curve with Data Points */
              <div className="relative pt-2 pb-2 overflow-x-auto overflow-y-visible">
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="w-full h-auto min-h-[220px] max-h-[300px] overflow-visible"
                >
                  <defs>
                    <linearGradient id="progressionAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.38" />
                      <stop offset="60%" stopColor="#3b82f6" stopOpacity="0.12" />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                    </linearGradient>
                    <linearGradient id="progressionLineGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#8b5cf6" />
                      <stop offset="45%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#38bdf8" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Grid lines */}
                  {[10, 8, 6, 4, 2].map((val) => {
                    const y = getPtY(val);
                    const isBenchmark = val === 8;
                    return (
                      <g key={val}>
                        <line
                          x1={chartPad.left}
                          y1={y}
                          x2={chartPad.left + chartW}
                          y2={y}
                          stroke={isBenchmark ? 'rgba(52, 211, 153, 0.35)' : 'rgba(255, 255, 255, 0.06)'}
                          strokeDasharray={isBenchmark ? '4 4' : 'none'}
                          strokeWidth={isBenchmark ? 1.5 : 1}
                        />
                        {isBenchmark && (
                          <text
                            x={chartPad.left + chartW}
                            y={y - 6}
                            textAnchor="end"
                            fill="#34d399"
                            fontSize="10"
                            fontWeight="600"
                            opacity="0.9"
                          >
                            Mastery Target (8.0)
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Y-Axis Tick Labels */}
                  <g className="text-slate-500 select-none" fill="#64748b" fontSize="10">
                    <text x={chartPad.left - 12} y={getPtY(10) + 3} textAnchor="end">10</text>
                    <text x={chartPad.left - 12} y={getPtY(8) + 3} textAnchor="end" fill="#34d399">8.0</text>
                    <text x={chartPad.left - 12} y={getPtY(6) + 3} textAnchor="end">6.0</text>
                    <text x={chartPad.left - 12} y={getPtY(4) + 3} textAnchor="end">4.0</text>
                    <text x={chartPad.left - 12} y={getPtY(2) + 3} textAnchor="end">2.0</text>
                  </g>

                  {/* Baseline Axis */}
                  <line
                    x1={chartPad.left}
                    y1={baselineY}
                    x2={chartPad.left + chartW}
                    y2={baselineY}
                    stroke="rgba(255, 255, 255, 0.12)"
                    strokeWidth="1.5"
                  />

                  {/* Area fill under curve */}
                  <path
                    d={getSvgAreaPath(svgPoints, baselineY)}
                    fill="url(#progressionAreaGrad)"
                    className="transition-all duration-700 ease-out"
                    opacity={mounted ? 1 : 0}
                  />

                  {/* Smooth curve line connecting data points */}
                  {svgPoints.length > 1 && (
                    <path
                      d={getSvgCurvePath(svgPoints)}
                      fill="none"
                      stroke="url(#progressionLineGrad)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="transition-all duration-700 ease-out"
                    />
                  )}

                  {/* Connecting dashed line if only 1 data point */}
                  {svgPoints.length === 1 && (
                    <line
                      x1={svgPoints[0].x - 45}
                      y1={svgPoints[0].y}
                      x2={svgPoints[0].x + 45}
                      y2={svgPoints[0].y}
                      stroke="url(#progressionLineGrad)"
                      strokeWidth="3"
                      strokeDasharray="4 4"
                      strokeLinecap="round"
                    />
                  )}

                  {/* Interactive Data Points (Hero Feature) */}
                  {svgPoints.map(({ x, y, pt, i }) => {
                    const isHovered = (activeScorePoint?.sessionId || (activeScorePoint as any)?.session_id) === pt.sessionId;
                    const isHighest = pt.score === maxScoreInHistory;
                    const isSelected = displayedPoint?.sessionId === pt.sessionId;
                    const pointColor = getPointColor(pt.score);

                    return (
                      <g key={pt.sessionId || i} className="group select-none">
                        {/* Vertical dotted guide line */}
                        <line
                          x1={x}
                          y1={chartPad.top}
                          x2={x}
                          y2={baselineY}
                          stroke={isHovered || isSelected ? pointColor : 'rgba(255, 255, 255, 0.08)'}
                          strokeDasharray={isHovered ? 'none' : '3 3'}
                          strokeWidth={isHovered ? 1.5 : 1}
                          className="transition-all duration-200"
                        />

                        {/* Pulsing halo aura on active or highest */}
                        {(isHovered || isHighest || isSelected) && (
                          <circle
                            cx={x}
                            cy={y}
                            r={isHovered ? 22 : 16}
                            fill={pointColor}
                            opacity={isHovered ? 0.35 : 0.2}
                            className="animate-pulse"
                          />
                        )}

                        {/* Outer Point Ring */}
                        <circle
                          cx={x}
                          cy={y}
                          r={isHovered ? 9 : (isSelected ? 7.5 : 6)}
                          fill="#030014"
                          stroke={pointColor}
                          strokeWidth={isHovered ? 3.5 : (isSelected ? 3 : 2.5)}
                          className="transition-all duration-200"
                        />

                        {/* Inner Core Dot */}
                        <circle
                          cx={x}
                          cy={y}
                          r={isHovered ? 4 : (isSelected ? 3.2 : 2.5)}
                          fill="#ffffff"
                        />

                        {/* Floating Score Tag above data point */}
                        <g 
                          transform={`translate(${x}, ${y - 19})`}
                          className="pointer-events-none transition-all duration-200"
                        >
                          <rect
                            x="-19"
                            y="-13"
                            width="38"
                            height="18"
                            rx="9"
                            fill={isHovered ? pointColor : 'rgba(10, 8, 25, 0.92)'}
                            stroke={pointColor}
                            strokeWidth={isHovered ? 1.5 : 1}
                          />
                          <text
                            textAnchor="middle"
                            y="0"
                            fill="#ffffff"
                            fontSize="10"
                            fontWeight="bold"
                          >
                            {pt.score.toFixed(1)}
                          </text>
                        </g>

                        {/* X-Axis Tick Label */}
                        <text
                          x={x}
                          y={baselineY + 22}
                          textAnchor="middle"
                          fill={isHovered || isSelected ? '#ffffff' : '#64748b'}
                          fontSize="11"
                          fontWeight={isHovered || isSelected ? 'bold' : 'normal'}
                          className="transition-colors duration-200"
                        >
                          #{i + 1}
                        </text>

                        {/* Generous touch / hover hit area */}
                        <circle
                          cx={x}
                          cy={y}
                          r="30"
                          fill="transparent"
                          className="cursor-pointer"
                          onMouseEnter={() => setActiveScorePoint(pt)}
                          onMouseLeave={() => setActiveScorePoint(null)}
                          onClick={() => setActiveScorePoint(pt)}
                        />
                      </g>
                    );
                  })}
                </svg>

                {/* Chart Legend */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 px-2 text-xs text-slate-400 border-t border-white/5 mt-1">
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <div className="w-3.5 h-0.5 border-t-2 border-dashed border-emerald-400" />
                      <span className="text-[11px] text-slate-400">Mastery Target (8.0+)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                      <span className="text-[11px] text-slate-400">Mastery (≥8.5)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                      <span className="text-[11px] text-slate-400">Strong (≥7.5)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-violet-400" />
                      <span className="text-[11px] text-slate-400">Solid (≥6.0)</span>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-500 italic hidden sm:inline">
                    Hover or click any data point to inspect details
                  </span>
                </div>
              </div>
            ) : (
              /* Alternative Bar Breakdown View */
              <div className="relative pt-6 pb-2">
                <div className="h-28 w-full flex items-end justify-between gap-2 sm:gap-4 px-2">
                  {scorePoints.map((pt, idx) => {
                    const heightPercent = Math.max(20, Math.min(100, (pt.score / 10) * 100));
                    const isHovered = (activeScorePoint?.sessionId || (activeScorePoint as any)?.session_id) === pt.sessionId;
                    const isHighest = pt.score === maxScoreInHistory;

                    return (
                      <div 
                        key={pt.sessionId || idx}
                        className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer"
                        onMouseEnter={() => setActiveScorePoint(pt)}
                        onMouseLeave={() => setActiveScorePoint(null)}
                        onClick={() => setActiveScorePoint(pt)}
                      >
                        {/* Score Value Pill */}
                        <span className={`text-[11px] font-bold mb-1.5 transition-all ${
                          isHovered || isHighest ? 'text-violet-300 scale-110' : 'text-slate-400'
                        }`}>
                          {pt.score.toFixed(1)}
                        </span>

                        {/* Bar */}
                        <div className="w-full max-w-[48px] bg-white/5 rounded-t-lg relative overflow-hidden flex items-end">
                          <div 
                            className={`w-full rounded-t-lg transition-all duration-700 ease-out ${
                              isHighest 
                                ? 'bg-gradient-to-t from-emerald-600 to-teal-400 shadow-glow-emerald' 
                                : (pt.score >= 7.5 ? 'bg-gradient-to-t from-violet-600 to-blue-500' : 'bg-gradient-to-t from-amber-600 to-amber-400')
                            } ${isHovered ? 'brightness-125' : ''}`}
                            style={{ height: mounted ? `${heightPercent}%` : '0%' }}
                          />
                        </div>

                        {/* Session index */}
                        <span className="text-[10px] text-slate-500 mt-2 truncate w-full text-center">
                          #{idx + 1}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Active / Inspected Data Point Details Card */}
            {displayedPoint && (
              <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all">
                <div className="flex items-center gap-4 min-w-0">
                  <div 
                    className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl flex flex-col items-center justify-center flex-shrink-0 shadow-lg relative overflow-hidden p-2"
                    style={{
                      backgroundColor: `${getPointColor(displayedPoint.score)}18`,
                      border: `1.5px solid ${getPointColor(displayedPoint.score)}45`
                    }}
                  >
                    <span 
                      className="text-2xl font-black leading-none"
                      style={{ color: getPointColor(displayedPoint.score) }}
                    >
                      {displayedPoint.score.toFixed(1)}
                    </span>
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider mt-0.5">/ 10</span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/5 text-slate-300 border border-white/10">
                        Session #{displayedPointIdx + 1}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getPointBadge(displayedPoint.score).color}`}>
                        {getPointBadge(displayedPoint.score).label}
                      </span>
                      {displayedPoint.date && (
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-500" /> {displayedPoint.date}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm sm:text-base font-bold text-white m-0 truncate leading-snug">
                      {displayedPoint.title}
                    </h4>
                    <p className="text-xs text-slate-400 m-0 mt-0.5 flex items-center gap-1">
                      <span>Target Skill:</span>
                      <strong className="text-slate-300 font-semibold capitalize">
                        {displayedPoint.skillId?.replace(/-/g, ' ') || 'General Communication'}
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-white/5">
                  <div className="text-left md:text-right">
                    <p className="text-[11px] text-slate-400 m-0">vs Average</p>
                    <p className={`text-xs font-bold m-0 flex items-center gap-0.5 ${
                      displayedPoint.score >= (progress?.averageScore || 0) ? 'text-emerald-400' : 'text-amber-400'
                    }`}>
                      {displayedPoint.score >= (progress?.averageScore || 0) ? (
                        <TrendingUp className="w-3.5 h-3.5" />
                      ) : (
                        <TrendingDown className="w-3.5 h-3.5" />
                      )}
                      {displayedPoint.score >= (progress?.averageScore || 0) ? '+' : ''}
                      {(displayedPoint.score - (progress?.averageScore || 0)).toFixed(1)} pts
                    </p>
                  </div>

                  <Link
                    to="/history"
                    className="btn btn-secondary py-2 px-4 text-xs no-underline flex items-center gap-1.5 text-violet-300 hover:text-white border-violet-500/30 shadow-sm"
                  >
                    Review Transcript <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Main Grid: Skills Matrix + AI Recommendation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
        {/* Skills Breakdown (2 cols) */}
        <section className="lg:col-span-2">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 m-0">
              <Target className="w-5 h-5 text-violet-400" />
              Skill Mastery Breakdown
            </h2>
            <span className="text-xs text-slate-500">Based on evaluated roleplays</span>
          </div>

          <div className="flex flex-col gap-4">
            {loading ? (
              [1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="glass-card p-5 h-20 animate-pulse bg-white/5" />
              ))
            ) : (
              progress?.skills.map((skill) => {
                const sessionsCount = skill.sessionsCount || 0;
                const scoreVal = skill.score || 0;
                const level = getSkillLevel(scoreVal, sessionsCount);
                const icon = skillIcons[skill.id] || <Sparkles className="w-5 h-5 text-violet-400" />;

                return (
                  <div key={skill.id} className="glass-card p-5 flex flex-col gap-3.5 border border-white/5 hover:border-violet-500/20 transition-all">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center flex-shrink-0">
                          {icon}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-white text-base leading-tight m-0">{skill.name}</h3>
                            <span className="text-[10px] text-slate-400 bg-white/5 px-2 py-0.5 rounded-full border border-white/10">
                              {sessionsCount === 0 ? 'Not yet practiced' : `${sessionsCount} ${sessionsCount === 1 ? 'session' : 'sessions'}`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1 m-0 truncate">{skill.description}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-bold border ${level.color}`}>
                          {level.label}
                        </span>
                        <div className="text-right">
                          <span className="text-base font-bold text-white">
                            {sessionsCount > 0 ? scoreVal : '--'}
                          </span>
                          <span className="text-xs text-slate-500 font-normal">/100</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="progress-bg flex-1">
                        <div 
                          className={`progress-fill ${level.barColor}`} 
                          style={{ width: mounted && sessionsCount > 0 ? `${scoreVal}%` : '0%' }}
                        />
                      </div>
                      <Link 
                        to="/practice/scenario" 
                        search={{ skillId: skill.id }}
                        className="text-[11px] font-semibold text-violet-400 hover:text-violet-300 no-underline px-2.5 py-1 rounded-lg bg-violet-500/10 hover:bg-violet-500/20 transition-all flex items-center gap-1"
                      >
                        Practice <Play className="w-2.5 h-2.5" />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right Column: AI Coach Insight */}
        <section className="flex flex-col gap-6">
          {/* AI Growth Recommendation */}
          <div className="glass-card p-6 border-l-4 border-l-violet-500 flex flex-col gap-4 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-violet-500/10 rounded-full blur-2xl pointer-events-none" />
            
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-violet-500/20 flex items-center justify-center text-violet-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-white m-0">AI Coach Growth Focus</h3>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed m-0">
              {progress?.aiRecommendation?.message || (
                <>
                  Start with structured practice sessions to discover your conversational superpowers and target high-impact communication growth areas.
                </>
              )}
            </p>

            {progress?.aiRecommendation && (
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Suggested Scenario</span>
                <p className="text-sm font-semibold text-white m-0">
                  {progress.aiRecommendation.suggestedScenarioTitle}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-slate-400">Skill: {progress.aiRecommendation.focusSkillName}</span>
                  <span className="text-slate-600">•</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                    progress.aiRecommendation.difficulty.toLowerCase() === 'hard' 
                      ? 'text-rose-400 bg-rose-500/10' 
                      : (progress.aiRecommendation.difficulty.toLowerCase() === 'medium' ? 'text-amber-400 bg-amber-500/10' : 'text-emerald-400 bg-emerald-500/10')
                  }`}>
                    {progress.aiRecommendation.difficulty}
                  </span>
                </div>
              </div>
            )}

            <Link 
              to="/practice/scenario" 
              search={{ skillId: progress?.aiRecommendation?.focusSkillId || 'communication' }}
              className="btn btn-primary py-2.5 text-xs justify-center no-underline mt-1"
            >
              Practice Suggested Scenario <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Quick Stats / Highlights Box */}
          <div className="glass-card p-6 border border-white/5">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2 m-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Key Feedback Highlights
            </h3>
            <ul className="flex flex-col gap-3 text-xs text-slate-300 p-0 m-0 list-none">
              {(progress?.confidenceHighlights && progress.confidenceHighlights.length > 0) ? (
                progress.confidenceHighlights.map((hl, i) => (
                  <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 flex-shrink-0" />
                    <span>{hl}</span>
                  </li>
                ))
              ) : (
                <>
                  <li className="flex items-start gap-2.5 leading-relaxed">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 flex-shrink-0" />
                    <span>Maintain comfortable pacing and pause deliberately before answering</span>
                  </li>
                  <li className="flex items-start gap-2.5 leading-relaxed">
                    <div className="w-1.5 h-1.5 rounded-full bg-violet-400 mt-1.5 flex-shrink-0" />
                    <span>Ask curious open-ended questions to deepen rapport with your partner</span>
                  </li>
                  <li className="flex items-start gap-2.5 leading-relaxed">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
                    <span>Validate the other person's emotions before proposing compromises</span>
                  </li>
                </>
              )}
            </ul>
          </div>
        </section>
      </div>

      {/* Achievements & Badges */}
      <section className="mb-10">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-xl font-bold text-white flex items-center gap-2 m-0">
            <Award className="w-5 h-5 text-amber-400" />
            Milestones & Achievements
          </h2>
          <span className="text-xs text-slate-400">
            {progress?.badges ? `${progress.badges.filter(b => b.unlocked).length}/${progress.badges.length} Unlocked` : '0/6 Unlocked'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(progress?.badges || []).map((badge) => {
            const IconComponent = badgeIconMap[badge.icon] || Trophy;
            return (
              <div 
                key={badge.id}
                className={`glass-card p-5 flex flex-col justify-between gap-3 transition-all border ${
                  badge.unlocked 
                    ? 'border-amber-500/20 bg-amber-500/[0.04] shadow-sm' 
                    : 'border-white/5 opacity-60 grayscale-[0.6]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    badge.unlocked ? 'bg-amber-500/20 text-amber-400 shadow-glow-amber' : 'bg-white/5 text-slate-500'
                  }`}>
                    <IconComponent className="w-5 h-5" />
                  </div>
                  {badge.unlocked ? (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Unlocked
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 bg-white/5 px-2 py-0.5 rounded-full border border-white/10">
                      Locked
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="font-bold text-sm text-white m-0 leading-tight">{badge.title}</h4>
                  <p className="text-xs text-slate-400 mt-1 mb-2 leading-relaxed">{badge.desc}</p>
                  <p className="text-[10px] font-semibold text-slate-500 m-0">
                    Status: <span className={badge.unlocked ? 'text-amber-400' : 'text-slate-400'}>{badge.progressText}</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Practice Activity */}
      {progress?.recentActivity && progress.recentActivity.length > 0 && (
        <section>
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 m-0">
              <Calendar className="w-5 h-5 text-slate-400" />
              Recent Practice Sessions
            </h2>
            <Link to="/history" className="text-xs font-semibold text-violet-400 hover:text-violet-300 no-underline">
              View All History →
            </Link>
          </div>

          <div className="glass-card overflow-hidden border border-white/5">
            <div className="divide-y divide-white/5">
              {progress.recentActivity.map((act) => (
                <div key={act.sessionId} className="p-4 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-violet-500/10 flex items-center justify-center flex-shrink-0 text-violet-400 font-bold text-xs">
                      {act.score.toFixed(1)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white m-0 truncate">{act.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5 m-0">{act.date}</p>
                    </div>
                  </div>

                  <Link 
                    to="/history" 
                    className="text-xs font-semibold text-slate-300 hover:text-white px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-all no-underline flex items-center gap-1 flex-shrink-0"
                  >
                    Review <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
