import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Plus,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  CertificationCatalogItem,
  Course,
  DashboardMetrics,
  NavSection,
  WorkspaceData,
} from '../types';
import { computeTrackProgress } from '../utils/learningLogic';
import { SafeImage } from './SafeImage';
import { StudyEvolutionChart } from './SvgCharts';

interface DashboardViewProps {
  workspace: WorkspaceData;
  metrics: DashboardMetrics;
  allCourses: Course[];
  certificationsCatalog: CertificationCatalogItem[];
  onNavigate: (section: NavSection) => void;
  onUpdateCourseProgress: (courseId: string, progressPercent: number) => void;
  onToggleTask: (taskId: string) => void;
  onSelectTrack: (trackId: string) => void;
  onQuickLogHours: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  workspace,
  metrics,
  allCourses,
  certificationsCatalog,
  onNavigate,
  onUpdateCourseProgress,
  onToggleTask,
  onSelectTrack,
  onQuickLogHours,
}) => {
  const firstName = workspace.profile.name.split(' ')[0] || 'Estudante';

  const inProgressCourses = allCourses.filter(
    (c) => workspace.courseProgress[c.id]?.status === 'em_andamento'
  );

  const activeTracks = workspace.tracks.filter((t) => {
    const prog = computeTrackProgress(t);
    return prog.completedSteps > 0 && prog.percent < 100;
  });

  const upcomingTasks = workspace.plannerTasks
    .filter((t) => !t.completed)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4);

  const recommendedCourses = allCourses
    .filter((c) => {
      const st = workspace.courseProgress[c.id]?.status;
      return !st || st === 'nao_iniciado';
    })
    .filter(
      (c) =>
        workspace.profile.interests.length === 0 ||
        workspace.profile.interests.some((int) =>
          `${c.category} ${c.skills.join(' ')}`.toLowerCase().includes(int.toLowerCase())
        )
    )
    .slice(0, 3);

  const fallbackRecommendedCourses =
    recommendedCourses.length > 0
      ? recommendedCourses
      : allCourses.filter((c) => !workspace.courseProgress[c.id]).slice(0, 3);

  const earnedCatalogIds = new Set(
    workspace.earnedCertifications.map((e) => e.catalogId).filter(Boolean)
  );
  const recommendedCerts = certificationsCatalog
    .filter((cert) => !earnedCatalogIds.has(cert.id))
    .filter((cert) => cert.level === workspace.profile.knowledgeLevel || cert.level === 'iniciante')
    .slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800/80">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
            Painel de Evolução · Nível {metrics.level} ({metrics.levelTitle})
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            Olá, {firstName}. Continue sua formação profissional.
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Objetivo atual: {workspace.profile.objective || 'Organizar estudos e conquistar novas competências.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onQuickLogHours}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Registrar horas
          </button>
          <button
            type="button"
            onClick={() => onNavigate('ai')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-medium text-white transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Consultar SkillPath AI
          </button>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section aria-label="Indicadores principais" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Cursos em andamento</span>
            <BookOpen className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.inProgressCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              · {metrics.wishlistCount} na lista de desejos
            </span>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Cursos concluídos</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.completedCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              · {metrics.overallProgressPercent}% progresso geral
            </span>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Credenciais registradas</span>
            <Award className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.earnedCertsCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              · {metrics.xp.toLocaleString('pt-BR')} XP interno
            </span>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Total de horas estudadas</span>
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.totalHoursStudied}h
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              {metrics.streakDays} dias seguidos
            </span>
          </div>
        </div>
      </section>

      {/* Main Analytics + Weekly Target Split */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Evolução dos estudos
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Horas dedicadas nos últimos 7 dias em comparação com sua meta diária média
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              Ajustar rotina
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <StudyEvolutionChart
            logs={workspace.studyLogs}
            weeklyGoalHours={workspace.scheduleConfig.weeklyGoalHours}
          />
        </div>

        <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Meta semanal e ritmo
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Acompanhamento de constância e XP da plataforma
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Meta semanal</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 font-semibold">
                {metrics.weeklyHoursStudied}h / {metrics.weeklyGoalHours}h ({metrics.weeklyGoalPercent}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-all duration-300"
                style={{ width: `${metrics.weeklyGoalPercent}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Progresso geral</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 font-semibold">
                {metrics.overallProgressPercent}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${metrics.overallProgressPercent}%` }}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Nível {metrics.level} · {metrics.levelTitle}</span>
              <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                {metrics.xp} / {metrics.nextLevelXp} XP
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-indigo-500"
                style={{ width: `${metrics.xpProgressPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Sequência ativa: <strong className="text-slate-800 dark:text-slate-200 font-mono tabular-nums">{metrics.streakDays} dias</strong> · Rotina {workspace.scheduleConfig.preferredTimeSlot}
            </p>
          </div>
        </div>
      </section>

      {/* Continue aprendendo */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Continue aprendendo
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cursos e trilhas iniciados que aguardam sua próxima etapa
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
          >
            Ver catálogo completo
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {inProgressCourses.length === 0 && activeTracks.length === 0 ? (
          <div className="p-8 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Você ainda não iniciou nenhum curso ou trilha de aprendizagem.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-medium text-white"
              >
                Explorar cursos
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tracks')}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                Escolher trilha
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {inProgressCourses.map((course) => {
              const prog = workspace.courseProgress[course.id];
              const pct = prog?.progressPercent ?? 0;
              return (
                <article
                  key={course.id}
                  className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col justify-between"
                >
                  <div className="h-28 overflow-hidden border-b border-slate-200 dark:border-slate-800">
                    <SafeImage
                      src={course.coverImage}
                      alt={course.name}
                      fallbackLabel={course.institutionName}
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {course.institutionName} · {course.category}
                      </p>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                        {course.name}
                      </h3>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500 dark:text-slate-400">Progresso</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-blue-600 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onUpdateCourseProgress(course.id, Math.min(100, pct + 15))}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
                        >
                          Avançar +15%
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate('my-studies')}
                          className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
                        >
                          Abrir anotações
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}

            {activeTracks.slice(0, 2).map((track) => {
              const tp = computeTrackProgress(track);
              const nextStep = track.steps.find((s) => !s.completed);
              return (
                <article
                  key={track.id}
                  className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5" />
                        Trilha em andamento
                      </span>
                      <span className="font-mono tabular-nums">
                        {tp.completedSteps}/{tp.totalSteps} etapas
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {track.title}
                    </h3>
                    {nextStep && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Próxima etapa: <strong className="text-slate-800 dark:text-slate-200">{nextStep.title}</strong>
                      </p>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Conclusão da trilha</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                          {tp.percent}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 transition-all"
                          style={{ width: `${tp.percent}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectTrack(track.id);
                        onNavigate('tracks');
                      }}
                      className="w-full py-2 px-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors"
                    >
                      Continuar trilha
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Upcoming Deadlines + Active Tracks & Recommendations */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Próximas atividades e prazos */}
        <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-blue-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Próximas atividades e prazos
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              Ver planejador
            </button>
          </div>

          {upcomingTasks.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
              Nenhuma atividade pendente. Crie metas e horários no Planejador.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {upcomingTasks.map((task) => (
                <li key={task.id} className="py-3 flex items-start justify-between gap-3">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => onToggleTask(task.id)}
                      className="mt-1 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                        Prazo: {task.dueDate} · {task.estimatedMinutes} min · Prioridade {task.priority}
                      </p>
                    </div>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Cursos e Credenciais Recomendados */}
        <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-indigo-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Recomendados para o seu perfil
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('certifications')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              Ver certificações
            </button>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Cursos sugeridos
            </p>
            <div className="space-y-2">
              {fallbackRecommendedCourses.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800/80 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      {c.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {c.institutionName} · {c.durationHours}h · {c.priceType === 'gratuito' ? 'Gratuito' : 'Pago'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('courses')}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 shrink-0"
                  >
                    Explorar
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Credenciais compatíveis com nível {workspace.profile.knowledgeLevel}
            </p>
            <div className="space-y-2">
              {recommendedCerts.map((cert) => (
                <div
                  key={cert.id}
                  className="flex items-center justify-between gap-3 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      {cert.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cert.issuerName} · {cert.area}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('certifications')}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                  >
                    Detalhes
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
