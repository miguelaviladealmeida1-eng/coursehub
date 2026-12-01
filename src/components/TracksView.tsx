import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { CourseLevel, LearningTrack } from '../types';
import { generateAiTrack } from '../utils/api';
import { computeTrackProgress } from '../utils/learningLogic';

interface TracksViewProps {
  tracks: LearningTrack[];
  selectedTrackId: string | null;
  onSelectTrack: (id: string | null) => void;
  onToggleTrackStep: (trackId: string, stepId: string) => void;
  onCreateCustomTrack: (track: Omit<LearningTrack, 'id'>) => void;
  onDeleteCustomTrack: (trackId: string) => void;
}

const LEVEL_LABELS: Record<CourseLevel, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

export const TracksView: React.FC<TracksViewProps> = ({
  tracks,
  selectedTrackId,
  onSelectTrack,
  onToggleTrackStep,
  onCreateCustomTrack,
  onDeleteCustomTrack,
}) => {
  const [levelFilter, setLevelFilter] = useState<'todos' | CourseLevel>('todos');
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Custom track form state
  const [title, setTitle] = useState('');
  const [role, setRole] = useState('');
  const [description, setDescription] = useState('');
  const [level, setLevel] = useState<CourseLevel>('intermediario');
  const [skillsText, setSkillsText] = useState('');
  const [prereqText, setPrereqText] = useState('');
  const [outcome, setOutcome] = useState('');
  const [stepsText, setStepsText] = useState(
    '1. Fundamentos da área\n2. Prática guiada\n3. Projeto de portfólio'
  );
  const [aiGoal, setAiGoal] = useState('');
  const [aiHoursWeek, setAiHoursWeek] = useState('8');
  const [aiLoading, setAiLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const filteredTracks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tracks.filter((t) => {
      if (levelFilter !== 'todos' && t.level !== levelFilter) return false;
      if (q) {
        const text = `${t.title} ${t.role} ${t.description} ${t.skills.join(' ')}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [tracks, levelFilter, search]);

  const activeTrack = tracks.find((t) => t.id === selectedTrackId);

  const handleGenerateWithAI = async () => {
    setModalError(null);
    if (aiGoal.trim().length < 3) {
      setModalError('Descreva o objetivo profissional para gerar a trilha com IA.');
      return;
    }
    setAiLoading(true);
    try {
      const { track } = await generateAiTrack({
        goal: aiGoal.trim(),
        level,
        hoursPerWeek: Number(aiHoursWeek) || 8,
      });
      setTitle(track.title);
      setRole(track.role);
      setDescription(track.description);
      setLevel(track.level);
      setSkillsText(track.skills.join(', '));
      setPrereqText(track.prerequisites.join(', '));
      setOutcome(track.expectedOutcome);
      setStepsText(
        track.steps.map((s) => `${s.title} | ${s.description} | ${s.estimatedHours}h`).join('\n')
      );
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Erro ao gerar trilha com IA.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveCustomTrack = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (title.trim().length < 3) {
      setModalError('Informe um título para a trilha (mínimo 3 caracteres).');
      return;
    }
    const parsedSteps = stepsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        const parts = line.split('|').map((p) => p.trim());
        const stepTitle = parts[0].replace(/^\d+\.\s*/, '');
        const stepDesc = parts[1] || 'Estudo dirigido e exercícios práticos.';
        const hoursMatch = parts[2]?.match(/\d+/);
        const est = hoursMatch ? Number(hoursMatch[0]) : 12;
        return {
          id: `custom-step-${Date.now()}-${index}`,
          title: stepTitle,
          description: stepDesc,
          estimatedHours: est,
          completed: false,
        };
      });

    if (parsedSteps.length === 0) {
      setModalError('Adicione pelo menos uma etapa na trilha.');
      return;
    }

    const totalHours = parsedSteps.reduce((acc, s) => acc + s.estimatedHours, 0);

    onCreateCustomTrack({
      title: title.trim(),
      role: role.trim() || title.trim(),
      description: description.trim() || 'Trilha de aprendizagem personalizada criada no SkillPath.',
      level,
      estimatedHours: totalHours,
      steps: parsedSteps,
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      prerequisites: prereqText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      recommendedProjects: ['Projeto prático aplicado de conclusão'],
      relatedCertIds: [],
      expectedOutcome:
        outcome.trim() || 'Desenvolvimento das competências definidas na trilha.',
      isCustom: true,
      isDemoData: false,
    });

    setTitle('');
    setRole('');
    setDescription('');
    setSkillsText('');
    setPrereqText('');
    setOutcome('');
    setShowCreateModal(false);
  };

  if (activeTrack) {
    const progress = computeTrackProgress(activeTrack);

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onSelectTrack(null)}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para todas as trilhas
          </button>

          {activeTrack.isCustom && (
            <button
              type="button"
              onClick={() => {
                onDeleteCustomTrack(activeTrack.id);
                onSelectTrack(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-red-500 hover:text-red-600"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Excluir trilha personalizada
            </button>
          )}
        </div>

        <section className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                {activeTrack.role} · {LEVEL_LABELS[activeTrack.level]} · {activeTrack.estimatedHours}h estimadas
              </p>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {activeTrack.title}
              </h1>
            </div>
            <div className="min-w-[200px] space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Seu progresso</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {progress.completedSteps}/{progress.totalSteps} etapas ({progress.percent}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-indigo-500 transition-all"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {activeTrack.description}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Pré-requisitos
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                {activeTrack.prerequisites.length > 0
                  ? activeTrack.prerequisites.join(' · ')
                  : 'Nenhum pré-requisito obrigatório'}
              </p>
            </div>
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Habilidades desenvolvidas
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                {activeTrack.skills.join(' · ')}
              </p>
            </div>
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Resultado esperado
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                {activeTrack.expectedOutcome}
              </p>
            </div>
          </div>
        </section>

        {/* Steps Checklist */}
        <section className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Etapas da formação ({activeTrack.steps.length})
          </h2>
          <ol className="divide-y divide-slate-200 dark:divide-slate-800">
            {activeTrack.steps.map((step, index) => (
              <li key={step.id} className="py-3.5 flex items-start justify-between gap-4">
                <button
                  type="button"
                  onClick={() => onToggleTrackStep(activeTrack.id, step.id)}
                  className="flex items-start gap-3 text-left flex-1 group"
                >
                  <span className="mt-0.5 text-blue-600 dark:text-blue-400 shrink-0">
                    {step.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-400 group-hover:text-blue-500" />
                    )}
                  </span>
                  <div>
                    <p
                      className={`text-sm font-medium ${
                        step.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {String(index + 1).padStart(2, '0')}. {step.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {step.description}
                    </p>
                  </div>
                </button>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0 inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {step.estimatedHours}h
                </span>
              </li>
            ))}
          </ol>
        </section>

        {activeTrack.recommendedProjects.length > 0 && (
          <section className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Projetos práticos recomendados
            </h2>
            <ul className="list-disc pl-4 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              {activeTrack.recommendedProjects.map((proj) => (
                <li key={proj}>{proj}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Trilhas de aprendizagem e formações
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Roteiros estruturados por carreira com etapas práticas, projetos e acompanhamento individual.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Criar trilha personalizada
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar trilha por carreira ou tecnologia..."
          aria-label="Buscar trilhas"
          className="w-full sm:max-w-sm px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {(['todos', 'iniciante', 'intermediario', 'avancado'] as const).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevelFilter(lv)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                levelFilter === lv
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {lv === 'todos' ? 'Todos' : LEVEL_LABELS[lv]}
            </button>
          ))}
        </div>
      </div>

      {/* Tracks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredTracks.map((track) => {
          const prog = computeTrackProgress(track);
          return (
            <article
              key={track.id}
              className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-indigo-600 dark:text-indigo-400 font-medium inline-flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" />
                    {track.isCustom ? 'Trilha personalizada' : LEVEL_LABELS[track.level]}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {track.steps.length} etapas · {track.estimatedHours}h
                  </span>
                </div>

                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {track.title}
                </h2>

                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                  {track.description}
                </p>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {track.skills.slice(0, 5).join(' · ')}
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Progresso</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {prog.completedSteps}/{prog.totalSteps} ({prog.percent}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 transition-all"
                      style={{ width: `${prog.percent}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectTrack(track.id)}
                  className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
                >
                  Abrir roteiro e etapas
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Create Custom Track Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-track-title"
        >
          <div className="w-full max-w-2xl rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 id="custom-track-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Criar trilha de aprendizagem personalizada
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Fechar modal de trilha"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {/* Optional AI Generator */}
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                  Gerar estrutura inicial com SkillPath AI (opcional)
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={aiGoal}
                    onChange={(e) => setAiGoal(e.target.value)}
                    placeholder="Ex: Tornar-me Engenheiro de Dados em Cloud AWS"
                    className="flex-1 px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={aiHoursWeek}
                    onChange={(e) => setAiHoursWeek(e.target.value)}
                    aria-label="Horas por semana"
                    className="w-24 px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700"
                  />
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={handleGenerateWithAI}
                    className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-medium whitespace-nowrap"
                  >
                    {aiLoading ? 'Gerando...' : 'Gerar com IA'}
                  </button>
                </div>
              </div>

              {modalError && (
                <p className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-500">
                  {modalError}
                </p>
              )}

              <form onSubmit={handleSaveCustomTrack} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ct-title" className="block text-xs font-medium mb-1">Nome da trilha</label>
                    <input
                      id="ct-title"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Ex: Engenheiro de Plataforma"
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="ct-level" className="block text-xs font-medium mb-1">Nível</label>
                    <select
                      id="ct-level"
                      value={level}
                      onChange={(e) => setLevel(e.target.value as CourseLevel)}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    >
                      <option value="iniciante">Iniciante</option>
                      <option value="intermediario">Intermediário</option>
                      <option value="avancado">Avançado</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="ct-desc" className="block text-xs font-medium mb-1">Descrição e objetivo</label>
                  <textarea
                    id="ct-desc"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="O que você deseja dominar ao final desta trilha..."
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>

                <div>
                  <label htmlFor="ct-steps" className="block text-xs font-medium mb-1">
                    Etapas (uma por linha — opcionalmente use Título | Descrição | 12h)
                  </label>
                  <textarea
                    id="ct-steps"
                    rows={5}
                    value={stepsText}
                    onChange={(e) => setStepsText(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ct-skills" className="block text-xs font-medium mb-1">Habilidades (separadas por vírgula)</label>
                    <input
                      id="ct-skills"
                      value={skillsText}
                      onChange={(e) => setSkillsText(e.target.value)}
                      placeholder="Docker, Kubernetes, Terraform"
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="ct-outcome" className="block text-xs font-medium mb-1">Resultado esperado</label>
                    <input
                      id="ct-outcome"
                      value={outcome}
                      onChange={(e) => setOutcome(e.target.value)}
                      placeholder="Construir ambientes resilientes em produção"
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                  >
                    Salvar trilha
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
