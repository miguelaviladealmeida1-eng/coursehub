import React, { useState } from 'react';
import {
  BookOpen,
  Clock,
  ExternalLink,
  FileText,
  History,
  Link2,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import type {
  Course,
  CoursePersonalStatus,
  StudyGoal,
  StudyLink,
  StudyNote,
  WorkspaceData,
} from '../types';
import { sanitizeExternalUrl } from '../utils/learningLogic';

interface MyStudiesViewProps {
  workspace: WorkspaceData;
  allCourses: Course[];
  onSetCourseStatus: (courseId: string, status: CoursePersonalStatus, progress?: number) => void;
  onAddNote: (note: Omit<StudyNote, 'id' | 'updatedAt'>) => void;
  onDeleteNote: (id: string) => void;
  onAddLink: (link: Omit<StudyLink, 'id' | 'createdAt'>) => void;
  onDeleteLink: (id: string) => void;
  onAddGoal: (goal: Omit<StudyGoal, 'id'>) => void;
  onIncrementGoal: (id: string, delta: number) => void;
  onDeleteGoal: (id: string) => void;
  onLogStudyHours: (payload: { date: string; hours: number; courseId?: string; topic: string }) => void;
}

export const MyStudiesView: React.FC<MyStudiesViewProps> = ({
  workspace,
  allCourses,
  onSetCourseStatus,
  onAddNote,
  onDeleteNote,
  onAddLink,
  onDeleteLink,
  onAddGoal,
  onIncrementGoal,
  onDeleteGoal,
  onLogStudyHours,
}) => {
  const [tab, setTab] = useState<'courses' | 'notes' | 'links' | 'goals' | 'hours'>('courses');
  const [courseFilter, setCourseFilter] = useState<'salvos' | 'quero_estudar' | 'em_andamento' | 'concluido'>('em_andamento');

  // Note form
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteKind, setNoteKind] = useState<'anotacao' | 'resumo'>('anotacao');
  const [noteCourseId, setNoteCourseId] = useState('');

  // Link form
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkCategory, setLinkCategory] = useState('Documentação');
  const [linkError, setLinkError] = useState<string | null>(null);

  // Goal form
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('20');
  const [goalUnit, setGoalUnit] = useState('h');
  const [goalDeadline, setGoalDeadline] = useState('2026-12-30');

  // Hours log form
  const [logDate, setLogDate] = useState(new Date().toISOString().slice(0, 10));
  const [logHours, setLogHours] = useState('1.5');
  const [logTopic, setLogTopic] = useState('');
  const [logCourseId, setLogCourseId] = useState('');

  const filteredCourses = allCourses.filter((c) => {
    const prog = workspace.courseProgress[c.id];
    if (courseFilter === 'salvos') return Boolean(prog?.saved);
    return prog?.status === courseFilter;
  });

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    const course = allCourses.find((c) => c.id === noteCourseId);
    onAddNote({
      title: noteTitle.trim(),
      content: noteContent.trim(),
      kind: noteKind,
      courseId: course?.id,
      courseName: course?.name,
    });
    setNoteTitle('');
    setNoteContent('');
  };

  const handleCreateLink = (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError(null);
    const safe = sanitizeExternalUrl(linkUrl);
    if (!linkTitle.trim() || !safe) {
      setLinkError('Informe um título e uma URL válida iniciando com https:// ou http://.');
      return;
    }
    onAddLink({
      title: linkTitle.trim(),
      url: safe,
      category: linkCategory.trim() || 'Referência',
    });
    setLinkTitle('');
    setLinkUrl('https://');
  };

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    onAddGoal({
      title: goalTitle.trim(),
      targetValue: Math.max(1, Number(goalTarget) || 10),
      currentValue: 0,
      unit: goalUnit.trim() || 'un',
      deadline: goalDeadline,
      completed: false,
    });
    setGoalTitle('');
  };

  const handleCreateLog = (e: React.FormEvent) => {
    e.preventDefault();
    const hours = Number(logHours);
    if (!logTopic.trim() || Number.isNaN(hours) || hours <= 0) return;
    onLogStudyHours({
      date: logDate,
      hours,
      courseId: logCourseId || undefined,
      topic: logTopic.trim(),
    });
    setLogTopic('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Meus estudos
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Área pessoal para organizar cursos, anotações, resumos, links úteis, metas e registro de horas.
        </p>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
        {[
          { id: 'courses', label: 'Meus cursos', icon: BookOpen },
          { id: 'notes', label: `Anotações e resumos (${workspace.notes.length})`, icon: FileText },
          { id: 'links', label: `Links úteis (${workspace.usefulLinks.length})`, icon: Link2 },
          { id: 'goals', label: `Metas (${workspace.goals.length})`, icon: Target },
          { id: 'hours', label: `Horas e histórico (${workspace.studyLogs.length})`, icon: Clock },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'courses' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
            {[
              { id: 'em_andamento', label: 'Em andamento' },
              { id: 'quero_estudar', label: 'Lista de desejos' },
              { id: 'salvos', label: 'Cursos salvos' },
              { id: 'concluido', label: 'Concluídos' },
            ].map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setCourseFilter(sub.id as typeof courseFilter)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  courseFilter === sub.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {filteredCourses.length === 0 ? (
            <div className="p-8 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
              Nenhum curso nesta lista ainda. Explore o catálogo para salvar ou iniciar cursos.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCourses.map((course) => {
                const prog = workspace.courseProgress[course.id];
                const pct = prog?.progressPercent ?? 0;
                return (
                  <article
                    key={course.id}
                    className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                          {course.institutionName} · {course.category}
                        </p>
                        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          {course.name}
                        </h2>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {pct}%
                      </span>
                    </div>

                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-blue-600" style={{ width: `${pct}%` }} />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onSetCourseStatus(
                              course.id,
                              pct + 20 >= 100 ? 'concluido' : 'em_andamento',
                              Math.min(100, pct + 20)
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                        >
                          +20% progresso
                        </button>
                        {prog?.status !== 'concluido' && (
                          <button
                            type="button"
                            onClick={() => onSetCourseStatus(course.id, 'concluido', 100)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                          >
                            Concluir
                          </button>
                        )}
                      </div>
                      {sanitizeExternalUrl(course.officialUrl) && (
                        <a
                          href={sanitizeExternalUrl(course.officialUrl)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Acessar
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateNote}
            className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3 h-fit"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Nova anotação ou resumo
            </h2>
            <div>
              <label htmlFor="nt-title" className="block text-xs font-medium mb-1">Título</label>
              <input
                id="nt-title"
                required
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Ex: Conceitos de Índices B-Tree"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="nt-kind" className="block text-xs font-medium mb-1">Tipo</label>
                <select
                  id="nt-kind"
                  value={noteKind}
                  onChange={(e) => setNoteKind(e.target.value as 'anotacao' | 'resumo')}
                  className="w-full px-2.5 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="anotacao">Anotação</option>
                  <option value="resumo">Resumo</option>
                </select>
              </div>
              <div>
                <label htmlFor="nt-course" className="block text-xs font-medium mb-1">Curso (opcional)</label>
                <select
                  id="nt-course"
                  value={noteCourseId}
                  onChange={(e) => setNoteCourseId(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="">Geral</option>
                  {allCourses.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="nt-body" className="block text-xs font-medium mb-1">Conteúdo</label>
              <textarea
                id="nt-body"
                required
                rows={4}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Registre aprendizados, comandos e pontos de revisão..."
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Salvar anotação
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {workspace.notes.length === 0 ? (
              <div className="p-8 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
                Nenhuma anotação criada ainda.
              </div>
            ) : (
              workspace.notes.map((note) => (
                <article
                  key={note.id}
                  className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                        {note.kind === 'resumo' ? 'Resumo' : 'Anotação'}
                        {note.courseName ? ` · ${note.courseName}` : ''}
                        {' · '}
                        {note.updatedAt.slice(0, 10)}
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {note.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      aria-label={`Excluir anotação ${note.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                    {note.content}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'links' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateLink}
            className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3 h-fit"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Adicionar material ou link útil
            </h2>
            {linkError && <p className="text-xs text-red-500">{linkError}</p>}
            <div>
              <label htmlFor="lk-title" className="block text-xs font-medium mb-1">Título</label>
              <input
                id="lk-title"
                required
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                placeholder="Ex: Documentação Oficial TypeScript"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label htmlFor="lk-url" className="block text-xs font-medium mb-1">URL</label>
              <input
                id="lk-url"
                type="url"
                required
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label htmlFor="lk-cat" className="block text-xs font-medium mb-1">Categoria</label>
              <input
                id="lk-cat"
                value={linkCategory}
                onChange={(e) => setLinkCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
            >
              Salvar link
            </button>
          </form>

          <div className="lg:col-span-2 divide-y divide-slate-200 dark:divide-slate-800 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
            {workspace.usefulLinks.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">Nenhum link salvo ainda.</p>
            ) : (
              workspace.usefulLinks.map((lk) => {
                const safe = sanitizeExternalUrl(lk.url);
                return (
                  <div key={lk.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400">{lk.category}</p>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {lk.title}
                      </p>
                      {safe && (
                        <a
                          href={safe}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline mt-0.5"
                        >
                          {lk.url}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteLink(lk.id)}
                      aria-label={`Remover link ${lk.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-500 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === 'goals' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateGoal}
            className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3 h-fit"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Nova meta de aprendizagem
            </h2>
            <div>
              <label htmlFor="gl-title" className="block text-xs font-medium mb-1">Objetivo</label>
              <input
                id="gl-title"
                required
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="Ex: Resolver 30 exercícios de SQL"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="gl-target" className="block text-xs font-medium mb-1">Alvo</label>
                <input
                  id="gl-target"
                  type="number"
                  min={1}
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label htmlFor="gl-unit" className="block text-xs font-medium mb-1">Unidade</label>
                <input
                  id="gl-unit"
                  value={goalUnit}
                  onChange={(e) => setGoalUnit(e.target.value)}
                  placeholder="h, %, módulos"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
            <div>
              <label htmlFor="gl-deadline" className="block text-xs font-medium mb-1">Prazo</label>
              <input
                id="gl-deadline"
                type="date"
                value={goalDeadline}
                onChange={(e) => setGoalDeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
            >
              Criar meta
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {workspace.goals.map((g) => {
              const pct = Math.min(100, Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100));
              return (
                <article
                  key={g.id}
                  className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {g.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                        {g.currentValue} / {g.targetValue} {g.unit} ({pct}%) · Prazo: {g.deadline}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(g.id)}
                      aria-label={`Remover meta ${g.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onIncrementGoal(g.id, 1)}
                      className="px-3 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      +1 {g.unit}
                    </button>
                    <button
                      type="button"
                      onClick={() => onIncrementGoal(g.id, 5)}
                      className="px-3 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      +5 {g.unit}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'hours' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateLog}
            className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3 h-fit"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Registrar sessão de estudo
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="lg-date" className="block text-xs font-medium mb-1">Data</label>
                <input
                  id="lg-date"
                  type="date"
                  required
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label htmlFor="lg-hours" className="block text-xs font-medium mb-1">Horas</label>
                <input
                  id="lg-hours"
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="16"
                  required
                  value={logHours}
                  onChange={(e) => setLogHours(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
            <div>
              <label htmlFor="lg-course" className="block text-xs font-medium mb-1">Curso associado (opcional)</label>
              <select
                id="lg-course"
                value={logCourseId}
                onChange={(e) => setLogCourseId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                <option value="">Estudo livre</option>
                {allCourses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="lg-topic" className="block text-xs font-medium mb-1">Assunto estudado</label>
              <input
                id="lg-topic"
                required
                value={logTopic}
                onChange={(e) => setLogTopic(e.target.value)}
                placeholder="Ex: Testes de integração com Express"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
            >
              Registrar horas
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Sessões registradas
              </h2>
              <ul className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {[...workspace.studyLogs].reverse().map((log) => (
                  <li key={log.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-800 dark:text-slate-200">{log.topic}</p>
                      <p className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">{log.date}</p>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                      +{log.hours}h
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-500" />
                Histórico recente de atividades
              </h2>
              <ul className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {workspace.activities.slice(0, 10).map((act) => (
                  <li key={act.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-800 dark:text-slate-200">{act.title}</p>
                      <p className="text-slate-500 dark:text-slate-400">{act.detail}</p>
                    </div>
                    <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                      +{act.xpEarned} XP
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
