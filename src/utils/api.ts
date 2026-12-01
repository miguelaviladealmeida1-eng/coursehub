import type { WorkspaceData } from '../types';

let memoryToken: string | null = null;

export function setMemoryAuthToken(token: string | null): void {
  memoryToken = token;
}

function buildHeaders(hasJsonBody: boolean): HeadersInit {
  const headers: Record<string, string> = {
    'X-Requested-With': 'SkillPath',
  };
  if (hasJsonBody) {
    headers['Content-Type'] = 'application/json';
  }
  if (memoryToken) {
    headers['Authorization'] = `Bearer ${memoryToken}`;
  }
  return headers;
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as { error?: string }).error || `Erro HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export async function fetchHealth(): Promise<{
  ok: boolean;
  geminiConfigured: boolean;
  firebaseConfigured: boolean;
  persistenceMode: string;
}> {
  const res = await fetch('/api/health');
  return parseJson(res);
}

export async function fetchAuthMe(): Promise<{
  authenticated: boolean;
  user: AuthUser | null;
}> {
  const res = await fetch('/api/auth/me', { headers: buildHeaders(false) });
  return parseJson(res);
}

export async function registerAccount(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: AuthUser; token: string }> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: buildHeaders(true),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function loginAccount(payload: {
  email: string;
  password: string;
}): Promise<{ user: AuthUser; token: string }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: buildHeaders(true),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function logoutAccount(): Promise<void> {
  const res = await fetch('/api/auth/logout', {
    method: 'POST',
    headers: buildHeaders(false),
  });
  await parseJson(res);
}

export async function requestPasswordReset(email: string): Promise<{
  ok: boolean;
  recoveryToken: string;
  notice: string;
}> {
  const res = await fetch('/api/auth/forgot-password', {
    method: 'POST',
    headers: buildHeaders(true),
    body: JSON.stringify({ email }),
  });
  return parseJson(res);
}

export async function completePasswordReset(
  token: string,
  newPassword: string
): Promise<{ ok: boolean }> {
  const res = await fetch('/api/auth/reset-password', {
    method: 'POST',
    headers: buildHeaders(true),
    body: JSON.stringify({ token, newPassword }),
  });
  return parseJson(res);
}

export async function fetchWorkspace(): Promise<{
  mode: 'demo' | 'authenticated';
  workspace: WorkspaceData;
}> {
  const res = await fetch('/api/workspace', { headers: buildHeaders(false) });
  return parseJson(res);
}

export async function persistWorkspace(workspace: WorkspaceData): Promise<{
  mode: 'demo' | 'authenticated';
  workspace: WorkspaceData;
}> {
  const res = await fetch('/api/workspace', {
    method: 'PUT',
    headers: buildHeaders(true),
    body: JSON.stringify(workspace),
  });
  return parseJson(res);
}

export async function sendAiChat(payload: {
  message: string;
  mode: string;
  knowledgeLevel: string;
  userObjective?: string;
  userSkills?: string[];
  activeTrackTitles?: string[];
  history?: { role: 'user' | 'assistant'; content: string }[];
}): Promise<{ reply: string }> {
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: buildHeaders(true),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function generateAiTrack(payload: {
  goal: string;
  level: 'iniciante' | 'intermediario' | 'avancado';
  hoursPerWeek: number;
}): Promise<{
  track: {
    title: string;
    role: string;
    description: string;
    level: 'iniciante' | 'intermediario' | 'avancado';
    estimatedHours: number;
    skills: string[];
    prerequisites: string[];
    recommendedProjects: string[];
    expectedOutcome: string;
    steps: { title: string; description: string; estimatedHours: number }[];
  };
}> {
  const res = await fetch('/api/ai/generate-track', {
    method: 'POST',
    headers: buildHeaders(true),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}
