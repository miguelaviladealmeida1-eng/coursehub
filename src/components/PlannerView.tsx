import React, { useState } from 'react';
import { Calendar, CheckCircle2, Clock, Plus, Trash2 } from 'lucide-react';
import type { Course, LearningTrack, PlannerTask, StudyScheduleConfig } from '../types';
import { StudyEvolutionChart } from './SvgCharts';

interface PlannerViewProps {
  scheduleConfig: StudyScheduleConfig;
  plannerTasks: PlannerTask[];
  studyLogs: { id: string; date: string; hours: number; courseId?: string; topic: string }[];
  allCourses: Course[];
  tracks: LearningTrack[];
  onUpdateScheduleConfig: (config: StudyScheduleConfig) => void;
  onAddTask: (task: Omit<PlannerTask, 'id'>) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

export const PlannerView: React.FC<PlannerViewProps> = ({
  scheduleConfig,
  plannerTasks,
  studyLogs,
  allCourses,
  tracks,
  onUpdateScheduleConfig,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}) => {
  const [taskTitle, setTaskTitle] = useState('');
  const [dueDate, setDueDate] = useState('2026-12-08');
  const [dayOfWeek, setDayOfWeek] = useState('Seg');
  const [scheduledTime, setScheduledTime] = useState('19:30');
  const [estimatedMinutes, setEstimatedMinutes] = useState('60');
  const [priority, setPriority] = useState<'alta' | 'media' | 'baixa'>('media');
  const [linkedCourseId, setLinkedCourseId] = useState('');
  const [linkedTrackId, setLinkedTrackId] = useState('');

  const completedTasks = plannerTasks.filter((t) => t.completed);
  const pendingTasks = plannerTasks.filter((t) => !t.completed);
  const completionRate =
    plannerTasks.length > 0 ? Math.round((completedTasks.length / plannerTasks.length) * 100) : 0;

  const totalWeeklyHoursLogged = studyLogs.reduce((acc, l) => acc + l.hours, 0);
  const monthlyProgressPct = Math.min(
    100,
    Math.round((totalWeeklyHoursLogged / Math.max(1, scheduleConfig.monthlyGoalHours)) * 100)
  );

  const handleToggleDay = (day: string) => {
    const exists = scheduleConfig.availableDays.includes(day);
    const nextDays = exists
      ? scheduleConfig.availableDays.filter((d) => d !== day)
      : [...scheduleConfig.availableDays, day];
    onUpdateScheduleConfig({
      ...scheduleConfig,
      availableDays: nextDays,
    });
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    onAddTask({
      title: taskTitle.trim(),
      dueDate,
      dayOfWeek,
      scheduledTime,
      estimatedMinutes: Math.max(15, Number(estimatedMinutes) || 60),
      priority,
      linkedCourseId: linkedCourseId || undefined,
      linkedTrackId: linkedTrackId || undefined,
      completed: false,
    });
    setTaskTitle('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Planejador de estudos
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Configure sua rotina semanal, associe cursos e trilhas aos horários livres e acompanhe prazos.
        </p>
      </div>

      {/* Top Indicators + Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Configuração da rotina
          </h2>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="pl-hday" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Horas/dia
              </label>
              <input
                id="pl-hday"
                type="number"
                min={0.5}
                max={12}
                step={0.5}
                value={scheduleConfig.hoursPerDay}
                onChange={(e) =>
                  onUpdateScheduleConfig({
                    ...scheduleConfig,
                    hoursPerDay: Math.max(0.5, Number(e.target.value) || 1),
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label htmlFor="pl-wgoal" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Meta sem. (h)
              </label>
              <input
                id="pl-wgoal"
                type="number"
                min={1}
                max={80}
                value={scheduleConfig.weeklyGoalHours}
                onChange={(e) =>
                  onUpdateScheduleConfig({
                    ...scheduleConfig,
                    weeklyGoalHours: Math.max(1, Number(e.target.value) || 10),
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label htmlFor="pl-mgoal" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Meta mês (h)
              </label>
              <input
                id="pl-mgoal"
                type="number"
                min={1}
                max={300}
                value={scheduleConfig.monthlyGoalHours}
                onChange={(e) =>
                  onUpdateScheduleConfig({
                    ...scheduleConfig,
                    monthlyGoalHours: Math.max(1, Number(e.target.value) || 40),
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pl-slot" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
              Horário preferencial
            </label>
            <input
              id="pl-slot"
              value={scheduleConfig.preferredTimeSlot}
              onChange={(e) =>
                onUpdateScheduleConfig({ ...scheduleConfig, preferredTimeSlot: e.target.value })
              }
              className="w-full px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>

          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
              Dias disponíveis
            </p>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((d) => {
                const active = scheduleConfig.availableDays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleToggleDay(d)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                      active
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Tarefas concluídas</span>
              <span className="font-mono tabular-nums font-semibold">
                {completedTasks.length}/{plannerTasks.length} ({completionRate}%)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Meta mensal acumulada</span>
              <span className="font-mono tabular-nums font-semibold">{monthlyProgressPct}%</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Horas planejadas vs realizadas
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Comparativo diário com sua meta média semanal de {scheduleConfig.weeklyGoalHours}h
            </p>
          </div>
          <StudyEvolutionChart
            logs={studyLogs}
            weeklyGoalHours={scheduleConfig.weeklyGoalHours}
          />
        </div>
      </section>

      {/* Weekly Calendar Grid */}
      <section className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-blue-500" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Calendário semanal de blocos
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {WEEKDAYS.map((day) => {
            const isAvailable = scheduleConfig.availableDays.includes(day);
            const dayTasks = plannerTasks.filter((t) => t.dayOfWeek === day);
            return (
              <div
                key={day}
                className={`p-3 rounded-lg border min-h-[130px] flex flex-col justify-between ${
                  isAvailable
                    ? 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800'
                    : 'bg-slate-100/40 dark:bg-slate-950/40 border-slate-200/60 dark:border-slate-800/50 opacity-70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200 dark:border-slate-800">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{day}</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      {isAvailable ? `${scheduleConfig.hoursPerDay}h` : 'Descanso'}
                    </span>
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {dayTasks.length === 0 ? (
                      <p className="text-[11px] text-slate-400">Sem blocos</p>
                    ) : (
                      dayTasks.map((dt) => (
                        <div
                          key={dt.id}
                          className="p-2 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-[11px]"
                        >
                          <p
                            className={`font-medium line-clamp-2 ${
                              dt.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {dt.title}
                          </p>
                          <p className="text-slate-500 font-mono tabular-nums mt-0.5">
                            {dt.scheduledTime || scheduleConfig.preferredTimeSlot} · {dt.estimatedMinutes}m
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Task Creator + Task List */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleCreateTask}
          className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3 h-fit"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Criar tarefa e prazo
          </h2>
          <div>
            <label htmlFor="tk-title" className="block text-xs font-medium mb-1">Atividade</label>
            <input
              id="tk-title"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Ex: Estudar módulo de Docker Compose"
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="tk-due" className="block text-xs font-medium mb-1">Data limite</label>
              <input
                id="tk-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label htmlFor="tk-day" className="block text-xs font-medium mb-1">Dia na semana</label>
              <select
                id="tk-day"
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                {WEEKDAYS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="tk-time" className="block text-xs font-medium mb-1">Horário</label>
              <input
                id="tk-time"
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="w-full px-2 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label htmlFor="tk-min" className="block text-xs font-medium mb-1">Duração (m)</label>
              <input
                id="tk-min"
                type="number"
                min={15}
                step={15}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                className="w-full px-2 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label htmlFor="tk-prio" className="block text-xs font-medium mb-1">Prioridade</label>
              <select
                id="tk-prio"
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'alta' | 'media' | 'baixa')}
                className="w-full px-2 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                <option value="alta">Alta</option>
                <option value="media">Média</option>
                <option value="baixa">Baixa</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tk-course" className="block text-xs font-medium mb-1">Curso associado (opcional)</label>
            <select
              id="tk-course"
              value={linkedCourseId}
              onChange={(e) => setLinkedCourseId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            >
              <option value="">Nenhum</option>
              {allCourses.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tk-track" className="block text-xs font-medium mb-1">Trilha associada (opcional)</label>
            <select
              id="tk-track"
              value={linkedTrackId}
              onChange={(e) => setLinkedTrackId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            >
              <option value="">Nenhuma</option>
              {tracks.map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar ao planejador
          </button>
        </form>

        <div className="lg:col-span-2 space-y-4">
          <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Pendentes ({pendingTasks.length})
            </h2>
            {pendingTasks.length === 0 ? (
              <p className="text-xs text-slate-500">Todas as tarefas planejadas foram concluídas.</p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {pendingTasks.map((task) => {
                  const linkedCourse = allCourses.find((c) => c.id === task.linkedCourseId);
                  const linkedTrack = tracks.find((t) => t.id === task.linkedTrackId);
                  return (
                    <li key={task.id} className="py-3 flex items-start justify-between gap-3">
                      <label className="flex items-start gap-3 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={() => onToggleTask(task.id)}
                          className="mt-1 rounded border-slate-300 dark:border-slate-600 text-blue-600"
                        />
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {task.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                            {task.dayOfWeek} {task.scheduledTime} · Prazo: {task.dueDate} · {task.estimatedMinutes} min · Prioridade {task.priority}
                          </p>
                          {(linkedCourse || linkedTrack) && (
                            <p className="text-[11px] text-blue-600 dark:text-blue-400 mt-0.5">
                              {[linkedCourse?.name, linkedTrack?.title].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </div>
                      </label>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`Remover tarefa ${task.title}`}
                        className="p-1.5 text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {completedTasks.length > 0 && (
            <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Concluídas ({completedTasks.length})
              </h2>
              <ul className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {completedTasks.map((task) => (
                  <li key={task.id} className="py-2.5 flex items-center justify-between gap-3">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => onToggleTask(task.id)}
                        className="rounded border-slate-300 dark:border-slate-600 text-blue-600"
                      />
                      <span className="line-through text-slate-400">{task.title}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Excluir tarefa concluída ${task.title}`}
                      className="p-1 text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
