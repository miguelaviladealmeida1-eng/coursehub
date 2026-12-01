import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createInitialWorkspace } from '../src/data/catalogData';
import type { WorkspaceData } from '../src/types';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface PasswordResetRecord {
  token: string;
  userId: string;
  email: string;
  expiresAt: number;
}

interface StoreDatabase {
  users: Record<string, StoredUser>;
  emailIndex: Record<string, string>;
  workspaces: Record<string, WorkspaceData>;
  resetTokens: Record<string, PasswordResetRecord>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'skillpath-store.json');

function ensureStoreLoaded(): StoreDatabase {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as StoreDatabase;
      if (parsed && typeof parsed === 'object' && parsed.workspaces) {
        return {
          users: parsed.users || {},
          emailIndex: parsed.emailIndex || {},
          workspaces: parsed.workspaces || {},
          resetTokens: parsed.resetTokens || {},
        };
      }
    }
  } catch (err) {
    console.error('Failed to read store file, initializing clean store:', err);
  }

  return {
    users: {},
    emailIndex: {},
    workspaces: {
      demo: createInitialWorkspace(),
    },
    resetTokens: {},
  };
}

let dbCache: StoreDatabase | null = null;

function getDb(): StoreDatabase {
  if (!dbCache) {
    dbCache = ensureStoreLoaded();
    if (!dbCache.workspaces.demo) {
      dbCache.workspaces.demo = createInitialWorkspace();
      persistDb(dbCache);
    }
  }
  return dbCache;
}

function persistDb(db: StoreDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const expectedBuf = Buffer.from(keyHex, 'hex');
  const actualBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function registerUser(
  name: string,
  email: string,
  password: string
): { ok: true; user: Omit<StoredUser, 'passwordHash'> } | { ok: false; error: string } {
  const db = getDb();
  const normalized = normalizeEmail(email);
  if (db.emailIndex[normalized]) {
    return { ok: false, error: 'Já existe uma conta cadastrada com este e-mail.' };
  }

  const id = `usr_${crypto.randomUUID()}`;
  const user: StoredUser = {
    id,
    name: name.trim(),
    email: normalized,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  db.users[id] = user;
  db.emailIndex[normalized] = id;
  db.workspaces[id] = createInitialWorkspace({
    id,
    name: user.name,
    email: user.email,
    isNewRegistration: true,
  });
  persistDb(db);

  return {
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt },
  };
}

export function authenticateUser(
  email: string,
  password: string
): Omit<StoredUser, 'passwordHash'> | null {
  const db = getDb();
  const normalized = normalizeEmail(email);
  const userId = db.emailIndex[normalized];
  if (!userId) return null;
  const user = db.users[userId];
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export function getUserById(userId: string): Omit<StoredUser, 'passwordHash'> | null {
  const db = getDb();
  const user = db.users[userId];
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export function createPasswordResetToken(email: string): string | null {
  const db = getDb();
  const normalized = normalizeEmail(email);
  const userId = db.emailIndex[normalized];
  if (!userId) return null;

  // Clean up expired tokens
  const now = Date.now();
  for (const [key, rec] of Object.entries(db.resetTokens)) {
    if (rec.expiresAt < now) {
      delete db.resetTokens[key];
    }
  }

  const token = crypto.randomBytes(12).toString('hex').toUpperCase();
  db.resetTokens[token] = {
    token,
    userId,
    email: normalized,
    expiresAt: now + 15 * 60 * 1000,
  };
  persistDb(db);
  return token;
}

export function resetPasswordWithToken(
  token: string,
  newPassword: string
): { ok: true } | { ok: false; error: string } {
  const db = getDb();
  const normalizedToken = token.trim().toUpperCase();
  const record = db.resetTokens[normalizedToken];
  if (!record) {
    return { ok: false, error: 'Código de recuperação inválido ou não encontrado.' };
  }
  if (record.expiresAt < Date.now()) {
    delete db.resetTokens[normalizedToken];
    persistDb(db);
    return { ok: false, error: 'Código de recuperação expirado. Solicite um novo.' };
  }
  const user = db.users[record.userId];
  if (!user) {
    return { ok: false, error: 'Conta não encontrada.' };
  }
  user.passwordHash = hashPassword(newPassword);
  delete db.resetTokens[normalizedToken];
  persistDb(db);
  return { ok: true };
}

export function getWorkspace(ownerKey: string): WorkspaceData {
  const db = getDb();
  if (!db.workspaces[ownerKey]) {
    const user = db.users[ownerKey];
    db.workspaces[ownerKey] = createInitialWorkspace(
      user
        ? { id: user.id, name: user.name, email: user.email, isNewRegistration: true }
        : undefined
    );
    persistDb(db);
  }
  return db.workspaces[ownerKey];
}

export function saveWorkspace(ownerKey: string, data: WorkspaceData): WorkspaceData {
  const db = getDb();
  const existing = getWorkspace(ownerKey);
  const sanitized: WorkspaceData = {
    ...data,
    profile: {
      ...data.profile,
      id: existing.profile.id,
    },
  };
  db.workspaces[ownerKey] = sanitized;
  if (db.users[ownerKey] && sanitized.profile.name?.trim()) {
    db.users[ownerKey].name = sanitized.profile.name.trim();
  }
  persistDb(db);
  return sanitized;
}
