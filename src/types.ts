export type NavSection =
  | 'dashboard'
  | 'courses'
  | 'institutions'
  | 'tracks'
  | 'certifications'
  | 'my-studies'
  | 'planner'
  | 'projects'
  | 'ai'
  | 'profile'
  | 'settings';

export type CourseCategory =
  | 'Programação'
  | 'Desenvolvimento Front-end'
  | 'Desenvolvimento Back-end'
  | 'Full Stack'
  | 'Inteligência Artificial'
  | 'Engenharia de Prompt e IA Generativa'
  | 'Ciência de Dados'
  | 'Análise de Dados e Business Intelligence'
  | 'Banco de Dados'
  | 'Computação em Nuvem'
  | 'Cibersegurança'
  | 'DevOps'
  | 'Engenharia de Software'
  | 'Arquitetura de Software'
  | 'Redes e Infraestrutura'
  | 'Desenvolvimento Mobile'
  | 'Gestão de Projetos'
  | 'Inglês e Idiomas'
  | 'Empreendedorismo'
  | 'Soft Skills';

export type CourseLevel = 'iniciante' | 'intermediario' | 'avancado';
export type CourseModality = 'online' | 'presencial' | 'hibrido';
export type CoursePriceType = 'gratuito' | 'pago';
export type CoursePersonalStatus =
  | 'nao_iniciado'
  | 'quero_estudar'
  | 'em_andamento'
  | 'concluido'
  | 'abandonado';

export interface Course {
  id: string;
  name: string;
  institutionId: string;
  institutionName: string;
  coverImage?: string;
  description: string;
  category: CourseCategory;
  level: CourseLevel;
  durationHours: number;
  language: string;
  modality: CourseModality;
  priceType: CoursePriceType;
  priceLabel?: string;
  rating?: number;
  ratingSource?: string;
  hasCertificate: boolean;
  officialUrl: string;
  skills: string[];
  isCustom?: boolean;
  isDemoData?: boolean;
}

export interface UserCourseProgress {
  courseId: string;
  status: CoursePersonalStatus;
  progressPercent: number;
  saved: boolean;
  hoursLogged: number;
  updatedAt: string;
}

export interface Institution {
  id: string;
  name: string;
  shortCode: string;
  accentColor: string;
  description: string;
  officialUrl: string;
  categories: CourseCategory[];
  freeOpportunities: string[];
  paidOpportunities: string[];
  programsAndBootcamps: string[];
  certificationsOffered: string[];
  isDemoData?: boolean;
}

export interface TrackStep {
  id: string;
  title: string;
  description: string;
  estimatedHours: number;
  courseId?: string;
  completed: boolean;
}

export interface LearningTrack {
  id: string;
  title: string;
  role: string;
  description: string;
  level: CourseLevel;
  estimatedHours: number;
  steps: TrackStep[];
  skills: string[];
  recommendedProjects: string[];
  relatedCertIds: string[];
  prerequisites: string[];
  expectedOutcome: string;
  isCustom?: boolean;
  isDemoData?: boolean;
}

export type CertificationEcosystem =
  | 'Microsoft Certifications'
  | 'Google Cloud Certifications'
  | 'AWS Certifications'
  | 'Cisco Certifications'
  | 'Oracle Certifications'
  | 'IBM Certifications'
  | 'Certificações de Segurança'
  | 'Certificações de Desenvolvimento'
  | 'Credenciais Acadêmicas e Profissionais';

export interface CertificationCatalogItem {
  id: string;
  name: string;
  issuerId: string;
  issuerName: string;
  ecosystem: CertificationEcosystem;
  description: string;
  area: string;
  level: CourseLevel;
  prerequisites: string;
  examTopics: string[];
  evaluationFormat: string;
  priceInfo: string;
  validityPeriod: string;
  officialUrl: string;
  prepCourseIds: string[];
  isDemoData?: boolean;
}

export interface EarnedCertification {
  id: string;
  catalogId?: string;
  name: string;
  issuerName: string;
  category: string;
  issueDate: string;
  expiryDate?: string;
  verificationUrl?: string;
  credentialCode?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentDataUrl?: string;
  notes?: string;
  createdAt: string;
}

export interface StudyNote {
  id: string;
  title: string;
  content: string;
  courseId?: string;
  courseName?: string;
  kind: 'anotacao' | 'resumo';
  updatedAt: string;
}

export interface StudyLink {
  id: string;
  title: string;
  url: string;
  category: string;
  notes?: string;
  createdAt: string;
}

export interface StudyGoal {
  id: string;
  title: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  deadline: string;
  completed: boolean;
}

export interface StudySessionLog {
  id: string;
  date: string;
  hours: number;
  courseId?: string;
  topic: string;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  title: string;
  detail: string;
  xpEarned: number;
}

export interface PlannerTask {
  id: string;
  title: string;
  dueDate: string;
  scheduledTime?: string;
  dayOfWeek?: string;
  estimatedMinutes: number;
  linkedCourseId?: string;
  linkedTrackId?: string;
  completed: boolean;
  priority: 'alta' | 'media' | 'baixa';
}

export interface StudyScheduleConfig {
  hoursPerDay: number;
  weeklyGoalHours: number;
  monthlyGoalHours: number;
  availableDays: string[];
  preferredTimeSlot: string;
}

export type ProjectStatus = 'nao_iniciado' | 'em_desenvolvimento' | 'concluido';

export interface PortfolioProject {
  id: string;
  title: string;
  description: string;
  objective: string;
  level: CourseLevel;
  category: string;
  technologies: string[];
  steps: { id: string; title: string; completed: boolean }[];
  skills: string[];
  githubUrl?: string;
  liveUrl?: string;
  status: ProjectStatus;
  isCustom?: boolean;
  isDemoData?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: string;
}

export interface ChatConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  avatarUrl: string;
  bio: string;
  objective: string;
  knowledgeLevel: CourseLevel;
  interests: string[];
  skills: string[];
  technologies: string[];
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  language: 'pt-BR' | 'en';
  theme: 'dark' | 'light';
}

export interface WorkspaceData {
  profile: UserProfile;
  customCourses: Course[];
  courseProgress: Record<string, UserCourseProgress>;
  tracks: LearningTrack[];
  earnedCertifications: EarnedCertification[];
  notes: StudyNote[];
  usefulLinks: StudyLink[];
  goals: StudyGoal[];
  studyLogs: StudySessionLog[];
  activities: ActivityEvent[];
  plannerTasks: PlannerTask[];
  scheduleConfig: StudyScheduleConfig;
  projects: PortfolioProject[];
  chatConversations: ChatConversation[];
  streakDays: number;
  lastStudyDate: string;
}

export interface CourseFilterState {
  category: string;
  level: string;
  priceType: string;
  institutionId: string;
  durationRange: 'todos' | 'curto' | 'medio' | 'longo';
  language: string;
  certificateOnly: boolean;
  modality: string;
  personalStatus: string;
}

export interface InternalBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  requirementLabel: string;
}

export interface DashboardMetrics {
  inProgressCount: number;
  completedCount: number;
  savedCount: number;
  wishlistCount: number;
  earnedCertsCount: number;
  totalHoursStudied: number;
  weeklyHoursStudied: number;
  weeklyGoalHours: number;
  weeklyGoalPercent: number;
  overallProgressPercent: number;
  streakDays: number;
  xp: number;
  level: number;
  levelTitle: string;
  nextLevelXp: number;
  xpProgressPercent: number;
  internalBadges: InternalBadge[];
}
