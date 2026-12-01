import React from 'react';
import type { StudySessionLog } from '../types';

interface StudyEvolutionChartProps {
  logs: StudySessionLog[];
  weeklyGoalHours: number;
}

export const StudyEvolutionChart: React.FC<StudyEvolutionChartProps> = ({
  logs,
  weeklyGoalHours,
}) => {
  // Build last 7 days dataset ending on the latest log date or today
  const sortedDates = [...logs]
    .map((l) => l.date)
    .filter(Boolean)
    .sort();
  const anchorStr = sortedDates[sortedDates.length - 1] || new Date().toISOString().slice(0, 10);
  const anchor = new Date(`${anchorStr}T12:00:00Z`);

  const days: { date: string; label: string; hours: number }[] = [];
  const weekdayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(anchor);
    d.setUTCDate(d.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const sum = logs
      .filter((l) => l.date === iso)
      .reduce((acc, l) => acc + Math.max(0, l.hours), 0);
    days.push({
      date: iso,
      label: weekdayNames[d.getUTCDay()],
      hours: Math.round(sum * 10) / 10,
    });
  }

  const maxHours = Math.max(3, ...days.map((d) => d.hours), Math.ceil(weeklyGoalHours / 5));
  const dailyTarget = Math.round((weeklyGoalHours / 7) * 10) / 10;

  const width = 560;
  const height = 190;
  const padX = 36;
  const padY = 22;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2 - 14;

  const targetY = padY + plotH - (Math.min(dailyTarget, maxHours) / maxHours) * plotH;

  return (
    <div className="w-full space-y-2">
      <div className="flex flex-wrap items-center justify-end gap-4 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-gradient-to-b from-blue-500 to-indigo-500" aria-hidden="true" />
          Horas estudadas
        </span>
        <span className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-medium font-mono tabular-nums">
          <span className="w-4 border-t-2 border-dashed border-indigo-500" aria-hidden="true" />
          Meta média ({dailyTarget}h/dia)
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44 overflow-visible"
        role="img"
        aria-label="Gráfico de horas estudadas nos últimos 7 dias"
      >
        <defs>
          <linearGradient id="skillpathBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#6366F1" stopOpacity="0.65" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((ratio) => {
          const y = padY + plotH * (1 - ratio);
          const val = Math.round(maxHours * ratio * 10) / 10;
          return (
            <g key={ratio}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray="3 3"
              />
              <text
                x={padX - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
              >
                {val}h
              </text>
            </g>
          );
        })}

        {/* Daily goal reference line */}
        <line
          x1={padX}
          y1={targetY}
          x2={width - padX}
          y2={targetY}
          stroke="#6366F1"
          strokeWidth="1.25"
          strokeDasharray="5 4"
        />

        {/* Bars */}
        {days.map((d, idx) => {
          const slotW = plotW / days.length;
          const barW = Math.min(34, slotW * 0.52);
          const x = padX + idx * slotW + (slotW - barW) / 2;
          const barH = Math.max(4, (d.hours / maxHours) * plotH);
          const y = padY + plotH - barH;
          return (
            <g key={d.date}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={5}
                fill={d.hours > 0 ? 'url(#skillpathBarGrad)' : 'currentColor'}
                className={d.hours > 0 ? '' : 'text-slate-200 dark:text-slate-800'}
              />
              {d.hours > 0 && (
                <text
                  x={x + barW / 2}
                  y={y - 6}
                  textAnchor="middle"
                  className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono tabular-nums"
                >
                  {d.hours}h
                </text>
              )}
              <text
                x={x + barW / 2}
                y={padY + plotH + 16}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[11px]"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

interface GrowthCurveChartProps {
  points: { label: string; score: number }[];
}

export const GrowthCurveChart: React.FC<GrowthCurveChartProps> = ({ points }) => {
  if (points.length === 0) return null;
  const width = 540;
  const height = 165;
  const padX = 34;
  const padY = 20;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2 - 14;
  const maxVal = Math.max(100, ...points.map((p) => p.score));

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? padX + plotW / 2
        : padX + (idx / (points.length - 1)) * plotW;
    const y = padY + plotH - (pt.score / maxVal) * plotH;
    return { ...pt, x, y };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${padY + plotH} L ${coords[0].x} ${padY + plotH} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-44 overflow-visible"
      role="img"
      aria-label="Curva de evolução profissional"
    >
      <defs>
        <linearGradient id="growthArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#growthArea)" />
      <path d={linePath} fill="none" stroke="#3B82F6" strokeWidth="2.25" strokeLinecap="round" />
      {coords.map((c) => (
        <g key={c.label}>
          <circle
            cx={c.x}
            cy={c.y}
            r={4}
            className="fill-blue-500 stroke-white dark:stroke-[#111827]"
            strokeWidth="2"
          />
          <text
            x={c.x}
            y={c.y - 10}
            textAnchor="middle"
            className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono tabular-nums"
          >
            {c.score} pts
          </text>
          <text
            x={c.x}
            y={padY + plotH + 16}
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400 text-[10px]"
          >
            {c.label}
          </text>
        </g>
      ))}
    </svg>
  );
};
