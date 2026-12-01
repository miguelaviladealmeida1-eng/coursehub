import React, { useMemo, useState } from 'react';
import {
  Award,
  ExternalLink,
  FileCheck2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CERTIFICATIONS_CATALOG } from '../data/catalogData';
import type {
  CertificationCatalogItem,
  CertificationEcosystem,
  Course,
  EarnedCertification,
} from '../types';
import { sanitizeExternalUrl } from '../utils/learningLogic';

interface CertificationsViewProps {
  earnedCertifications: EarnedCertification[];
  allCourses: Course[];
  onAddEarnedCertification: (cert: Omit<EarnedCertification, 'id' | 'createdAt'>) => void;
  onDeleteEarnedCertification: (id: string) => void;
}

const ECOSYSTEMS: CertificationEcosystem[] = [
  'Microsoft Certifications',
  'Google Cloud Certifications',
  'AWS Certifications',
  'Cisco Certifications',
  'Oracle Certifications',
  'IBM Certifications',
  'Certificações de Segurança',
  'Certificações de Desenvolvimento',
  'Credenciais Acadêmicas e Profissionais',
];

export const CertificationsView: React.FC<CertificationsViewProps> = ({
  earnedCertifications,
  allCourses,
  onAddEarnedCertification,
  onDeleteEarnedCertification,
}) => {
  const [activeTab, setActiveTab] = useState<'catalog' | 'showcase'>('catalog');
  const [ecosystemFilter, setEcosystemFilter] = useState<string>('todos');
  const [search, setSearch] = useState('');
  const [selectedCatalogCert, setSelectedCatalogCert] =
    useState<CertificationCatalogItem | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  // Registration form state
  const [regCatalogId, setRegCatalogId] = useState('');
  const [regName, setRegName] = useState('');
  const [regIssuer, setRegIssuer] = useState('');
  const [regCategory, setRegCategory] = useState('Computação em Nuvem');
  const [regIssueDate, setRegIssueDate] = useState('2026-11-15');
  const [regExpiryDate, setRegExpiryDate] = useState('');
  const [regVerificationUrl, setRegVerificationUrl] = useState('');
  const [regCode, setRegCode] = useState('');
  const [regNotes, setRegNotes] = useState('');
  const [regAttachmentName, setRegAttachmentName] = useState('');
  const [regAttachmentType, setRegAttachmentType] = useState('');
  const [regAttachmentDataUrl, setRegAttachmentDataUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CERTIFICATIONS_CATALOG.filter((cert) => {
      if (ecosystemFilter !== 'todos' && cert.ecosystem !== ecosystemFilter) return false;
      if (q) {
        const hay = `${cert.name} ${cert.issuerName} ${cert.area} ${cert.ecosystem} ${cert.examTopics.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ecosystemFilter, search]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      setFormError('Arquivo muito grande. Utilize PDF ou imagem de até 1,5 MB.');
      return;
    }
    setFormError(null);
    setRegAttachmentName(file.name);
    setRegAttachmentType(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRegAttachmentDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPresetCatalog = (catId: string) => {
    setRegCatalogId(catId);
    const found = CERTIFICATIONS_CATALOG.find((c) => c.id === catId);
    if (found) {
      setRegName(found.name);
      setRegIssuer(found.issuerName);
      setRegCategory(found.ecosystem);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (regName.trim().length < 3 || regIssuer.trim().length < 2) {
      setFormError('Informe o nome oficial da credencial e a instituição emissora.');
      return;
    }
    if (!regIssueDate) {
      setFormError('Informe a data de emissão.');
      return;
    }
    if (regVerificationUrl.trim() && !sanitizeExternalUrl(regVerificationUrl)) {
      setFormError('O link de verificação deve iniciar com https:// ou http://.');
      return;
    }

    onAddEarnedCertification({
      catalogId: regCatalogId || undefined,
      name: regName.trim(),
      issuerName: regIssuer.trim(),
      category: regCategory.trim() || 'Profissional',
      issueDate: regIssueDate,
      expiryDate: regExpiryDate || undefined,
      verificationUrl: regVerificationUrl.trim() || undefined,
      credentialCode: regCode.trim() || undefined,
      attachmentName: regAttachmentName || undefined,
      attachmentType: regAttachmentType || undefined,
      attachmentDataUrl: regAttachmentDataUrl || undefined,
      notes: regNotes.trim() || undefined,
    });

    setRegCatalogId('');
    setRegName('');
    setRegIssuer('');
    setRegExpiryDate('');
    setRegVerificationUrl('');
    setRegCode('');
    setRegNotes('');
    setRegAttachmentName('');
    setRegAttachmentType('');
    setRegAttachmentDataUrl('');
    setShowRegisterModal(false);
    setActiveTab('showcase');
  };

  const groupedEarned = useMemo(() => {
    const groups: Record<string, EarnedCertification[]> = {};
    for (const cert of earnedCertifications) {
      const cat = cert.category || 'Outras Credenciais';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(cert);
    }
    return Object.entries(groups);
  }, [earnedCertifications]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Certificações, credenciais e badges
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Explore exames oficiais do mercado e organize suas conquistas verificáveis em uma vitrine profissional.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowRegisterModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Registrar conquista
        </button>
      </div>

      {/* Transparency banner */}
      <div className="p-4 rounded-xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-3">
        <ShieldCheck className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
        <p>
          O SkillPath <strong>não emite certificações oficiais em nome de instituições externas</strong>. Esta área organiza informações oficiais de exames e centraliza comprovantes, datas e links de verificação de credenciais conquistadas por você.
        </p>
      </div>

      {/* Mode Switch */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'catalog'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Catálogo oficial ({CERTIFICATIONS_CATALOG.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('showcase')}
          className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            activeTab === 'showcase'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Minha vitrine ({earnedCertifications.length})
        </button>
      </div>

      {activeTab === 'catalog' ? (
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar certificação por nome, instituição ou tópico..."
                aria-label="Buscar certificações"
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"
              />
            </div>

            <select
              value={ecosystemFilter}
              onChange={(e) => setEcosystemFilter(e.target.value)}
              aria-label="Filtrar por ecossistema"
              className="px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
            >
              <option value="todos">Todos os ecossistemas</option>
              {ECOSYSTEMS.map((eco) => (
                <option key={eco} value={eco}>
                  {eco}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredCatalog.map((cert) => {
              const safeUrl = sanitizeExternalUrl(cert.officialUrl);
              return (
                <article
                  key={cert.id}
                  className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      {cert.issuerName} · {cert.area}
                    </p>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                      {cert.name}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                      {cert.description}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                      Nível: {cert.level} · Validade: {cert.validityPeriod}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setSelectedCatalogCert(cert)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium"
                    >
                      Ver requisitos
                    </button>
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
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
      ) : (
        <div className="space-y-6">
          {earnedCertifications.length === 0 ? (
            <div className="p-10 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-center space-y-3">
              <Award className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Sua vitrine profissional ainda não possui credenciais registradas.
              </p>
              <button
                type="button"
                onClick={() => setShowRegisterModal(true)}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium"
              >
                Registrar primeira conquista
              </button>
            </div>
          ) : (
            groupedEarned.map(([category, items]) => (
              <section key={category} className="space-y-3">
                <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 pb-2">
                  {category} ({items.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {items.map((cert) => {
                    const safeVerUrl = sanitizeExternalUrl(cert.verificationUrl);
                    return (
                      <article
                        key={cert.id}
                        className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex items-start gap-4"
                      >
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shrink-0">
                          <Award className="w-6 h-6" />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {cert.name}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                Emissor: {cert.issuerName}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onDeleteEarnedCertification(cert.id)}
                              aria-label={`Remover ${cert.name}`}
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            Emissão: {cert.issueDate}
                            {cert.expiryDate ? ` · Validade: ${cert.expiryDate}` : ' · Sem expiração'}
                            {cert.credentialCode ? ` · ID: ${cert.credentialCode}` : ''}
                          </p>

                          {cert.notes && (
                            <p className="text-xs text-slate-600 dark:text-slate-300">{cert.notes}</p>
                          )}

                          <div className="flex flex-wrap items-center gap-4 pt-1">
                            {safeVerUrl && (
                              <a
                                href={safeVerUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                              >
                                Verificar credencial
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            {cert.attachmentDataUrl && cert.attachmentName && (
                              <a
                                href={cert.attachmentDataUrl}
                                download={cert.attachmentName}
                                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                              >
                                <FileCheck2 className="w-3.5 h-3.5" />
                                Baixar anexo ({cert.attachmentName})
                              </a>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      {/* Catalog Detail Modal */}
      {selectedCatalogCert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-detail-title"
        >
          <div className="w-full max-w-xl rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  {selectedCatalogCert.issuerName} · {selectedCatalogCert.ecosystem}
                </p>
                <h2 id="cert-detail-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {selectedCatalogCert.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCatalogCert(null)}
                aria-label="Fechar detalhes da certificação"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {selectedCatalogCert.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Área:</span>{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{selectedCatalogCert.area}</strong>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Nível:</span>{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{selectedCatalogCert.level}</strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500 dark:text-slate-400">Pré-requisitos:</span>{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{selectedCatalogCert.prerequisites}</strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500 dark:text-slate-400">Formato:</span>{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{selectedCatalogCert.evaluationFormat}</strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500 dark:text-slate-400">Investimento:</span>{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{selectedCatalogCert.priceInfo}</strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500 dark:text-slate-400">Validade / Renovação:</span>{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{selectedCatalogCert.validityPeriod}</strong>
                </div>
              </div>

              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                  Conteúdos cobrados no exame
                </p>
                <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                  {selectedCatalogCert.examTopics.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>

              {selectedCatalogCert.prepCourseIds.length > 0 && (
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                    Cursos preparatórios relacionados no catálogo
                  </p>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                    {selectedCatalogCert.prepCourseIds.map((cid) => {
                      const c = allCourses.find((course) => course.id === cid);
                      return c ? (
                        <li key={cid}>• {c.name} ({c.institutionName})</li>
                      ) : null;
                    })}
                  </ul>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  handleSelectPresetCatalog(selectedCatalogCert.id);
                  setSelectedCatalogCert(null);
                  setShowRegisterModal(true);
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Já conquistei — registrar
              </button>
              {sanitizeExternalUrl(selectedCatalogCert.officialUrl) && (
                <a
                  href={sanitizeExternalUrl(selectedCatalogCert.officialUrl)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                >
                  Página oficial do exame
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Register Earned Credential Modal */}
      {showRegisterModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reg-cert-title"
        >
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 id="reg-cert-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Registrar credencial conquistada
              </h2>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                aria-label="Fechar registro de certificação"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="p-6 overflow-y-auto space-y-4">
              {formError && (
                <p className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-500">
                  {formError}
                </p>
              )}

              <div>
                <label htmlFor="rc-preset" className="block text-xs font-medium mb-1">
                  Vincular ao catálogo oficial (opcional)
                </label>
                <select
                  id="rc-preset"
                  value={regCatalogId}
                  onChange={(e) => handleSelectPresetCatalog(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="">Preencher manualmente</option>
                  {CERTIFICATIONS_CATALOG.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.issuerName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="rc-name" className="block text-xs font-medium mb-1">Nome oficial da certificação</label>
                <input
                  id="rc-name"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Ex: AWS Certified Cloud Practitioner"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rc-issuer" className="block text-xs font-medium mb-1">Instituição emissora</label>
                  <input
                    id="rc-issuer"
                    required
                    value={regIssuer}
                    onChange={(e) => setRegIssuer(e.target.value)}
                    placeholder="Ex: Amazon Web Services"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label htmlFor="rc-cat" className="block text-xs font-medium mb-1">Categoria / Ecossistema</label>
                  <input
                    id="rc-cat"
                    value={regCategory}
                    onChange={(e) => setRegCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rc-issue" className="block text-xs font-medium mb-1">Data de emissão</label>
                  <input
                    id="rc-issue"
                    type="date"
                    required
                    value={regIssueDate}
                    onChange={(e) => setRegIssueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label htmlFor="rc-exp" className="block text-xs font-medium mb-1">Validade (opcional)</label>
                  <input
                    id="rc-exp"
                    type="date"
                    value={regExpiryDate}
                    onChange={(e) => setRegExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rc-url" className="block text-xs font-medium mb-1">Link de verificação</label>
                  <input
                    id="rc-url"
                    type="url"
                    value={regVerificationUrl}
                    onChange={(e) => setRegVerificationUrl(e.target.value)}
                    placeholder="https://credly.com/..."
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label htmlFor="rc-code" className="block text-xs font-medium mb-1">Código da credencial</label>
                  <input
                    id="rc-code"
                    value={regCode}
                    onChange={(e) => setRegCode(e.target.value)}
                    placeholder="Ex: AWS-CLF-9821"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="rc-file" className="block text-xs font-medium mb-1">
                  Anexar certificado (PDF ou imagem até 1,5 MB)
                </label>
                <label
                  htmlFor="rc-file"
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 cursor-pointer text-xs text-slate-600 dark:text-slate-300"
                >
                  <Upload className="w-4 h-4" />
                  <span>{regAttachmentName || 'Selecionar arquivo PDF, PNG ou JPG'}</span>
                </label>
                <input
                  id="rc-file"
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </div>

              <div>
                <label htmlFor="rc-notes" className="block text-xs font-medium mb-1">Observações (opcional)</label>
                <textarea
                  id="rc-notes"
                  rows={2}
                  value={regNotes}
                  onChange={(e) => setRegNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                >
                  Salvar na vitrine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
