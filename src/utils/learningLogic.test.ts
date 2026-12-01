import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardMetrics,
  computeGlobalSearch,
  computeTrackProgress,
  DEFAULT_COURSE_FILTERS,
  filterCourses,
  sanitizeExternalUrl,
} from './learningLogic';
import type { Course, LearningTrack, WorkspaceData } from '../types';

const sampleCourses: Course[] = [
  {
    id: 'c1',
    name: 'CS50x Introduction to Computer Science',
    institutionId: 'harvard-cs50',
    institutionName: 'Harvard CS50',
    description: 'Fundamentos de ciência da computação, C, Python e SQL.',
    category: 'Programação',
    level: 'iniciante',
    durationHours: 100,
    language: 'Inglês',
    modality: 'online',
    priceType: 'gratuito',
    hasCertificate: true,
    officialUrl: 'https://cs50.harvard.edu/x/',
    skills: ['C', 'Python', 'SQL', 'Algoritmos'],
  },
  {
    id: 'c2',
    name: 'APIs REST com Node.js e TypeScript',
    institutionId: 'dio',
    institutionName: 'DIO',
    description: 'Construção de serviços back-end escaláveis.',
    category: 'Desenvolvimento Back-end',
    level: 'intermediario',
    durationHours: 32,
    language: 'Português',
    modality: 'online',
    priceType: 'pago',
    hasCertificate: true,
    officialUrl: 'https://www.dio.me/',
    skills: ['Node.js', 'TypeScript', 'REST'],
  },
];

const sampleTrack: LearningTrack = {
  id: 't1',
  title: 'Desenvolvedor Back-end',
  role: 'Desenvolvedor Back-end',
  description: 'Formação estruturada de servidor e dados.',
  level: 'intermediario',
  estimatedHours: 120,
  steps: [
    { id: 's1', title: 'Lógica', description: 'Base', estimatedHours: 10, completed: true },
    { id: 's2', title: 'Node.js', description: 'Runtime', estimatedHours: 20, completed: false },
  ],
  skills: ['Node.js', 'SQL'],
  recommendedProjects: ['API de Tarefas'],
  relatedCertIds: [],
  prerequisites: ['Computação básica'],
  expectedOutcome: 'Construir APIs em produção.',
};

test('filterCourses filters by search, category, price, duration, and personal status', () => {
  const progress: WorkspaceData['courseProgress'] = {
    c1: {
      courseId: 'c1',
      status: 'em_andamento',
      progressPercent: 40,
      saved: true,
      hoursLogged: 12,
      updatedAt: '2026-11-28T10:00:00Z',
    },
  };

  assert.equal(filterCourses(sampleCourses, DEFAULT_COURSE_FILTERS, 'python', progress).length, 1);
  assert.equal(
    filterCourses(
      sampleCourses,
      { ...DEFAULT_COURSE_FILTERS, category: 'Desenvolvimento Back-end' },
      '',
      progress
    )[0]?.id,
    'c2'
  );
  assert.equal(
    filterCourses(
      sampleCourses,
      { ...DEFAULT_COURSE_FILTERS, durationRange: 'longo', priceType: 'gratuito' },
      '',
      progress
    )[0]?.id,
    'c1'
  );
  assert.equal(
    filterCourses(
      sampleCourses,
      { ...DEFAULT_COURSE_FILTERS, personalStatus: 'em_andamento' },
      '',
      progress
    ).length,
    1
  );
});

test('computeTrackProgress calculates exact completed step percentage', () => {
  const result = computeTrackProgress(sampleTrack);
  assert.deepEqual(result, { completedSteps: 1, totalSteps: 2, percent: 50 });
  assert.deepEqual(
    computeTrackProgress({ ...sampleTrack, steps: [] }),
    { completedSteps: 0, totalSteps: 0, percent: 0 }
  );
});

test('computeDashboardMetrics aggregates study hours, XP, and earned certifications', () => {
  const workspace: WorkspaceData = {
    profile: {
      id: 'u1',
      name: 'Teste',
      email: 'teste@example.com',
      roleTitle: 'Dev',
      avatarUrl: '',
      bio: '',
      objective: '',
      knowledgeLevel: 'intermediario',
      interests: [],
      skills: [],
      technologies: [],
      githubUrl: '',
      linkedinUrl: '',
      portfolioUrl: '',
      language: 'pt-BR',
      theme: 'dark',
    },
    customCourses: [],
    courseProgress: {
      c1: {
        courseId: 'c1',
        status: 'concluido',
        progressPercent: 100,
        saved: true,
        hoursLogged: 10,
        updatedAt: '2026-11-30T10:00:00Z',
      },
      c2: {
        courseId: 'c2',
        status: 'em_andamento',
        progressPercent: 50,
        saved: true,
        hoursLogged: 5,
        updatedAt: '2026-11-30T10:00:00Z',
      },
    },
    tracks: [sampleTrack],
    earnedCertifications: [
      {
        id: 'ec1',
        name: 'AWS Certified Cloud Practitioner',
        issuerName: 'AWS',
        category: 'Cloud',
        issueDate: '2026-10-01',
        createdAt: '2026-10-02',
      },
    ],
    notes: [],
    usefulLinks: [],
    goals: [],
    studyLogs: [
      { id: 'l1', date: '2026-11-30', hours: 4.5, topic: 'Node.js' },
      { id: 'l2', date: '2026-11-10', hours: 16, topic: 'CS50' },
    ],
    activities: [],
    plannerTasks: [
      {
        id: 'pt1',
        title: 'Revisar SQL',
        dueDate: '2026-12-02',
        estimatedMinutes: 60,
        completed: true,
        priority: 'alta',
      },
    ],
    scheduleConfig: {
      hoursPerDay: 2,
      weeklyGoalHours: 10,
      monthlyGoalHours: 40,
      availableDays: ['Seg', 'Qua', 'Sex'],
      preferredTimeSlot: '19:00 - 21:00',
    },
    projects: [],
    chatConversations: [],
    streakDays: 8,
    lastStudyDate: '2026-11-30',
  };

  const metrics = computeDashboardMetrics(workspace, '2026-12-01T12:00:00Z');
  assert.equal(metrics.completedCount, 1);
  assert.equal(metrics.inProgressCount, 1);
  assert.equal(metrics.earnedCertsCount, 1);
  assert.equal(metrics.totalHoursStudied, 20.5);
  assert.equal(metrics.weeklyHoursStudied, 4.5);
  assert.equal(metrics.weeklyGoalPercent, 45);
  assert.ok(metrics.xp > 500);
  assert.equal(metrics.internalBadges.find((b) => b.id === 'badge-streak-7')?.unlocked, true);
  assert.equal(metrics.internalBadges.find((b) => b.id === 'badge-20-hours')?.unlocked, true);
});

test('sanitizeExternalUrl blocks javascript: and invalid protocols', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('data:text/html,<script>'), null);
  assert.equal(sanitizeExternalUrl('https://cs50.harvard.edu/x/'), 'https://cs50.harvard.edu/x/');
});

test('computeGlobalSearch matches across entities', () => {
  const res = computeGlobalSearch('CS50', {
    courses: sampleCourses,
    institutions: [],
    tracks: [sampleTrack],
    certifications: [],
  });
  assert.equal(res.courses.length, 1);
  assert.equal(res.courses[0].id, 'c1');
});
