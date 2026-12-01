import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { AppShell } from './components/AppShell';
import { AuthModal } from './components/AuthModal';
import { CertificationsView } from './components/CertificationsView';
import { CoursesView } from './components/CoursesView';
import { DashboardView } from './components/DashboardView';
import { InstitutionsView } from './components/InstitutionsView';
import { MyStudiesView } from './components/MyStudiesView';
import { PlannerView } from './components/PlannerView';
import { ProfileView } from './components/ProfileView';
import { ProjectsView } from './components/ProjectsView';
import { SettingsView } from './components/SettingsView';
import { SkillPathAIView } from './components/SkillPathAIView';
import { TracksView } from './components/TracksView';
import {
  CATALOG_COURSES,
  CERTIFICATIONS_CATALOG,
  createInitialWorkspace,
} from './data/catalogData';
import type {
  Course,
  CoursePersonalStatus,
  NavSection,
  WorkspaceData,
} from './types';
import {
  fetchAuthMe,
  fetchHealth,
  fetchWorkspace,
  logoutAccount,
  persistWorkspace,
  setMemoryAuthToken,
  type AuthUser,
} from './utils/api';
import { computeDashboardMetrics } from './utils/learningLogic';

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceData>(() => createInitialWorkspace());
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState(true);
  const [firebaseConfigured, setFirebaseConfigured] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string | null>(null);
  const [courseInstitutionFilter, setCourseInstitutionFilter] = useState<string | null>(null);
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'forgot'>('login');

  // Quick log hours modal from Dashboard
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [quickHours, setQuickHours] = useState('1.5');
  const [quickTopic, setQuickTopic] = useState('');
  const [quickCourseId, setQuickCourseId] = useState('');

  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const [health, me, wsRes] = await Promise.all([
          fetchHealth(),
          fetchAuthMe(),
          fetchWorkspace(),
        ]);
        if (!active) return;
        setGeminiConfigured(health.geminiConfigured);
        setFirebaseConfigured(health.firebaseConfigured);
        setAuthUser(me.user);
        setWorkspace(wsRes.workspace);
      } catch (err) {
        if (!active) return;
        setSyncError(
          err instanceof Error
            ? err.message
            : 'Não foi possível sincronizar dados iniciais.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const isDark = workspace.profile.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  }, [workspace.profile.theme]);

  const updateWorkspace = useCallback(
    (updater: (prev: WorkspaceData) => WorkspaceData) => {
      setWorkspace((prev) => {
        const next = updater(prev);
        if (saveTimerRef.current) {
          window.clearTimeout(saveTimerRef.current);
        }
        saveTimerRef.current = window.setTimeout(() => {
          persistWorkspace(next).catch((err) => {
            setSyncError(
              err instanceof Error ? err.message : 'Erro ao salvar alterações.'
            );
          });
        }, 250);
        return next;
      });
    },
    []
  );

  const allCourses = useMemo<Course[]>(
    () => [...workspace.customCourses, ...CATALOG_COURSES],
    [workspace.customCourses]
  );

  const metrics = useMemo(() => computeDashboardMetrics(workspace), [workspace]);

  const handleSetCourseStatus = (
    courseId: string,
    status: CoursePersonalStatus,
    explicitProgress?: number
  ) => {
    updateWorkspace((prev) => {
      const current = prev.courseProgress[courseId];
      const nextProgress =
        explicitProgress !== undefined
          ? explicitProgress
          : status === 'concluido'
          ? 100
          : status === 'em_andamento'
          ? Math.max(10, current?.progressPercent ?? 15)
          : status === 'nao_iniciado'
          ? 0
          : current?.progressPercent ?? 0;

      const courseName =
        allCourses.find((c) => c.id === courseId)?.name || 'Curso';
      const becameCompleted =
        status === 'concluido' && current?.status !== 'concluido';

      return {
        ...prev,
        courseProgress: {
          ...prev.courseProgress,
          [courseId]: {
            courseId,
            status,
            progressPercent: nextProgress,
            saved: current?.saved ?? status !== 'nao_iniciado',
            hoursLogged: current?.hoursLogged ?? 0,
            updatedAt: new Date().toISOString(),
          },
        },
        activities: becameCompleted
          ? [
              {
                id: `act-${Date.now()}`,
                timestamp: new Date().toISOString(),
                title: 'Curso concluído',
                detail: courseName,
                xpEarned: 200,
              },
              ...prev.activities,
            ]
          : prev.activities,
      };
    });
  };

  const handleToggleSavedCourse = (courseId: string) => {
    updateWorkspace((prev) => {
      const current = prev.courseProgress[courseId];
      return {
        ...prev,
        courseProgress: {
          ...prev.courseProgress,
          [courseId]: {
            courseId,
            status: current?.status ?? 'quero_estudar',
            progressPercent: current?.progressPercent ?? 0,
            saved: !(current?.saved ?? false),
            hoursLogged: current?.hoursLogged ?? 0,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const handleLogStudyHours = (payload: {
    date: string;
    hours: number;
    courseId?: string;
    topic: string;
  }) => {
    updateWorkspace((prev) => {
      const today = payload.date;
      const shouldIncrementStreak = prev.lastStudyDate !== today;
      const courseName = payload.courseId
        ? allCourses.find((c) => c.id === payload.courseId)?.name
        : undefined;

      return {
        ...prev,
        studyLogs: [
          ...prev.studyLogs,
          {
            id: `log-${Date.now()}`,
            date: payload.date,
            hours: payload.hours,
            courseId: payload.courseId,
            topic: payload.topic,
          },
        ],
        streakDays: shouldIncrementStreak ? prev.streakDays + 1 : prev.streakDays,
        lastStudyDate: today,
        activities: [
          {
            id: `act-${Date.now()}`,
            timestamp: new Date().toISOString(),
            title: 'Sessão de estudo registrada',
            detail: `${payload.hours}h · ${courseName || payload.topic}`,
            xpEarned: Math.round(payload.hours * 15),
          },
          ...prev.activities,
        ],
      };
    });
  };

  const handleAuthenticated = async (user: AuthUser) => {
    setAuthUser(user);
    const wsRes = await fetchWorkspace();
    setWorkspace(wsRes.workspace);
  };

  const handleLogout = async () => {
    await logoutAccount();
    setMemoryAuthToken(null);
    setAuthUser(null);
    const wsRes = await fetchWorkspace();
    setWorkspace(wsRes.workspace);
  };

  const handleQuickLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hours = Number(quickHours);
    if (!quickTopic.trim() || Number.isNaN(hours) || hours <= 0) return;
    handleLogStudyHours({
      date: new Date().toISOString().slice(0, 10),
      hours,
      courseId: quickCourseId || undefined,
      topic: quickTopic.trim(),
    });
    setQuickTopic('');
    setQuickLogOpen(false);
  };

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          if (sec !== 'institutions') setSelectedInstitutionId(null);
          if (sec !== 'courses') setCourseInstitutionFilter(null);
        }}
        workspace={workspace}
        metrics={metrics}
        allCourses={allCourses}
        authUser={authUser}
        onToggleTheme={() =>
          updateWorkspace((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              theme: prev.profile.theme === 'dark' ? 'light' : 'dark',
            },
          }))
        }
        onOpenAuth={(mode) => {
          setAuthModalMode(mode);
          setAuthModalOpen(true);
        }}
        onJumpToInstitution={(instId) => {
          setSelectedInstitutionId(instId);
          setActiveSection('institutions');
        }}
        onJumpToTrack={(trackId) => {
          setSelectedTrackId(trackId);
          setActiveSection('tracks');
        }}
      >
        {syncError && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-500 flex items-center justify-between gap-2">
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="underline font-medium"
            >
              Dispensar
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-4 py-6" aria-busy="true" aria-label="Carregando plataforma">
            <div className="h-24 rounded-xl bg-slate-200/70 dark:bg-slate-800/60" />
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((k) => (
                <div key={k} className="h-24 rounded-xl bg-slate-200/70 dark:bg-slate-800/60" />
              ))}
            </div>
          </div>
        ) : (
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            {activeSection === 'dashboard' && (
              <DashboardView
                workspace={workspace}
                metrics={metrics}
                allCourses={allCourses}
                certificationsCatalog={CERTIFICATIONS_CATALOG}
                onNavigate={setActiveSection}
                onUpdateCourseProgress={(cid, pct) =>
                  handleSetCourseStatus(cid, pct >= 100 ? 'concluido' : 'em_andamento', pct)
                }
                onToggleTask={(tid) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    plannerTasks: prev.plannerTasks.map((t) =>
                      t.id === tid ? { ...t, completed: !t.completed } : t
                    ),
                  }))
                }
                onSelectTrack={(tid) => setSelectedTrackId(tid)}
                onQuickLogHours={() => setQuickLogOpen(true)}
              />
            )}

            {activeSection === 'courses' && (
              <CoursesView
                allCourses={allCourses}
                courseProgress={workspace.courseProgress}
                initialInstitutionId={courseInstitutionFilter}
                onClearInitialInstitution={() => setCourseInstitutionFilter(null)}
                onSetCourseStatus={handleSetCourseStatus}
                onToggleSaved={handleToggleSavedCourse}
                onAddCustomCourse={(course) =>
                  updateWorkspace((prev) => {
                    const id = `custom-course-${Date.now()}`;
                    return {
                      ...prev,
                      customCourses: [{ ...course, id }, ...prev.customCourses],
                      courseProgress: {
                        ...prev.courseProgress,
                        [id]: {
                          courseId: id,
                          status: 'quero_estudar',
                          progressPercent: 0,
                          saved: true,
                          hoursLogged: 0,
                          updatedAt: new Date().toISOString(),
                        },
                      },
                    };
                  })
                }
              />
            )}

            {activeSection === 'institutions' && (
              <InstitutionsView
                allCourses={allCourses}
                selectedInstitutionId={selectedInstitutionId}
                onSelectInstitution={setSelectedInstitutionId}
                onOpenCoursesForInstitution={(instId) => {
                  setCourseInstitutionFilter(instId);
                  setActiveSection('courses');
                }}
              />
            )}

            {activeSection === 'tracks' && (
              <TracksView
                tracks={workspace.tracks}
                selectedTrackId={selectedTrackId}
                onSelectTrack={setSelectedTrackId}
                onToggleTrackStep={(trackId, stepId) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    tracks: prev.tracks.map((tr) =>
                      tr.id === trackId
                        ? {
                            ...tr,
                            steps: tr.steps.map((st) =>
                              st.id === stepId ? { ...st, completed: !st.completed } : st
                            ),
                          }
                        : tr
                    ),
                  }))
                }
                onCreateCustomTrack={(track) =>
                  updateWorkspace((prev) => {
                    const id = `track-custom-${Date.now()}`;
                    return {
                      ...prev,
                      tracks: [{ ...track, id }, ...prev.tracks],
                    };
                  })
                }
                onDeleteCustomTrack={(trackId) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    tracks: prev.tracks.filter((t) => t.id !== trackId),
                  }))
                }
              />
            )}

            {activeSection === 'certifications' && (
              <CertificationsView
                earnedCertifications={workspace.earnedCertifications}
                allCourses={allCourses}
                onAddEarnedCertification={(cert) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    earnedCertifications: [
                      {
                        ...cert,
                        id: `earned-${Date.now()}`,
                        createdAt: new Date().toISOString(),
                      },
                      ...prev.earnedCertifications,
                    ],
                    activities: [
                      {
                        id: `act-${Date.now()}`,
                        timestamp: new Date().toISOString(),
                        title: 'Credencial registrada',
                        detail: `${cert.name} (${cert.issuerName})`,
                        xpEarned: 250,
                      },
                      ...prev.activities,
                    ],
                  }))
                }
                onDeleteEarnedCertification={(id) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    earnedCertifications: prev.earnedCertifications.filter((c) => c.id !== id),
                  }))
                }
              />
            )}

            {activeSection === 'my-studies' && (
              <MyStudiesView
                workspace={workspace}
                allCourses={allCourses}
                onSetCourseStatus={handleSetCourseStatus}
                onAddNote={(note) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    notes: [
                      {
                        ...note,
                        id: `note-${Date.now()}`,
                        updatedAt: new Date().toISOString(),
                      },
                      ...prev.notes,
                    ],
                  }))
                }
                onDeleteNote={(id) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    notes: prev.notes.filter((n) => n.id !== id),
                  }))
                }
                onAddLink={(link) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    usefulLinks: [
                      {
                        ...link,
                        id: `link-${Date.now()}`,
                        createdAt: new Date().toISOString(),
                      },
                      ...prev.usefulLinks,
                    ],
                  }))
                }
                onDeleteLink={(id) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    usefulLinks: prev.usefulLinks.filter((l) => l.id !== id),
                  }))
                }
                onAddGoal={(goal) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    goals: [...prev.goals, { ...goal, id: `goal-${Date.now()}` }],
                  }))
                }
                onIncrementGoal={(id, delta) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    goals: prev.goals.map((g) => {
                      if (g.id !== id) return g;
                      const nextVal = Math.min(g.targetValue, g.currentValue + delta);
                      return { ...g, currentValue: nextVal, completed: nextVal >= g.targetValue };
                    }),
                  }))
                }
                onDeleteGoal={(id) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    goals: prev.goals.filter((g) => g.id !== id),
                  }))
                }
                onLogStudyHours={handleLogStudyHours}
              />
            )}

            {activeSection === 'planner' && (
              <PlannerView
                scheduleConfig={workspace.scheduleConfig}
                plannerTasks={workspace.plannerTasks}
                studyLogs={workspace.studyLogs}
                allCourses={allCourses}
                tracks={workspace.tracks}
                onUpdateScheduleConfig={(config) =>
                  updateWorkspace((prev) => ({ ...prev, scheduleConfig: config }))
                }
                onAddTask={(task) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    plannerTasks: [...prev.plannerTasks, { ...task, id: `task-${Date.now()}` }],
                  }))
                }
                onToggleTask={(tid) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    plannerTasks: prev.plannerTasks.map((t) =>
                      t.id === tid ? { ...t, completed: !t.completed } : t
                    ),
                  }))
                }
                onDeleteTask={(tid) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    plannerTasks: prev.plannerTasks.filter((t) => t.id !== tid),
                  }))
                }
              />
            )}

            {activeSection === 'projects' && (
              <ProjectsView
                projects={workspace.projects}
                onToggleProjectStep={(projectId, stepId) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    projects: prev.projects.map((p) =>
                      p.id === projectId
                        ? {
                            ...p,
                            steps: p.steps.map((s) =>
                              s.id === stepId ? { ...s, completed: !s.completed } : s
                            ),
                          }
                        : p
                    ),
                  }))
                }
                onUpdateProjectStatus={(projectId, status, githubUrl) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    projects: prev.projects.map((p) =>
                      p.id === projectId
                        ? {
                            ...p,
                            status,
                            githubUrl: githubUrl !== undefined ? githubUrl : p.githubUrl,
                          }
                        : p
                    ),
                  }))
                }
                onAddCustomProject={(project) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    projects: [{ ...project, id: `proj-${Date.now()}` }, ...prev.projects],
                  }))
                }
                onDeleteProject={(projectId) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    projects: prev.projects.filter((p) => p.id !== projectId),
                  }))
                }
              />
            )}

            {activeSection === 'ai' && (
              <SkillPathAIView
                workspace={workspace}
                geminiConfigured={geminiConfigured}
                onUpdateConversations={(chatConversations) =>
                  updateWorkspace((prev) => ({ ...prev, chatConversations }))
                }
                onUpdateKnowledgeLevel={(knowledgeLevel) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, knowledgeLevel },
                  }))
                }
              />
            )}

            {activeSection === 'profile' && (
              <ProfileView
                workspace={workspace}
                metrics={metrics}
                allCourses={allCourses}
                onUpdateProfile={(profile) =>
                  updateWorkspace((prev) => ({ ...prev, profile }))
                }
              />
            )}

            {activeSection === 'settings' && (
              <SettingsView
                profile={workspace.profile}
                authUser={authUser}
                geminiConfigured={geminiConfigured}
                firebaseConfigured={firebaseConfigured}
                onToggleTheme={(theme) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, theme },
                  }))
                }
                onChangeLanguage={(language) =>
                  updateWorkspace((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, language },
                  }))
                }
                onOpenAuth={(mode) => {
                  setAuthModalMode(mode);
                  setAuthModalOpen(true);
                }}
                onLogout={handleLogout}
              />
            )}
          </motion.div>
        )}
      </AppShell>

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      {quickLogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-log-title"
        >
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 id="quick-log-title" className="text-base font-semibold">
                Registrar sessão de estudo
              </h2>
              <button
                type="button"
                onClick={() => setQuickLogOpen(false)}
                aria-label="Fechar registro de horas"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleQuickLogSubmit} className="p-5 space-y-4">
              <div>
                <label htmlFor="ql-hours" className="block text-xs font-medium mb-1">
                  Horas dedicadas
                </label>
                <input
                  id="ql-hours"
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="16"
                  required
                  value={quickHours}
                  onChange={(e) => setQuickHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label htmlFor="ql-course" className="block text-xs font-medium mb-1">
                  Curso (opcional)
                </label>
                <select
                  id="ql-course"
                  value={quickCourseId}
                  onChange={(e) => setQuickCourseId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="">Estudo geral</option>
                  {allCourses.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ql-topic" className="block text-xs font-medium mb-1">
                  O que você estudou?
                </label>
                <input
                  id="ql-topic"
                  required
                  value={quickTopic}
                  onChange={(e) => setQuickTopic(e.target.value)}
                  placeholder="Ex: Autenticação e testes de API"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickLogOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                >
                  Salvar sessão
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
