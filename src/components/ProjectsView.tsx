import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  FolderGit2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { CourseLevel, PortfolioProject, ProjectStatus } from '../types';
import { sanitizeExternalUrl } from '../utils/learningLogic';

interface ProjectsViewProps {
  projects: PortfolioProject[];
  onToggleProjectStep: (projectId: string, stepId: string) => void;
  onUpdateProjectStatus: (projectId: string, status: ProjectStatus, githubUrl?: string) => void;
  onAddCustomProject: (project: Omit<PortfolioProject, 'id'>) => void;
  onDeleteProject: (projectId: string) => void;
}

const LEVEL_LABELS: Record<CourseLevel, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

const STATUS_LABELS: Record<ProjectStatus, string> = {
  nao_iniciado: 'Não iniciado',
  em_desenvolvimento: 'Em desenvolvimento',
  concluido: 'Concluído',
};

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  onToggleProjectStep,
  onUpdateProjectStatus,
  onAddCustomProject,
  onDeleteProject,
}) => {
  const [levelFilter, setLevelFilter] = useState<'todos' | CourseLevel>('todos');
  const [categoryFilter, setCategoryFilter] = useState('todas');
  const [showModal, setShowModal] = useState(false);

  // Add project form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [objective, setObjective] = useState('');
  const [level, setLevel] = useState<CourseLevel>('intermediario');
  const [category, setCategory] = useState('Programação & Banco de Dados');
  const [techsText, setTechsText] = useState('TypeScript, React, PostgreSQL');
  const [stepsText, setStepsText] = useState('Definir arquitetura\nImplementar funcionalidades\nDocumentar README');
  const [githubUrl, setGithubUrl] = useState('https://github.com/');
  const [repoDrafts, setRepoDrafts] = useState<Record<string, string>>({});

  const categories = useMemo(
    () => Array.from(new Set(projects.map((p) => p.category))),
    [projects]
  );

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (levelFilter !== 'todos' && p.level !== levelFilter) return false;
      if (categoryFilter !== 'todas' && p.category !== categoryFilter) return false;
      return true;
    });
  }, [projects, levelFilter, categoryFilter]);

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) return;
    const parsedSteps = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((st, idx) => ({
        id: `cp-step-${Date.now()}-${idx}`,
        title: st,
        completed: false,
      }));
    const techs = techsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    onAddCustomProject({
      title: title.trim(),
      description: description.trim() || 'Projeto prático para fortalecimento de portfólio.',
      objective: objective.trim() || 'Consolidar conhecimentos técnicos na prática.',
      level,
      category,
      technologies: techs,
      steps: parsedSteps,
      skills: techs,
      githubUrl: sanitizeExternalUrl(githubUrl) || undefined,
      status: 'em_desenvolvimento',
      isCustom: true,
      isDemoData: false,
    });

    setTitle('');
    setDescription('');
    setObjective('');
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Projetos práticos e portfólio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Aplique o conhecimento em desafios estruturados por nível e vincule seus repositórios GitHub.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Novo projeto
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {(['todos', 'iniciante', 'intermediario', 'avancado'] as const).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevelFilter(lv)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                levelFilter === lv
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {lv === 'todos' ? 'Todos os níveis' : LEVEL_LABELS[lv]}
            </button>
          ))}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filtrar projetos por área"
          className="px-3.5 py-2 text-xs rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"
        >
          <option value="todas">Todas as áreas</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((proj) => {
          const doneSteps = proj.steps.filter((s) => s.completed).length;
          const safeGit = sanitizeExternalUrl(proj.githubUrl);
          const draftRepo = repoDrafts[proj.id] ?? proj.githubUrl ?? '';

          return (
            <article
              key={proj.id}
              className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      {proj.category} · {LEVEL_LABELS[proj.level]}
                    </p>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {proj.title}
                    </h2>
                  </div>
                  {proj.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteProject(proj.id)}
                      aria-label={`Remover projeto ${proj.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {proj.description}
                </p>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  <strong className="text-slate-700 dark:text-slate-300">Objetivo:</strong> {proj.objective}
                </p>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tecnologias: {proj.technologies.join(' · ')}
                </p>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Etapas ({doneSteps}/{proj.steps.length})
                  </p>
                  <ul className="space-y-1.5">
                    {proj.steps.map((step) => (
                      <li key={step.id}>
                        <button
                          type="button"
                          onClick={() => onToggleProjectStep(proj.id, step.id)}
                          className="flex items-start gap-2 text-left text-xs group"
                        >
                          {step.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 group-hover:text-blue-500 shrink-0 mt-0.5" />
                          )}
                          <span
                            className={
                              step.completed
                                ? 'line-through text-slate-400'
                                : 'text-slate-700 dark:text-slate-300'
                            }
                          >
                            {step.title}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select
                    value={proj.status}
                    aria-label={`Status do projeto ${proj.title}`}
                    onChange={(e) =>
                      onUpdateProjectStatus(proj.id, e.target.value as ProjectStatus)
                    }
                    className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {Object.entries(STATUS_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>

                  {safeGit && (
                    <a
                      href={safeGit}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <FolderGit2 className="w-3.5 h-3.5" />
                      Repositório
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={draftRepo}
                    onChange={(e) =>
                      setRepoDrafts((prev) => ({ ...prev, [proj.id]: e.target.value }))
                    }
                    placeholder="https://github.com/usuario/projeto"
                    aria-label={`URL do repositório de ${proj.title}`}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdateProjectStatus(proj.id, proj.status, draftRepo)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Salvar link
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-proj-title"
        >
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 id="new-proj-title" className="text-base font-semibold">
                Cadastrar projeto de portfólio
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Fechar modal de projeto"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label htmlFor="np-title" className="block text-xs font-medium mb-1">Nome do projeto</label>
                <input
                  id="np-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="np-cat" className="block text-xs font-medium mb-1">Área</label>
                  <select
                    id="np-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="Programação & Banco de Dados">Programação & Banco de Dados</option>
                    <option value="Inteligência Artificial">Inteligência Artificial</option>
                    <option value="Cloud">Cloud</option>
                    <option value="Análise de Dados">Análise de Dados</option>
                    <option value="Cibersegurança">Cibersegurança</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="np-level" className="block text-xs font-medium mb-1">Nível</label>
                  <select
                    id="np-level"
                    value={level}
                    onChange={(e) => setLevel(e.target.value as CourseLevel)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="iniciante">Iniciante</option>
                    <option value="intermediario">Intermediário</option>
                    <option value="avancado">Avançado</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="np-desc" className="block text-xs font-medium mb-1">Descrição</label>
                <textarea
                  id="np-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label htmlFor="np-obj" className="block text-xs font-medium mb-1">Objetivo técnico</label>
                <input
                  id="np-obj"
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label htmlFor="np-tech" className="block text-xs font-medium mb-1">Tecnologias (vírgula)</label>
                <input
                  id="np-tech"
                  value={techsText}
                  onChange={(e) => setTechsText(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label htmlFor="np-steps" className="block text-xs font-medium mb-1">Etapas (uma por linha)</label>
                <textarea
                  id="np-steps"
                  rows={3}
                  value={stepsText}
                  onChange={(e) => setStepsText(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label htmlFor="np-git" className="block text-xs font-medium mb-1">Repositório GitHub (opcional)</label>
                <input
                  id="np-git"
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                >
                  Salvar projeto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
