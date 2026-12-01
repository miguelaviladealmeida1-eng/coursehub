import React, { useMemo, useState } from 'react';
import { ArrowLeft, Award, BookOpen, ExternalLink, Search } from 'lucide-react';
import { CERTIFICATIONS_CATALOG, INSTITUTIONS } from '../data/catalogData';
import type { Course, Institution } from '../types';
import { sanitizeExternalUrl } from '../utils/learningLogic';

interface InstitutionsViewProps {
  allCourses: Course[];
  selectedInstitutionId: string | null;
  onSelectInstitution: (id: string | null) => void;
  onOpenCoursesForInstitution: (institutionId: string) => void;
}

export const InstitutionsView: React.FC<InstitutionsViewProps> = ({
  allCourses,
  selectedInstitutionId,
  onSelectInstitution,
  onOpenCoursesForInstitution,
}) => {
  const [search, setSearch] = useState('');

  const filteredInstitutions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return INSTITUTIONS;
    return INSTITUTIONS.filter((inst) =>
      `${inst.name} ${inst.description} ${inst.categories.join(' ')}`.toLowerCase().includes(q)
    );
  }, [search]);

  const activeInst: Institution | undefined = INSTITUTIONS.find(
    (i) => i.id === selectedInstitutionId
  );

  if (activeInst) {
    const instCourses = allCourses.filter((c) => c.institutionId === activeInst.id);
    const instCerts = CERTIFICATIONS_CATALOG.filter((c) => c.issuerId === activeInst.id);
    const safeUrl = sanitizeExternalUrl(activeInst.officialUrl);

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => onSelectInstitution(null)}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para todas as instituições
        </button>

        <section className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-display font-bold text-lg shrink-0"
                style={{ backgroundColor: activeInst.accentColor }}
                aria-hidden="true"
              >
                {activeInst.shortCode}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {activeInst.name}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {activeInst.categories.join(' · ')}
                </p>
              </div>
            </div>

            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shrink-0"
              >
                Visitar site oficial
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {activeInst.description}
          </p>

          {activeInst.isDemoData && (
            <p className="text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 pt-3">
              Nota: As informações desta instituição combinam links oficiais verificáveis com exemplos demonstrativos de programas e cursos.
            </p>
          )}
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Oportunidades gratuitas
            </h2>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
              {activeInst.freeOpportunities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Oportunidades pagas e exames
            </h2>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
              {activeInst.paidOpportunities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Programas, bootcamps e formações
            </h2>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
              {activeInst.programsAndBootcamps.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Certificações e credenciais oferecidas
            </h2>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
              {activeInst.certificationsOffered.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Courses in Catalog from this Institution */}
        <section className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-500" />
              Cursos no catálogo SkillPath ({instCourses.length})
            </h2>
            <button
              type="button"
              onClick={() => onOpenCoursesForInstitution(activeInst.id)}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              Filtrar no catálogo
            </button>
          </div>
          {instCourses.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Acesse o site oficial acima para consultar toda a oferta de cursos atualizada da instituição.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {instCourses.map((c) => (
                <div key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{c.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {c.category} · {c.level} · {c.durationHours}h · {c.priceType === 'gratuito' ? 'Gratuito' : 'Pago'}
                    </p>
                  </div>
                  {sanitizeExternalUrl(c.officialUrl) && (
                    <a
                      href={sanitizeExternalUrl(c.officialUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                    >
                      Acessar
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {instCerts.length > 0 && (
          <section className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-500" />
              Certificações catalogadas ({instCerts.length})
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {instCerts.map((cert) => (
                <div key={cert.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{cert.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cert.area} · Nível {cert.level} · Validade: {cert.validityPeriod}
                    </p>
                  </div>
                  {sanitizeExternalUrl(cert.officialUrl) && (
                    <a
                      href={sanitizeExternalUrl(cert.officialUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                    >
                      Página oficial
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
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
            Instituições e plataformas educacionais
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Explore academias oficiais, universidades, plataformas gratuitas e ecossistemas de certificação.
          </p>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar instituição ou categoria..."
          aria-label="Buscar instituições"
          className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredInstitutions.map((inst) => {
          const courseCount = allCourses.filter((c) => c.institutionId === inst.id).length;
          const safeUrl = sanitizeExternalUrl(inst.officialUrl);

          return (
            <article
              key={inst.id}
              className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-lg flex items-center justify-center text-white font-display font-bold text-xs shrink-0"
                      style={{ backgroundColor: inst.accentColor }}
                      aria-hidden="true"
                    >
                      {inst.shortCode}
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {inst.name}
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {courseCount} {courseCount === 1 ? 'curso no catálogo' : 'cursos no catálogo'}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                  {inst.description}
                </p>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {inst.categories.slice(0, 3).join(' · ')}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onSelectInstitution(inst.id)}
                  className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
                >
                  Ver página
                </button>
                {safeUrl && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
                  >
                    Site oficial
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
