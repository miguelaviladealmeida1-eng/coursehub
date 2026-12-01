import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  Compass,
  FolderGit2,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { CERTIFICATIONS_CATALOG, INSTITUTIONS } from '../data/catalogData';
import type {
  Course,
  DashboardMetrics,
  NavSection,
  WorkspaceData,
} from '../types';
import type { AuthUser } from '../utils/api';
import { computeGlobalSearch } from '../utils/learningLogic';
import { SafeImage } from './SafeImage';

interface AppShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  workspace: WorkspaceData;
  metrics: DashboardMetrics;
  allCourses: Course[];
  authUser: AuthUser | null;
  onToggleTheme: () => void;
  onOpenAuth: (mode: 'login' | 'register' | 'forgot') => void;
  onJumpToInstitution: (institutionId: string) => void;
  onJumpToTrack: (trackId: string) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'courses', label: 'Explorar cursos', icon: BookOpen },
  { id: 'institutions', label: 'Instituições', icon: Building2 },
  { id: 'tracks', label: 'Trilhas de aprendizagem', icon: Compass },
  { id: 'certifications', label: 'Certificações', icon: Award },
  { id: 'my-studies', label: 'Meus estudos', icon: GraduationCap },
  { id: 'planner', label: 'Planejador', icon: CalendarDays },
  { id: 'projects', label: 'Projetos e portfólio', icon: FolderGit2 },
  { id: 'ai', label: 'SkillPath AI', icon: Sparkles },
  { id: 'profile', label: 'Meu perfil', icon: User },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeSection,
  onSelectSection,
  workspace,
  metrics,
  allCourses,
  authUser,
  onToggleTheme,
  onOpenAuth,
  onJumpToInstitution,
  onJumpToTrack,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [showDeadlines, setShowDeadlines] = useState(false);

  const searchResults = useMemo(
    () =>
      computeGlobalSearch(globalQuery, {
        courses: allCourses,
        institutions: INSTITUTIONS,
        tracks: workspace.tracks,
        certifications: CERTIFICATIONS_CATALOG,
      }),
    [globalQuery, allCourses, workspace.tracks]
  );

  const hasSearchHits =
    searchResults.courses.length > 0 ||
    searchResults.institutions.length > 0 ||
    searchResults.tracks.length > 0 ||
    searchResults.certifications.length > 0;

  const pendingDeadlines = useMemo(
    () =>
      workspace.plannerTasks
        .filter((t) => !t.completed)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [workspace.plannerTasks]
  );

  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
  };

  const renderSidebarNav = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-display font-bold text-sm">
            SP
          </span>
          <span className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            SkillPath
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Fechar menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Navegação principal" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-blue-600/12 text-blue-600 dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800/80 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Nível {metrics.level}
            </span>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {metrics.xp} XP
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-indigo-500"
              style={{ width: `${metrics.xpProgressPercent}%` }}
            />
          </div>
        </div>

        {authUser ? (
          <button
            type="button"
            onClick={() => handleNavClick('profile')}
            className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors text-left"
          >
            <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700">
              <SafeImage src={workspace.profile.avatarUrl} alt={workspace.profile.name} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {workspace.profile.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {authUser.email}
              </p>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="w-full py-2 px-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 inline-flex items-center justify-center gap-1.5"
          >
            <LogIn className="w-3.5 h-3.5" />
            Entrar / Criar conta
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0E1424] sticky top-0 h-screen">
        {renderSidebarNav()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 bg-white dark:bg-[#0E1424] border-r border-slate-200 dark:border-slate-800 h-full">
            {renderSidebarNav()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#0B0F19]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir navegação"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Global Search */}
            <div className="relative w-full max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={globalQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Buscar cursos, instituições, trilhas ou certificações..."
                aria-label="Pesquisa global"
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              {searchFocused && globalQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xl p-3 space-y-3 z-50 max-h-96 overflow-y-auto">
                  {!hasSearchHits ? (
                    <p className="text-xs text-slate-500 py-2 text-center">
                      Nenhum resultado para "{globalQuery}".
                    </p>
                  ) : (
                    <>
                      {searchResults.courses.length > 0 && (
                        <div>
                          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-2 mb-1">
                            Cursos
                          </p>
                          {searchResults.courses.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onMouseDown={() => {
                                setGlobalQuery('');
                                onSelectSection('courses');
                              }}
                              className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                            >
                              <p className="font-medium text-slate-900 dark:text-slate-100">{c.name}</p>
                              <p className="text-slate-500 text-[11px]">{c.institutionName} · {c.category}</p>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.institutions.length > 0 && (
                        <div>
                          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-2 mb-1">
                            Instituições
                          </p>
                          {searchResults.institutions.map((i) => (
                            <button
                              key={i.id}
                              type="button"
                              onMouseDown={() => {
                                setGlobalQuery('');
                                onJumpToInstitution(i.id);
                              }}
                              className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                            >
                              <p className="font-medium text-slate-900 dark:text-slate-100">{i.name}</p>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.tracks.length > 0 && (
                        <div>
                          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-2 mb-1">
                            Trilhas de aprendizagem
                          </p>
                          {searchResults.tracks.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onMouseDown={() => {
                                setGlobalQuery('');
                                onJumpToTrack(t.id);
                              }}
                              className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                            >
                              <p className="font-medium text-slate-900 dark:text-slate-100">{t.title}</p>
                              <p className="text-slate-500 text-[11px]">{t.steps.length} etapas · {t.estimatedHours}h</p>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.certifications.length > 0 && (
                        <div>
                          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-2 mb-1">
                            Certificações
                          </p>
                          {searchResults.certifications.map((cert) => (
                            <button
                              key={cert.id}
                              type="button"
                              onMouseDown={() => {
                                setGlobalQuery('');
                                onSelectSection('certifications');
                              }}
                              className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                            >
                              <p className="font-medium text-slate-900 dark:text-slate-100">{cert.name}</p>
                              <p className="text-slate-500 text-[11px]">{cert.issuerName}</p>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Deadlines reminder button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowDeadlines((v) => !v)}
                aria-label="Ver lembretes e prazos"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 relative"
              >
                <Bell className="w-4 h-4" />
                {pendingDeadlines.length > 0 && (
                  <span className="sr-only">{pendingDeadlines.length} prazos pendentes</span>
                )}
              </button>

              {showDeadlines && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xl p-4 space-y-2.5 z-50">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Próximos prazos ({pendingDeadlines.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeadlines(false);
                        onSelectSection('planner');
                      }}
                      className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Planejador
                    </button>
                  </div>
                  {pendingDeadlines.length === 0 ? (
                    <p className="text-xs text-slate-500">Sem prazos pendentes.</p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {pendingDeadlines.map((t) => (
                        <li key={t.id} className="border-t border-slate-100 dark:border-slate-800 pt-2">
                          <p className="font-medium text-slate-800 dark:text-slate-200">{t.title}</p>
                          <p className="text-[11px] text-slate-500 font-mono tabular-nums">{t.dueDate}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={workspace.profile.theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              {workspace.profile.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {!authUser && (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap"
              >
                Entrar
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
