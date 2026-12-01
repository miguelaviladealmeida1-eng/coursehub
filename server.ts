import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { chatWithSkillPathAI, generateCustomTrackWithAI } from './server/ai';
import {
  authenticateUser,
  createPasswordResetToken,
  getUserById,
  getWorkspace,
  registerUser,
  resetPasswordWithToken,
  saveWorkspace,
} from './server/store';
import type { WorkspaceData } from './src/types';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const COOKIE_NAME = 'skillpath_session';

interface SessionPayload {
  uid: string;
  exp: number;
}

function signSessionToken(uid: string): string {
  const payload: SessionPayload = {
    uid,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (!parsed.uid || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      const key = pair.slice(0, idx).trim();
      const val = pair.slice(idx + 1).trim();
      out[key] = decodeURIComponent(val);
    }
  }
  return out;
}

function extractSession(req: Request): SessionPayload | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verified = verifySessionToken(token);
    if (verified) return verified;
  }
  const cookies = parseCookies(req.headers.cookie);
  return verifySessionToken(cookies[COOKIE_NAME]);
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
    ...(isHttps ? { partitioned: true } : {}),
  });
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    path: '/',
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
  });
}

function requireCsrfHeader(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }
  if (req.headers['x-requested-with'] !== 'SkillPath') {
    res.status(403).json({ error: 'Cabeçalho de proteção CSRF ausente.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
      firebaseConfigured: false,
      persistenceMode: 'express-file-store',
    });
  });

  // Auth routes
  app.get('/api/auth/me', (req, res) => {
    const session = extractSession(req);
    if (!session) {
      res.json({ authenticated: false, user: null });
      return;
    }
    const user = getUserById(session.uid);
    if (!user) {
      clearSessionCookie(req, res);
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({ authenticated: true, user });
  });

  app.post('/api/auth/register', requireCsrfHeader, (req, res) => {
    const { name, email, password } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Informe um nome com pelo menos 2 caracteres.' });
      return;
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Informe um endereço de e-mail válido.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
      return;
    }

    const result = registerUser(name, email, password);
    if (!result.ok) {
      res.status(409).json({ error: result.error });
      return;
    }

    const token = signSessionToken(result.user.id);
    setSessionCookie(req, res, token);
    res.status(201).json({ user: result.user, token });
  });

  app.post('/api/auth/login', requireCsrfHeader, (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      res.status(400).json({ error: 'Informe e-mail e senha.' });
      return;
    }

    const user = authenticateUser(email, password);
    if (!user) {
      res.status(401).json({ error: 'E-mail ou senha incorretos.' });
      return;
    }

    const token = signSessionToken(user.id);
    setSessionCookie(req, res, token);
    res.json({ user, token });
  });

  app.post('/api/auth/logout', requireCsrfHeader, (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post('/api/auth/forgot-password', requireCsrfHeader, (req, res) => {
    const { email } = req.body || {};
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Informe um e-mail válido.' });
      return;
    }
    const token = createPasswordResetToken(email);
    if (!token) {
      res.status(404).json({
        error: 'Nenhuma conta encontrada para este e-mail.',
      });
      return;
    }
    // Em ambiente sem provedor SMTP externo configurado, retornamos o código temporário para concluir o fluxo real no servidor.
    res.json({
      ok: true,
      recoveryToken: token,
      notice:
        'Provedor de e-mail externo (SMTP/Firebase Auth) não configurado neste ambiente. Utilize o código temporário abaixo para redefinir sua senha.',
    });
  });

  app.post('/api/auth/reset-password', requireCsrfHeader, (req, res) => {
    const { token, newPassword } = req.body || {};
    if (typeof token !== 'string' || !token.trim()) {
      res.status(400).json({ error: 'Informe o código de recuperação.' });
      return;
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' });
      return;
    }

    const result = resetPasswordWithToken(token, newPassword);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  // Workspace persistence (authenticated user workspace or demo workspace when browsing without account)
  app.get('/api/workspace', (req, res) => {
    const session = extractSession(req);
    const ownerKey = session && getUserById(session.uid) ? session.uid : 'demo';
    const workspace = getWorkspace(ownerKey);
    res.json({
      mode: ownerKey === 'demo' ? 'demo' : 'authenticated',
      workspace,
    });
  });

  app.put('/api/workspace', requireCsrfHeader, (req, res) => {
    const session = extractSession(req);
    const ownerKey = session && getUserById(session.uid) ? session.uid : 'demo';
    const body = req.body as WorkspaceData | undefined;
    if (!body || typeof body !== 'object' || !body.profile) {
      res.status(400).json({ error: 'Payload de workspace inválido.' });
      return;
    }
    const saved = saveWorkspace(ownerKey, body);
    res.json({
      mode: ownerKey === 'demo' ? 'demo' : 'authenticated',
      workspace: saved,
    });
  });

  // Gemini AI endpoints
  app.post('/api/ai/chat', requireCsrfHeader, async (req, res) => {
    const {
      message,
      mode = 'mentor',
      knowledgeLevel = 'intermediario',
      userObjective,
      userSkills,
      activeTrackTitles,
      history,
    } = req.body || {};

    if (typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Digite uma pergunta ou instrução para o SkillPath AI.' });
      return;
    }

    try {
      const reply = await chatWithSkillPathAI({
        message: message.trim().slice(0, 8000),
        mode: String(mode),
        knowledgeLevel: String(knowledgeLevel),
        userObjective: typeof userObjective === 'string' ? userObjective.slice(0, 400) : undefined,
        userSkills: Array.isArray(userSkills) ? userSkills.slice(0, 20).map(String) : undefined,
        activeTrackTitles: Array.isArray(activeTrackTitles)
          ? activeTrackTitles.slice(0, 10).map(String)
          : undefined,
        history: Array.isArray(history) ? history : undefined,
      });
      res.json({ reply });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          error:
            'A chave GEMINI_API_KEY não está configurada no servidor. Configure-a no painel Settings > Secrets para ativar o SkillPath AI.',
        });
        return;
      }
      if (msg.includes('403') || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error:
            'A chave GEMINI_API_KEY configurada foi recusada pela API Gemini. Verifique a chave em Settings > Secrets.',
        });
        return;
      }
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Limite de requisições da API Gemini atingido no momento. Aguarde alguns instantes e tente novamente.',
        });
        return;
      }
      console.error('Gemini chat error:', err);
      res.status(500).json({
        error: 'Não foi possível obter resposta do SkillPath AI no momento. Tente novamente.',
      });
    }
  });

  app.post('/api/ai/generate-track', requireCsrfHeader, async (req, res) => {
    const { goal, level = 'intermediario', hoursPerWeek = 8 } = req.body || {};
    if (typeof goal !== 'string' || goal.trim().length < 3) {
      res.status(400).json({ error: 'Descreva o objetivo da trilha personalizada.' });
      return;
    }

    try {
      const track = await generateCustomTrackWithAI({
        goal: goal.trim().slice(0, 300),
        level: level === 'iniciante' || level === 'avancado' ? level : 'intermediario',
        hoursPerWeek: Math.max(1, Math.min(60, Number(hoursPerWeek) || 8)),
      });
      res.json({ track });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          error:
            'GEMINI_API_KEY não configurada no servidor. Adicione a chave em Settings > Secrets para gerar trilhas com IA.',
        });
        return;
      }
      console.error('Gemini track generation error:', err);
      res.status(500).json({ error: 'Falha ao gerar trilha personalizada com IA.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillPath server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
