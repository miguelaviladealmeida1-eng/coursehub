import type {
  CertificationCatalogItem,
  Course,
  CourseFilterState,
  DashboardMetrics,
  Institution,
  InternalBadge,
  LearningTrack,
  WorkspaceData,
} from '../types';

export const DEFAULT_COURSE_FILTERS: CourseFilterState = {
  category: 'todas',
  level: 'todos',
  priceType: 'todos',
  institutionId: 'todas',
  durationRange: 'todos',
  language: 'todos',
  certificateOnly: false,
  modality: 'todas',
  personalStatus: 'todos',
};

export function sanitizeExternalUrl(url: string | undefined | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function filterCourses(
  courses: Course[],
  filters: CourseFilterState,
  searchQuery: string,
  courseProgress: WorkspaceData['courseProgress']
): Course[] {
  const q = searchQuery.trim().toLowerCase();

  return courses.filter((course) => {
    const progress = courseProgress[course.id];
    const currentStatus = progress?.status ?? 'nao_iniciado';

    if (filters.category !== 'todas' && course.category !== filters.category) {
      return false;
    }
    if (filters.level !== 'todos' && course.level !== filters.level) {
      return false;
    }
    if (filters.priceType !== 'todos' && course.priceType !== filters.priceType) {
      return false;
    }
    if (filters.institutionId !== 'todas' && course.institutionId !== filters.institutionId) {
      return false;
    }
    if (filters.language !== 'todos' && course.language !== filters.language) {
      return false;
    }
    if (filters.modality !== 'todas' && course.modality !== filters.modality) {
      return false;
    }
    if (filters.certificateOnly && !course.hasCertificate) {
      return false;
    }
    if (filters.personalStatus !== 'todos' && currentStatus !== filters.personalStatus) {
      return false;
    }
    if (filters.durationRange === 'curto' && course.durationHours > 20) {
      return false;
    }
    if (
      filters.durationRange === 'medio' &&
      (course.durationHours <= 20 || course.durationHours > 60)
    ) {
      return false;
    }
    if (filters.durationRange === 'longo' && course.durationHours <= 60) {
      return false;
    }

    if (q) {
      const haystack = [
        course.name,
        course.description,
        course.category,
        course.institutionName,
        ...course.skills,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }

    return true;
  });
}

export function computeTrackProgress(track: LearningTrack): {
  completedSteps: number;
  totalSteps: number;
  percent: number;
} {
  const totalSteps = track.steps.length;
  if (totalSteps === 0) {
    return { completedSteps: 0, totalSteps: 0, percent: 0 };
  }
  const completedSteps = track.steps.filter((s) => s.completed).length;
  const percent = Math.round((completedSteps / totalSteps) * 100);
  return { completedSteps, totalSteps, percent };
}

export function getLevelTitle(level: number): string {
  if (level <= 1) return 'Explorador Iniciante';
  if (level === 2) return 'Aprendiz Consistente';
  if (level === 3) return 'Construtor Técnico';
  if (level === 4) return 'Especialista em Formação';
  if (level === 5) return 'Arquiteto de Competências';
  return 'Referência Contínua';
}

export function computeDashboardMetrics(
  workspace: WorkspaceData,
  referenceDateIso?: string
): DashboardMetrics {
  const progressValues = Object.values(workspace.courseProgress);
  const inProgressCount = progressValues.filter((p) => p.status === 'em_andamento').length;
  const completedCount = progressValues.filter((p) => p.status === 'concluido').length;
  const savedCount = progressValues.filter((p) => p.saved).length;
  const wishlistCount = progressValues.filter((p) => p.status === 'quero_estudar').length;
  const earnedCertsCount = workspace.earnedCertifications.length;

  const loggedHours = workspace.studyLogs.reduce((sum, log) => sum + Math.max(0, log.hours), 0);
  const totalHoursStudied = Math.round(loggedHours * 10) / 10;

  const refDate = referenceDateIso ? new Date(referenceDateIso) : new Date();
  const sevenDaysAgo = new Date(refDate);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const weeklyHoursRaw = workspace.studyLogs
    .filter((log) => {
      const d = new Date(log.date);
      return !Number.isNaN(d.getTime()) && d >= sevenDaysAgo && d <= refDate;
    })
    .reduce((sum, log) => sum + Math.max(0, log.hours), 0);
  const weeklyHoursStudied = Math.round(weeklyHoursRaw * 10) / 10;

  const weeklyGoalHours = Math.max(1, workspace.scheduleConfig.weeklyGoalHours || 10);
  const weeklyGoalPercent = Math.min(100, Math.round((weeklyHoursStudied / weeklyGoalHours) * 100));

  const trackPercentages = workspace.tracks.map((t) => computeTrackProgress(t).percent);
  const activeTrackPercentages = trackPercentages.filter((p) => p > 0);
  const avgTrackProgress =
    activeTrackPercentages.length > 0
      ? activeTrackPercentages.reduce((a, b) => a + b, 0) / activeTrackPercentages.length
      : 0;

  const activeCourses = progressValues.filter(
    (p) => p.status === 'em_andamento' || p.status === 'concluido'
  );
  const avgCourseProgress =
    activeCourses.length > 0
      ? activeCourses.reduce((sum, p) => sum + p.progressPercent, 0) / activeCourses.length
      : 0;

  const overallProgressPercent =
    activeCourses.length > 0 || activeTrackPercentages.length > 0
      ? Math.round(
          (avgCourseProgress * (activeCourses.length > 0 ? 1 : 0) +
            avgTrackProgress * (activeTrackPercentages.length > 0 ? 1 : 0)) /
            ((activeCourses.length > 0 ? 1 : 0) + (activeTrackPercentages.length > 0 ? 1 : 0))
        )
      : 0;

  const completedStepsCount = workspace.tracks.reduce(
    (sum, t) => sum + t.steps.filter((s) => s.completed).length,
    0
  );
  const completedTasksCount = workspace.plannerTasks.filter((t) => t.completed).length;
  const completedProjectsCount = workspace.projects.filter((p) => p.status === 'concluido').length;

  const xp =
    completedCount * 200 +
    inProgressCount * 50 +
    completedStepsCount * 40 +
    completedTasksCount * 25 +
    earnedCertsCount * 250 +
    completedProjectsCount * 180 +
    Math.round(totalHoursStudied * 15);

  const xpPerLevel = 600;
  const level = Math.floor(xp / xpPerLevel) + 1;
  const currentLevelFloor = (level - 1) * xpPerLevel;
  const nextLevelXp = level * xpPerLevel;
  const xpProgressPercent = Math.round(((xp - currentLevelFloor) / xpPerLevel) * 100);

  const internalBadges: InternalBadge[] = [
    {
      id: 'badge-first-course',
      title: 'Primeiro Curso Concluído',
      description: 'Concluiu seu primeiro curso registrado na jornada SkillPath.',
      unlocked: completedCount >= 1,
      requirementLabel: '1 curso concluído',
    },
    {
      id: 'badge-streak-7',
      title: 'Ritmo de 7 Dias',
      description: 'Manteve uma sequência de estudos ativa por 7 dias ou mais.',
      unlocked: workspace.streakDays >= 7,
      requirementLabel: 'Sequência de 7 dias',
    },
    {
      id: 'badge-track-builder',
      title: 'Arquiteto de Trilha',
      description: 'Criou uma trilha personalizada ou avançou 50% em uma trilha.',
      unlocked:
        workspace.tracks.some((t) => t.isCustom) ||
        workspace.tracks.some((t) => computeTrackProgress(t).percent >= 50),
      requirementLabel: 'Trilha própria ou 50% de avanço',
    },
    {
      id: 'badge-portfolio-maker',
      title: 'Construtor de Portfólio',
      description: 'Concluiu pelo menos um projeto prático aplicado.',
      unlocked: completedProjectsCount >= 1,
      requirementLabel: '1 projeto prático concluído',
    },
    {
      id: 'badge-verified-credentials',
      title: 'Acervo de Credenciais',
      description: 'Registrou ao menos uma credencial externa na vitrine pessoal.',
      unlocked: earnedCertsCount >= 1,
      requirementLabel: '1 credencial externa registrada',
    },
    {
      id: 'badge-20-hours',
      title: 'Foco de 20 Horas',
      description: 'Acumulou 20 horas ou mais de estudo documentado.',
      unlocked: totalHoursStudied >= 20,
      requirementLabel: '20h estudadas',
    },
  ];

  return {
    inProgressCount,
    completedCount,
    savedCount,
    wishlistCount,
    earnedCertsCount,
    totalHoursStudied,
    weeklyHoursStudied,
    weeklyGoalHours,
    weeklyGoalPercent,
    overallProgressPercent,
    streakDays: workspace.streakDays,
    xp,
    level,
    levelTitle: getLevelTitle(level),
    nextLevelXp,
    xpProgressPercent,
    internalBadges,
  };
}

export interface GlobalSearchResults {
  courses: Course[];
  institutions: Institution[];
  tracks: LearningTrack[];
  certifications: CertificationCatalogItem[];
}

export function computeGlobalSearch(
  query: string,
  data: {
    courses: Course[];
    institutions: Institution[];
    tracks: LearningTrack[];
    certifications: CertificationCatalogItem[];
  }
): GlobalSearchResults {
  const q = query.trim().toLowerCase();
  if (!q) {
    return { courses: [], institutions: [], tracks: [], certifications: [] };
  }

  return {
    courses: data.courses
      .filter((c) =>
        `${c.name} ${c.institutionName} ${c.category} ${c.skills.join(' ')}`.toLowerCase().includes(q)
      )
      .slice(0, 5),
    institutions: data.institutions
      .filter((i) => `${i.name} ${i.description} ${i.categories.join(' ')}`.toLowerCase().includes(q))
      .slice(0, 4),
    tracks: data.tracks
      .filter((t) => `${t.title} ${t.role} ${t.skills.join(' ')}`.toLowerCase().includes(q))
      .slice(0, 4),
    certifications: data.certifications
      .filter((cert) =>
        `${cert.name} ${cert.issuerName} ${cert.area} ${cert.ecosystem}`.toLowerCase().includes(q)
      )
      .slice(0, 4),
  };
}
