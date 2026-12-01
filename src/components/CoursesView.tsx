import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  Filter,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';
import { COURSE_CATEGORIES, INSTITUTIONS } from '../data/catalogData';
import type {
  Course,
  CourseCategory,
  CourseFilterState,
  CourseLevel,
  CourseModality,
  CoursePersonalStatus,
  CoursePriceType,
  WorkspaceData,
} from '../types';
import {
  DEFAULT_COURSE_FILTERS,
  filterCourses,
  sanitizeExternalUrl,
} from '../utils/learningLogic';
import { SafeImage } from './SafeImage';

interface CoursesViewProps {
  allCourses: Course[];
  courseProgress: WorkspaceData['courseProgress'];
  initialInstitutionId?: string | null;
  onClearInitialInstitution?: () => void;
  onSetCourseStatus: (courseId: string, status: CoursePersonalStatus, progressPercent?: number) => void;
  onToggleSaved: (courseId: string) => void;
  onAddCustomCourse: (course: Omit<Course, 'id'>) => void;
}

const STATUS_LABELS: Record<CoursePersonalStatus, string> = {
  nao_iniciado: 'Não iniciado',
  quero_estudar: 'Quero estudar',
  em_andamento: 'Em andamento',
  concluido: 'Concluído',
  abandonado: 'Abandonado',
};

const LEVEL_LABELS: Record<CourseLevel, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

export const CoursesView: React.FC<CoursesViewProps> = ({
  allCourses,
  courseProgress,
  initialInstitutionId,
  onClearInitialInstitution,
  onSetCourseStatus,
  onToggleSaved,
  onAddCustomCourse,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<CourseFilterState>(() =>
    initialInstitutionId
      ? { ...DEFAULT_COURSE_FILTERS, institutionId: initialInstitutionId }
      : DEFAULT_COURSE_FILTERS
  );
  const [showFilters, setShowFilters] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    if (initialInstitutionId) {
      setFilters((prev) => ({ ...prev, institutionId: initialInstitutionId }));
    }
  }, [initialInstitutionId]);

  // Create custom course form
  const [newName, setNewName] = useState('');
  const [newInstitution, setNewInstitution] = useState('Outra instituição');
  const [newCategory, setNewCategory] = useState<CourseCategory>('Programação');
  const [newLevel, setNewLevel] = useState<CourseLevel>('iniciante');
  const [newHours, setNewHours] = useState('20');
  const [newLanguage, setNewLanguage] = useState('Português');
  const [newModality, setNewModality] = useState<CourseModality>('online');
  const [newPriceType, setNewPriceType] = useState<CoursePriceType>('gratuito');
  const [newUrl, setNewUrl] = useState('https://');
  const [newDesc, setNewDesc] = useState('');
  const [newHasCert, setNewHasCert] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(
    () => filterCourses(allCourses, filters, searchQuery, courseProgress),
    [allCourses, filters, searchQuery, courseProgress]
  );

  const languages = useMemo(
    () => Array.from(new Set(allCourses.map((c) => c.language))),
    [allCourses]
  );

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (newName.trim().length < 3) {
      setFormError('Informe o nome do curso (mínimo 3 caracteres).');
      return;
    }
    const safeUrl = sanitizeExternalUrl(newUrl);
    if (!safeUrl) {
      setFormError('Informe um link oficial válido iniciando com https:// ou http://.');
      return;
    }
    onAddCustomCourse({
      name: newName.trim(),
      institutionId: 'custom',
      institutionName: newInstitution.trim() || 'Cadastro pessoal',
      description: newDesc.trim() || 'Curso adicionado manualmente ao acervo pessoal.',
      category: newCategory,
      level: newLevel,
      durationHours: Math.max(1, Number(newHours) || 10),
      language: newLanguage,
      modality: newModality,
      priceType: newPriceType,
      priceLabel: newPriceType === 'gratuito' ? 'Gratuito' : 'Pago',
      hasCertificate: newHasCert,
      officialUrl: safeUrl,
      skills: [newCategory],
      isCustom: true,
      isDemoData: false,
    });
    setNewName('');
    setNewDesc('');
    setNewUrl('https://');
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Explorar cursos
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Catálogo multi-institucional com filtros por área, nível, carga horária, idioma e certificação.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Filter className="w-3.5 h-3.5" />
            {showFilters ? 'Ocultar filtros' : 'Exibir filtros'}
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Cadastrar curso
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Pesquisar por nome, assunto, tecnologia (ex: Python, AWS, React) ou instituição..."
            aria-label="Pesquisar cursos"
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <div>
              <label htmlFor="f-category" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Categoria
              </label>
              <select
                id="f-category"
                value={filters.category}
                onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="todas">Todas as categorias (20)</option>
                {COURSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="f-level" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Nível
              </label>
              <select
                id="f-level"
                value={filters.level}
                onChange={(e) => setFilters((f) => ({ ...f, level: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="todos">Todos os níveis</option>
                <option value="iniciante">Iniciante</option>
                <option value="intermediario">Intermediário</option>
                <option value="avancado">Avançado</option>
              </select>
            </div>

            <div>
              <label htmlFor="f-price" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Preço
              </label>
              <select
                id="f-price"
                value={filters.priceType}
                onChange={(e) => setFilters((f) => ({ ...f, priceType: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="todos">Gratuito e Pago</option>
                <option value="gratuito">Gratuito</option>
                <option value="pago">Pago</option>
              </select>
            </div>

            <div>
              <label htmlFor="f-inst" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Instituição
              </label>
              <select
                id="f-inst"
                value={filters.institutionId}
                onChange={(e) => setFilters((f) => ({ ...f, institutionId: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="todas">Todas as instituições</option>
                {INSTITUTIONS.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="f-duration" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Duração
              </label>
              <select
                id="f-duration"
                value={filters.durationRange}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    durationRange: e.target.value as CourseFilterState['durationRange'],
                  }))
                }
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="todos">Qualquer duração</option>
                <option value="curto">Curta (até 20h)</option>
                <option value="medio">Média (21h – 60h)</option>
                <option value="longo">Longa (+60h)</option>
              </select>
            </div>

            <div>
              <label htmlFor="f-lang" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Idioma
              </label>
              <select
                id="f-lang"
                value={filters.language}
                onChange={(e) => setFilters((f) => ({ ...f, language: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="todos">Todos os idiomas</option>
                {languages.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="f-mod" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Modalidade
              </label>
              <select
                id="f-mod"
                value={filters.modality}
                onChange={(e) => setFilters((f) => ({ ...f, modality: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="todas">Todas as modalidades</option>
                <option value="online">Online</option>
                <option value="presencial">Presencial</option>
                <option value="hibrido">Híbrido</option>
              </select>
            </div>

            <div>
              <label htmlFor="f-status" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Meu status
              </label>
              <select
                id="f-status"
                value={filters.personalStatus}
                onChange={(e) => setFilters((f) => ({ ...f, personalStatus: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="todos">Qualquer status</option>
                <option value="quero_estudar">Quero estudar</option>
                <option value="em_andamento">Em andamento</option>
                <option value="concluido">Concluído</option>
                <option value="abandonado">Abandonado</option>
              </select>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={filters.certificateOnly}
              onChange={(e) =>
                setFilters((f) => ({ ...f, certificateOnly: e.target.checked }))
              }
              className="rounded border-slate-300 dark:border-slate-600 text-blue-600"
            />
            Apenas cursos com certificado disponível
          </label>

          <div className="flex items-center gap-4">
            <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {filtered.length} {filtered.length === 1 ? 'curso encontrado' : 'cursos encontrados'}
            </span>
            <button
              type="button"
              onClick={() => {
                setFilters(DEFAULT_COURSE_FILTERS);
                setSearchQuery('');
                onClearInitialInstitution?.();
              }}
              className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
            >
              Limpar filtros
            </button>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Nenhum curso corresponde aos filtros selecionados.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilters(DEFAULT_COURSE_FILTERS);
              setSearchQuery('');
              onClearInitialInstitution?.();
            }}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium"
          >
            Restaurar catálogo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((course) => {
            const prog = courseProgress[course.id];
            const currentStatus = prog?.status ?? 'nao_iniciado';
            const isSaved = prog?.saved ?? false;
            const safeOfficialUrl = sanitizeExternalUrl(course.officialUrl);

            return (
              <article
                key={course.id}
                className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col justify-between hover:border-blue-500/40 transition-colors"
              >
                <div>
                  <div className="h-36 overflow-hidden border-b border-slate-200 dark:border-slate-800">
                    <SafeImage
                      src={course.coverImage}
                      alt={course.name}
                      fallbackLabel={course.institutionName}
                    />
                  </div>
                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-blue-600 dark:text-blue-400 truncate">
                        {course.institutionName}
                      </p>
                      <button
                        type="button"
                        onClick={() => onToggleSaved(course.id)}
                        aria-label={isSaved ? `Remover ${course.name} dos salvos` : `Salvar ${course.name}`}
                        className={`p-1.5 rounded-md transition-colors ${
                          isSaved
                            ? 'text-blue-600 dark:text-blue-400 bg-blue-500/10'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                      {course.name}
                    </h2>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {course.category} · {LEVEL_LABELS[course.level]} · {course.durationHours}h · {course.language}
                    </p>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {course.description}
                    </p>

                    <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{course.priceType === 'gratuito' ? 'Gratuito' : 'Pago'}</span>
                      <span>·</span>
                      <span>{course.modality}</span>
                      <span>·</span>
                      <span>{course.hasCertificate ? 'Com certificado' : 'Sem certificado'}</span>
                      {course.rating !== undefined && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-500">
                            <Star className="w-3 h-3 fill-amber-500" />
                            {course.rating.toFixed(1)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-5 py-4 bg-slate-50/70 dark:bg-slate-900/40 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor={`status-${course.id}`} className="text-[11px] text-slate-500 dark:text-slate-400">
                      Status:
                    </label>
                    <select
                      id={`status-${course.id}`}
                      value={currentStatus}
                      onChange={(e) =>
                        onSetCourseStatus(course.id, e.target.value as CoursePersonalStatus)
                      }
                      className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                    >
                      {Object.entries(STATUS_LABELS).map(([val, label]) => (
                        <option key={val} value={val}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedCourse(course)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
                    >
                      Ver detalhes
                    </button>
                    {safeOfficialUrl && (
                      <a
                        href={safeOfficialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Acessar curso
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Course Detail Modal */}
      {selectedCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="course-detail-title"
        >
          <div className="w-full max-w-xl rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="min-w-0">
                <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                  {selectedCourse.institutionName} · {selectedCourse.category}
                </p>
                <h2 id="course-detail-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {selectedCourse.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                aria-label="Fechar detalhes do curso"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {selectedCourse.description}
              </p>

              <div className="grid grid-cols-2 gap-3 text-xs p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Nível:</span>{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{LEVEL_LABELS[selectedCourse.level]}</strong>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Carga horária:</span>{' '}
                  <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{selectedCourse.durationHours}h</strong>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Idioma:</span>{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{selectedCourse.language}</strong>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Modalidade:</span>{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{selectedCourse.modality}</strong>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Investimento:</span>{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{selectedCourse.priceLabel || selectedCourse.priceType}</strong>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Certificado:</span>{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{selectedCourse.hasCertificate ? 'Disponível' : 'Não informado'}</strong>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Competências abordadas
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  {selectedCourse.skills.join(' · ')}
                </p>
              </div>

              {selectedCourse.isDemoData && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 pt-3">
                  Observação: carga horária estimada e avaliações numéricas exibidas como conteúdo demonstrativo. Confirme detalhes atualizados no site oficial.
                </p>
              )}

              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Progresso pessoal
                  </span>
                  <span className="font-mono tabular-nums font-semibold">
                    {courseProgress[selectedCourse.id]?.progressPercent ?? 0}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={courseProgress[selectedCourse.id]?.progressPercent ?? 0}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    const nextStatus: CoursePersonalStatus =
                      val >= 100 ? 'concluido' : val > 0 ? 'em_andamento' : 'quero_estudar';
                    onSetCourseStatus(selectedCourse.id, nextStatus, val);
                  }}
                  aria-label="Ajustar progresso do curso"
                  className="w-full accent-blue-600"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                Fechar
              </button>
              {sanitizeExternalUrl(selectedCourse.officialUrl) && (
                <a
                  href={sanitizeExternalUrl(selectedCourse.officialUrl)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                >
                  Ir para página oficial
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Custom Course Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-course-title"
        >
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 id="create-course-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Cadastrar curso no acervo pessoal
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Fechar cadastro de curso"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCourse} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {formError && (
                <p className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-500">
                  {formError}
                </p>
              )}
              <div>
                <label htmlFor="nc-name" className="block text-xs font-medium mb-1">Nome do curso</label>
                <input
                  id="nc-name"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex: Arquitetura de Microsserviços com Go"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="nc-inst" className="block text-xs font-medium mb-1">Instituição / Plataforma</label>
                  <input
                    id="nc-inst"
                    value={newInstitution}
                    onChange={(e) => setNewInstitution(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label htmlFor="nc-cat" className="block text-xs font-medium mb-1">Categoria</label>
                  <select
                    id="nc-cat"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as CourseCategory)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {COURSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="nc-level" className="block text-xs font-medium mb-1">Nível</label>
                  <select
                    id="nc-level"
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value as CourseLevel)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="iniciante">Iniciante</option>
                    <option value="intermediario">Intermediário</option>
                    <option value="avancado">Avançado</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="nc-hours" className="block text-xs font-medium mb-1">Carga horária</label>
                  <input
                    id="nc-hours"
                    type="number"
                    min={1}
                    value={newHours}
                    onChange={(e) => setNewHours(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label htmlFor="nc-price" className="block text-xs font-medium mb-1">Preço</label>
                  <select
                    id="nc-price"
                    value={newPriceType}
                    onChange={(e) => setNewPriceType(e.target.value as CoursePriceType)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="gratuito">Gratuito</option>
                    <option value="pago">Pago</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="nc-lang" className="block text-xs font-medium mb-1">Idioma</label>
                  <input
                    id="nc-lang"
                    value={newLanguage}
                    onChange={(e) => setNewLanguage(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label htmlFor="nc-mod" className="block text-xs font-medium mb-1">Modalidade</label>
                  <select
                    id="nc-mod"
                    value={newModality}
                    onChange={(e) => setNewModality(e.target.value as CourseModality)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="online">Online</option>
                    <option value="presencial">Presencial</option>
                    <option value="hibrido">Híbrido</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="nc-url" className="block text-xs font-medium mb-1">Link oficial</label>
                <input
                  id="nc-url"
                  type="url"
                  required
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label htmlFor="nc-desc" className="block text-xs font-medium mb-1">Descrição</label>
                <textarea
                  id="nc-desc"
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Resumo do conteúdo programático..."
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={newHasCert}
                  onChange={(e) => setNewHasCert(e.target.checked)}
                />
                Possui certificado ao concluir
              </label>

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
                  Salvar curso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
