import React, { useState } from 'react';
import {
  Award,
  Check,
  Download,
  Edit3,
  ExternalLink,
  Shield,
  Trophy,
} from 'lucide-react';
import type { Course, DashboardMetrics, UserProfile, WorkspaceData } from '../types';
import { computeTrackProgress, sanitizeExternalUrl } from '../utils/learningLogic';
import { exportProfessionalSummaryPdf } from '../utils/pdfExport';
import { SafeImage } from './SafeImage';
import { GrowthCurveChart } from './SvgCharts';

interface ProfileViewProps {
  workspace: WorkspaceData;
  metrics: DashboardMetrics;
  allCourses: Course[];
  onUpdateProfile: (profile: UserProfile) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  workspace,
  metrics,
  allCourses,
  onUpdateProfile,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<UserProfile>(workspace.profile);
  const [skillsInput, setSkillsInput] = useState(workspace.profile.skills.join(', '));
  const [techsInput, setTechsInput] = useState(workspace.profile.technologies.join(', '));
  const [interestsInput, setInterestsInput] = useState(workspace.profile.interests.join(', '));
  const [savedFeedback, setSavedFeedback] = useState(false);

  const completedCourses = allCourses.filter(
    (c) => workspace.courseProgress[c.id]?.status === 'concluido'
  );
  const completedTracks = workspace.tracks.filter(
    (t) => computeTrackProgress(t).percent === 100
  );
  const finishedProjects = workspace.projects.filter((p) => p.status === 'concluido');

  const growthPoints = [
    { label: 'Início', score: 10 },
    { label: 'Cursos', score: 10 + metrics.completedCount * 20 },
    { label: 'Prática', score: 10 + metrics.completedCount * 20 + Math.round(metrics.totalHoursStudied) },
    { label: 'Credenciais', score: 10 + metrics.completedCount * 20 + Math.round(metrics.totalHoursStudied) + metrics.earnedCertsCount * 35 },
    { label: 'Atual', score: Math.max(25, Math.round(metrics.xp / 12)) },
  ];

  const handleStartEdit = () => {
    setDraft(workspace.profile);
    setSkillsInput(workspace.profile.skills.join(', '));
    setTechsInput(workspace.profile.technologies.join(', '));
    setInterestsInput(workspace.profile.interests.join(', '));
    setEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...draft,
      skills: skillsInput.split(',').map((s) => s.trim()).filter(Boolean),
      technologies: techsInput.split(',').map((s) => s.trim()).filter(Boolean),
      interests: interestsInput.split(',').map((s) => s.trim()).filter(Boolean),
    });
    setEditing(false);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  const safeGithub = sanitizeExternalUrl(workspace.profile.githubUrl);
  const safeLinkedin = sanitizeExternalUrl(workspace.profile.linkedinUrl);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Meu perfil profissional
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Portfólio de competências, histórico de evolução e exportação de currículo de conquistas em PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => exportProfessionalSummaryPdf(workspace, metrics, allCourses)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar resumo em PDF
          </button>
          <button
            type="button"
            onClick={editing ? () => setEditing(false) : handleStartEdit}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
          >
            <Edit3 className="w-3.5 h-3.5" />
            {editing ? 'Cancelar edição' : 'Editar perfil'}
          </button>
        </div>
      </div>

      {savedFeedback && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-2">
          <Check className="w-4 h-4" />
          Perfil profissional atualizado com sucesso.
        </div>
      )}

      {editing ? (
        <form
          onSubmit={handleSave}
          className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Editar dados do perfil
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pf-name" className="block text-xs font-medium mb-1">Nome completo</label>
              <input
                id="pf-name"
                required
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label htmlFor="pf-role" className="block text-xs font-medium mb-1">Título profissional</label>
              <input
                id="pf-role"
                value={draft.roleTitle}
                onChange={(e) => setDraft({ ...draft, roleTitle: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pf-bio" className="block text-xs font-medium mb-1">Descrição pessoal</label>
            <textarea
              id="pf-bio"
              rows={3}
              value={draft.bio}
              onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>

          <div>
            <label htmlFor="pf-obj" className="block text-xs font-medium mb-1">Objetivo profissional</label>
            <input
              id="pf-obj"
              value={draft.objective}
              onChange={(e) => setDraft({ ...draft, objective: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pf-int" className="block text-xs font-medium mb-1">Áreas de interesse (vírgula)</label>
              <input
                id="pf-int"
                value={interestsInput}
                onChange={(e) => setInterestsInput(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label htmlFor="pf-skills" className="block text-xs font-medium mb-1">Habilidades (vírgula)</label>
              <input
                id="pf-skills"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label htmlFor="pf-techs" className="block text-xs font-medium mb-1">Tecnologias conhecidas (vírgula)</label>
              <input
                id="pf-techs"
                value={techsInput}
                onChange={(e) => setTechsInput(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pf-git" className="block text-xs font-medium mb-1">Link do GitHub</label>
              <input
                id="pf-git"
                type="url"
                value={draft.githubUrl}
                onChange={(e) => setDraft({ ...draft, githubUrl: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label htmlFor="pf-li" className="block text-xs font-medium mb-1">Link do LinkedIn</label>
              <input
                id="pf-li"
                type="url"
                value={draft.linkedinUrl}
                onChange={(e) => setDraft({ ...draft, linkedinUrl: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
            >
              Salvar alterações
            </button>
          </div>
        </form>
      ) : (
        <section className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
              <SafeImage
                src={workspace.profile.avatarUrl}
                alt={`Foto de ${workspace.profile.name}`}
              />
            </div>
            <div className="space-y-1 flex-1">
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                Nível {metrics.level} ({metrics.levelTitle}) · {metrics.xp.toLocaleString('pt-BR')} XP interno
              </p>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {workspace.profile.name}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {workspace.profile.roleTitle}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                {safeGithub && (
                  <a
                    href={safeGithub}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    GitHub
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {safeLinkedin && (
                  <a
                    href={safeLinkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    LinkedIn
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {workspace.profile.bio}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs">
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Objetivo profissional</p>
              <p className="text-slate-600 dark:text-slate-400">{workspace.profile.objective}</p>
            </div>
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Habilidades</p>
              <p className="text-slate-600 dark:text-slate-400">
                {workspace.profile.skills.join(' · ') || 'Nenhuma informada'}
              </p>
            </div>
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Tecnologias conhecidas</p>
              <p className="text-slate-600 dark:text-slate-400">
                {workspace.profile.technologies.join(' · ') || 'Nenhuma informada'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Professional Growth Section */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Professional Growth
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Evolução consolidada de cursos concluídos, prática acumulada e qualificações registradas ao longo do tempo
          </p>
        </div>

        <GrowthCurveChart points={growthPoints} />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <p className="text-slate-500 dark:text-slate-400">Cursos concluídos</p>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {completedCourses.length}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Trilhas concluídas</p>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {completedTracks.length}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Credenciais externas</p>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {workspace.earnedCertifications.length}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Projetos entregues</p>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {finishedProjects.length}
            </p>
          </div>
        </div>
      </section>

      {/* Distinction: Official External Credentials vs Platform Internal Badges */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
              <Award className="w-4 h-4 text-blue-500" />
              Certificações externas registradas
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Emitidas por instituições</span>
          </div>
          {workspace.earnedCertifications.length === 0 ? (
            <p className="text-xs text-slate-500">Nenhuma certificação externa registrada ainda.</p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {workspace.earnedCertifications.map((c) => (
                <li key={c.id} className="py-2.5">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{c.name}</p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {c.issuerName} · Emissão: {c.issueDate}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
              <Trophy className="w-4 h-4 text-indigo-500" />
              Conquistas internas SkillPath
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
              <Shield className="w-3.5 h-3.5" />
              Gamificação interna
            </span>
          </div>
          <ul className="space-y-2.5 text-xs">
            {metrics.internalBadges.map((b) => (
              <li
                key={b.id}
                className={`p-3 rounded-lg border flex items-center justify-between gap-3 ${
                  b.unlocked
                    ? 'bg-blue-500/5 border-blue-500/30'
                    : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-65'
                }`}
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{b.title}</p>
                  <p className="text-slate-500 dark:text-slate-400">{b.description}</p>
                </div>
                <span className="font-mono text-[11px] shrink-0 text-slate-600 dark:text-slate-300">
                  {b.unlocked ? 'Desbloqueado' : b.requirementLabel}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};
