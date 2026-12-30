import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';

interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  SESSION_SECRET?: string;
  RESEND_API_KEY?: string;
  OTP_FROM_EMAIL?: string;
  OTP_WEBHOOK_URL?: string;
}

interface UserRow {
  id: string;
  username: string;
  email: string | null;
  password_hash: string;
  api_token: string;
  created_at: string;
}

interface OtpRow {
  id: string;
  email: string;
  purpose: string;
  code_hash: string;
  expires_at: string;
  attempts: number;
  used: number;
  created_at: string;
}

interface AuthUser {
  id: string;
  username: string;
  email?: string | null;
  apiToken: string;
}

interface ProjectRow {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  pillar: string;
  status: string;
  summary: string;
  repo_or_path: string;
  git_remote: string;
  normalized_path: string;
  conversation_id: string;
  notes: string;
  is_public: number;
  created_at: string;
  updated_at: string;
}

interface TaskRow {
  id: string;
  user_id: string;
  project_id: string;
  title: string;
  status: string;
  priority: string;
  due_date: string | null;
  created_at: string;
  completed_at: string | null;
}

interface LogRow {
  id: string;
  user_id: string;
  project_id: string;
  task_id: string | null;
  source: string;
  type: string;
  message: string;
  created_at: string;
}

const SESSION_COOKIE = 'phub_session';
const app = new Hono<{ Bindings: Env; Variables: { user: AuthUser } }>();

app.use('/api/*', cors({ origin: (origin) => origin || '*', credentials: true }));
app.use('/mcp', cors());

function randomHex(byteLen: number): string {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function newId(prefix: string): string {
  return `${prefix}_${randomHex(4)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const buf = new ArrayBuffer(hex.length / 2);
  const out = new Uint8Array(buf);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomHex(16);
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromHex(salt), iterations: 100000, hash: 'SHA-256' },
    key,
    256
  );
  return `pbkdf2$${salt}$${toHex(bits)}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const [, salt, expectedHex] = parts;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromHex(salt), iterations: 100000, hash: 'SHA-256' },
    key,
    256
  );
  return timingSafeEqual(toHex(bits), expectedHex);
}

async function signSession(userId: string, secret: string): Promise<string> {
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 days
  const payload = `${userId}.${exp}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return `${payload}.${toHex(sig)}`;
}

async function verifySession(token: string, secret: string): Promise<string | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [userId, expStr, sigHex] = parts;
  if (Number(expStr) < Date.now()) return null;
  const payload = `${userId}.${expStr}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const expectedSig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  if (!timingSafeEqual(toHex(expectedSig), sigHex)) return null;
  return userId;
}

function getSecret(env: Env): string {
  return env.SESSION_SECRET || 'phub-dev-secret-set-SESSION_SECRET-in-prod';
}

async function resolveUserFromRequest(
  c: { req: { header: (k: string) => string | undefined }; env: Env },
  cookieToken?: string
): Promise<AuthUser | null> {
  const authHeader = c.req.header('authorization') || '';
  const apiKeyHeader = c.req.header('x-api-key') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : apiKeyHeader.trim();

  if (bearer) {
    const row = await c.env.DB.prepare('SELECT * FROM users WHERE api_token = ?')
      .bind(bearer)
      .first<UserRow>();
    if (row) return { id: row.id, username: row.username, email: row.email, apiToken: row.api_token };
  }

  if (cookieToken) {
    const userId = await verifySession(cookieToken, getSecret(c.env));
    if (userId) {
      const row = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
        .bind(userId)
        .first<UserRow>();
      if (row) return { id: row.id, username: row.username, email: row.email, apiToken: row.api_token };
    }
  }
  return null;
}

function setSessionCookie(c: Parameters<typeof setCookie>[0], token: string, isHttps: boolean) {
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isHttps,
    path: '/',
    maxAge: 30 * 24 * 60 * 60,
  });
}

async function hashOtp(email: string, code: string): Promise<string> {
  const data = new TextEncoder().encode(`${email.toLowerCase()}:${code}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return toHex(digest);
}

function generateSixDigitOtp(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

async function sendOtpEmail(env: Env, toEmail: string, code: string, purpose: 'register' | 'reset') {
  const subject =
    purpose === 'register'
      ? `Your Grimm's Hub verification code: ${code}`
      : `Your Grimm's Hub password reset code: ${code}`;
  const text = `Your 6-digit verification code is: ${code}\n\nThis code expires in 10 minutes.`;

  if (env.OTP_WEBHOOK_URL) {
    const res = await fetch(env.OTP_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: toEmail, subject, text, code, purpose }),
    });
    if (!res.ok) {
      throw new Error(`OTP webhook failed (${res.status})`);
    }
    return;
  }

  if (env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.OTP_FROM_EMAIL || "Grimm's Hub <onboarding@resend.dev>",
        to: [toEmail],
        subject,
        text,
      }),
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(`Resend failed (${res.status}): ${msg}`);
    }
    return;
  }

  throw new Error('Email OTP not configured. Set OTP_WEBHOOK_URL (Gmail Apps Script) or RESEND_API_KEY secret.');
}

async function verifyAndConsumeOtp(
  db: D1Database,
  email: string,
  purpose: 'register' | 'reset',
  code: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const row = await db
    .prepare(
      `SELECT * FROM otp_codes WHERE email = ? AND purpose = ? AND used = 0 ORDER BY created_at DESC LIMIT 1`
    )
    .bind(email, purpose)
    .first<OtpRow>();

  if (!row) {
    return { ok: false, error: 'No active OTP found. Please request a new code.' };
  }
  if (new Date(row.expires_at).getTime() < Date.now()) {
    return { ok: false, error: 'OTP expired. Please request a new code.' };
  }
  if (row.attempts >= 5) {
    return { ok: false, error: 'Too many failed attempts. Request a new OTP.' };
  }

  const expected = await hashOtp(email, code.trim());
  if (!timingSafeEqual(expected, row.code_hash)) {
    await db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').bind(row.id).run();
    return { ok: false, error: 'Invalid OTP code.' };
  }

  await db.prepare('UPDATE otp_codes SET used = 1 WHERE id = ?').bind(row.id).run();
  return { ok: true };
}

// --- Auth Routes ---
app.post('/api/auth/request-otp', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { email?: string; purpose?: string };
  const email = (body.email || '').trim().toLowerCase();
  const purpose = body.purpose === 'reset' ? 'reset' : 'register';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: 'Please enter a valid email address.' }, 400);
  }

  const existingUser = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first();

  if (purpose === 'register' && existingUser) {
    return c.json({ error: 'An account with this email already exists.' }, 409);
  }
  if (purpose === 'reset' && !existingUser) {
    return c.json({ error: 'No account found with this email address.' }, 404);
  }

  const code = generateSixDigitOtp();
  const codeHash = await hashOtp(email, code);
  const now = nowIso();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  await c.env.DB.prepare(
    `INSERT INTO otp_codes (id, email, purpose, code_hash, expires_at, attempts, used, created_at)
     VALUES (?, ?, ?, ?, ?, 0, 0, ?)`
  )
    .bind(newId('otp'), email, purpose, codeHash, expiresAt, now)
    .run();

  try {
    await sendOtpEmail(c.env, email, code, purpose);
    return c.json({ ok: true, message: `OTP sent to ${email}` });
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Failed to send OTP email.' },
      503
    );
  }
});

app.post('/api/auth/register', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    username?: string;
    email?: string;
    password?: string;
    otp?: string;
  };
  const username = (body.username || '').trim().toLowerCase();
  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';
  const otp = (body.otp || '').trim();

  if (!/^[a-z0-9_-]{3,24}$/.test(username)) {
    return c.json(
      { error: 'Username must be 3-24 characters (letters, numbers, _ or -).' },
      400
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: 'Please enter a valid Gmail/email address.' }, 400);
  }
  if (password.length < 6) {
    return c.json({ error: 'Password must be at least 6 characters.' }, 400);
  }
  if (!/^\d{6}$/.test(otp)) {
    return c.json({ error: 'Please enter the 6-digit OTP sent to your email.' }, 400);
  }

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE username = ? OR email = ?')
    .bind(username, email)
    .first();
  if (existing) {
    return c.json({ error: 'Username or email is already registered.' }, 409);
  }

  const otpCheck = await verifyAndConsumeOtp(c.env.DB, email, 'register', otp);
  if (!otpCheck.ok) {
    return c.json({ error: otpCheck.error }, 400);
  }

  const countRow = await c.env.DB.prepare('SELECT COUNT(*) as cnt FROM users').first<{ cnt: number }>();
  const isFirstUser = (countRow?.cnt || 0) === 0;

  const userId = newId('usr');
  const passwordHash = await hashPassword(password);
  const apiToken = `phub_${randomHex(16)}`;
  const now = nowIso();

  await c.env.DB.prepare(
    `INSERT INTO users (id, username, email, password_hash, api_token, created_at) VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(userId, username, email, passwordHash, apiToken, now)
    .run();

  // Claim pre-seeded projects/tasks/logs for the very first user
  if (isFirstUser) {
    await Promise.all([
      c.env.DB.prepare(`UPDATE projects SET user_id = ? WHERE user_id = 'user_default'`).bind(userId).run(),
      c.env.DB.prepare(`UPDATE tasks SET user_id = ? WHERE user_id = 'user_default'`).bind(userId).run(),
      c.env.DB.prepare(`UPDATE logs SET user_id = ? WHERE user_id = 'user_default'`).bind(userId).run(),
    ]);
  }

  const token = await signSession(userId, getSecret(c.env));
  const isHttps = new URL(c.req.url).protocol === 'https:';
  setSessionCookie(c, token, isHttps);

  return c.json({ user: { id: userId, username, email, apiToken } }, 201);
});

app.post('/api/auth/login', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { username?: string; password?: string };
  const identifier = (body.username || '').trim().toLowerCase();
  const password = body.password || '';

  const row = await c.env.DB.prepare('SELECT * FROM users WHERE username = ? OR email = ?')
    .bind(identifier, identifier)
    .first<UserRow>();
  if (!row || !(await verifyPassword(password, row.password_hash))) {
    return c.json({ error: 'Invalid username/email or password.' }, 401);
  }

  const token = await signSession(row.id, getSecret(c.env));
  const isHttps = new URL(c.req.url).protocol === 'https:';
  setSessionCookie(c, token, isHttps);

  return c.json({
    user: { id: row.id, username: row.username, email: row.email, apiToken: row.api_token },
  });
});

app.post('/api/auth/reset-password', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    email?: string;
    otp?: string;
    newPassword?: string;
  };
  const email = (body.email || '').trim().toLowerCase();
  const otp = (body.otp || '').trim();
  const newPassword = body.newPassword || '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: 'Please enter a valid email address.' }, 400);
  }
  if (!/^\d{6}$/.test(otp)) {
    return c.json({ error: 'Please enter the 6-digit OTP.' }, 400);
  }
  if (newPassword.length < 6) {
    return c.json({ error: 'New password must be at least 6 characters.' }, 400);
  }

  const row = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?')
    .bind(email)
    .first<UserRow>();
  if (!row) {
    return c.json({ error: 'No account found with this email.' }, 404);
  }

  const otpCheck = await verifyAndConsumeOtp(c.env.DB, email, 'reset', otp);
  if (!otpCheck.ok) {
    return c.json({ error: otpCheck.error }, 400);
  }

  const passwordHash = await hashPassword(newPassword);
  await c.env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .bind(passwordHash, row.id)
    .run();

  const token = await signSession(row.id, getSecret(c.env));
  const isHttps = new URL(c.req.url).protocol === 'https:';
  setSessionCookie(c, token, isHttps);

  return c.json({
    user: { id: row.id, username: row.username, email: row.email, apiToken: row.api_token },
  });
});

app.post('/api/auth/logout', (c) => {
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
  return c.json({ ok: true });
});

app.get('/api/auth/me', async (c) => {
  const user = await resolveUserFromRequest(c, getCookie(c, SESSION_COOKIE));
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  return c.json({ user });
});

app.post('/api/auth/rotate-token', async (c) => {
  const user = await resolveUserFromRequest(c, getCookie(c, SESSION_COOKIE));
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  const newToken = `phub_${randomHex(16)}`;
  await c.env.DB.prepare('UPDATE users SET api_token = ? WHERE id = ?').bind(newToken, user.id).run();
  return c.json({ user: { ...user, apiToken: newToken } });
});

// Protect all data & MCP routes
app.use('/api/hub', async (c, next) => {
  const user = await resolveUserFromRequest(c, getCookie(c, SESSION_COOKIE));
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  c.set('user', user);
  return next();
});
app.use('/api/projects*', async (c, next) => {
  const user = await resolveUserFromRequest(c, getCookie(c, SESSION_COOKIE));
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  c.set('user', user);
  return next();
});
app.use('/api/tasks*', async (c, next) => {
  const user = await resolveUserFromRequest(c, getCookie(c, SESSION_COOKIE));
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  c.set('user', user);
  return next();
});
app.use('/api/logs*', async (c, next) => {
  const user = await resolveUserFromRequest(c, getCookie(c, SESSION_COOKIE));
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  c.set('user', user);
  return next();
});
app.use('/api/review*', async (c, next) => {
  const user = await resolveUserFromRequest(c, getCookie(c, SESSION_COOKIE));
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  c.set('user', user);
  return next();
});
app.use('/api/mcp-configs', async (c, next) => {
  const user = await resolveUserFromRequest(c, getCookie(c, SESSION_COOKIE));
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  c.set('user', user);
  return next();
});
app.use('/mcp', async (c, next) => {
  const user = await resolveUserFromRequest(c, getCookie(c, SESSION_COOKIE));
  if (!user) return c.json({ error: 'Unauthorized: valid Bearer token required' }, 401);
  c.set('user', user);
  return next();
});

function normalizePath(raw?: string): string {
  if (!raw) return '';
  return raw.trim().replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
}

function normalizeGitRemote(raw?: string): string {
  if (!raw) return '';
  let s = raw.trim().toLowerCase();
  s = s.replace(/^https?:\/\//, '').replace(/^ssh:\/\//, '').replace(/^git@/, '');
  s = s.replace(/^([^/:]+):/, '$1/');
  s = s.replace(/\.git$/, '').replace(/\/+$/, '');
  return s;
}

function toCamelProject(row: ProjectRow, tasks: TaskRow[]) {
  const pTasks = tasks.filter((t) => t.project_id === row.id);
  const doneCount = pTasks.filter((t) => t.status === 'done').length;
  const totalCount = pTasks.length;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    pillar: row.pillar,
    status: row.status,
    summary: row.summary,
    repoOrPath: row.repo_or_path,
    gitRemote: row.git_remote || '',
    conversationId: row.conversation_id,
    notes: row.notes || '',
    isPublic: Boolean(row.is_public),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    stats: {
      totalCount,
      doneCount,
      percent: totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100),
    },
  };
}

function toCamelTask(row: TaskRow) {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    status: row.status,
    priority: row.priority,
    ...(row.due_date ? { dueDate: row.due_date } : {}),
    createdAt: row.created_at,
    ...(row.completed_at ? { completedAt: row.completed_at } : {}),
  };
}

function toCamelLog(row: LogRow) {
  return {
    id: row.id,
    projectId: row.project_id,
    ...(row.task_id ? { taskId: row.task_id } : {}),
    source: row.source,
    type: row.type,
    message: row.message,
    createdAt: row.created_at,
  };
}

async function buildHubResponse(db: D1Database, userId: string) {
  const [projRes, taskRes, logRes] = await Promise.all([
    db.prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC').bind(userId).all<ProjectRow>(),
    db.prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC').bind(userId).all<TaskRow>(),
    db.prepare('SELECT * FROM logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 200').bind(userId).all<LogRow>(),
  ]);

  const projectRows = projRes.results || [];
  const taskRows = taskRes.results || [];
  const logRows = logRes.results || [];

  return {
    projects: projectRows.map((p) => toCamelProject(p, taskRows)),
    tasks: taskRows.map(toCamelTask),
    logs: logRows.map(toCamelLog),
  };
}

// --- User-Scoped REST API ---
app.get('/api/hub', async (c) => {
  const user = c.get('user');
  return c.json(await buildHubResponse(c.env.DB, user.id));
});

app.post('/api/projects', async (c) => {
  const user = c.get('user');
  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  const name = (body.name || '').trim();
  if (!name) return c.json({ error: 'Project name is required' }, 400);

  const now = nowIso();
  const id = newId('proj');
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const repoOrPath = (body.repoOrPath || '').trim();
  const gitRemote = normalizeGitRemote(body.gitRemote);
  const normalizedPath = normalizePath(repoOrPath);

  await c.env.DB.prepare(
    `INSERT INTO projects (id, user_id, name, slug, pillar, status, summary, repo_or_path, git_remote, normalized_path, conversation_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user.id,
      name,
      slug,
      body.pillar || 'engineering',
      body.status || 'active',
      (body.summary || '').trim(),
      repoOrPath,
      gitRemote,
      normalizedPath,
      (body.conversationId || '').trim(),
      now,
      now
    )
    .run();

  await c.env.DB.prepare(
    `INSERT INTO logs (id, user_id, project_id, source, type, message, created_at)
     VALUES (?, ?, ?, 'web', 'update', ?, ?)`
  )
    .bind(newId('log'), user.id, id, `Created project "${name}".`, now)
    .run();

  return c.json(await buildHubResponse(c.env.DB, user.id), 201);
});

app.patch('/api/projects/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const existing = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .first<ProjectRow>();
  if (!existing) return c.json({ error: 'Project not found' }, 404);

  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  const now = nowIso();
  const nextRepo = body.repoOrPath !== undefined ? String(body.repoOrPath) : existing.repo_or_path;
  const nextRemote = body.gitRemote !== undefined ? normalizeGitRemote(String(body.gitRemote)) : existing.git_remote;
  const nextNormPath = normalizePath(nextRepo);
  const nextIsPublic = body.isPublic !== undefined ? (body.isPublic ? 1 : 0) : existing.is_public;

  await c.env.DB.prepare(
    `UPDATE projects SET name = ?, pillar = ?, status = ?, summary = ?, repo_or_path = ?, git_remote = ?, normalized_path = ?, notes = ?, is_public = ?, updated_at = ? WHERE id = ? AND user_id = ?`
  )
    .bind(
      body.name !== undefined ? String(body.name) : existing.name,
      body.pillar !== undefined ? String(body.pillar) : existing.pillar,
      body.status !== undefined ? String(body.status) : existing.status,
      body.summary !== undefined ? String(body.summary) : existing.summary,
      nextRepo,
      nextRemote,
      nextNormPath,
      body.notes !== undefined ? String(body.notes) : existing.notes,
      nextIsPublic,
      now,
      id,
      user.id
    )
    .run();

  return c.json(await buildHubResponse(c.env.DB, user.id));
});

app.delete('/api/projects/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM logs WHERE project_id = ? AND user_id = ?').bind(id, user.id).run();
  await c.env.DB.prepare('DELETE FROM tasks WHERE project_id = ? AND user_id = ?').bind(id, user.id).run();
  await c.env.DB.prepare('DELETE FROM projects WHERE id = ? AND user_id = ?').bind(id, user.id).run();
  return c.json(await buildHubResponse(c.env.DB, user.id));
});

app.post('/api/projects/:id/merge', async (c) => {
  const user = c.get('user');
  const sourceId = c.req.param('id');
  const body = (await c.req.json().catch(() => ({}))) as { targetProjectId?: string };
  const targetId = (body.targetProjectId || '').trim();

  if (!targetId || targetId === sourceId) {
    return c.json({ error: 'Valid targetProjectId is required.' }, 400);
  }

  const [source, target] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?').bind(sourceId, user.id).first<ProjectRow>(),
    c.env.DB.prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?').bind(targetId, user.id).first<ProjectRow>(),
  ]);

  if (!source || !target) {
    return c.json({ error: 'Source or target project not found.' }, 404);
  }

  const now = nowIso();
  await Promise.all([
    c.env.DB.prepare('UPDATE tasks SET project_id = ? WHERE project_id = ? AND user_id = ?')
      .bind(targetId, sourceId, user.id)
      .run(),
    c.env.DB.prepare('UPDATE logs SET project_id = ? WHERE project_id = ? AND user_id = ?')
      .bind(targetId, sourceId, user.id)
      .run(),
    c.env.DB.prepare(
      `UPDATE projects SET
         repo_or_path = COALESCE(NULLIF(repo_or_path, ''), ?),
         git_remote = COALESCE(NULLIF(git_remote, ''), ?),
         normalized_path = COALESCE(NULLIF(normalized_path, ''), ?),
         conversation_id = COALESCE(NULLIF(conversation_id, ''), ?),
         updated_at = ?
       WHERE id = ? AND user_id = ?`
    )
      .bind(
        source.repo_or_path,
        source.git_remote,
        source.normalized_path,
        source.conversation_id,
        now,
        targetId,
        user.id
      )
      .run(),
    c.env.DB.prepare(
      `INSERT INTO logs (id, user_id, project_id, source, type, message, created_at)
       VALUES (?, ?, ?, 'web', 'update', ?, ?)`
    )
      .bind(newId('log'), user.id, targetId, `Merged "${source.name}" into this project.`, now)
      .run(),
    c.env.DB.prepare('DELETE FROM projects WHERE id = ? AND user_id = ?').bind(sourceId, user.id).run(),
  ]);

  return c.json(await buildHubResponse(c.env.DB, user.id));
});

app.post('/api/tasks', async (c) => {
  const user = c.get('user');
  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  const projectId = body.projectId;
  const title = (body.title || '').trim();
  if (!projectId || !title) {
    return c.json({ error: 'projectId and title are required' }, 400);
  }
  const project = await c.env.DB.prepare('SELECT id FROM projects WHERE id = ? AND user_id = ?')
    .bind(projectId, user.id)
    .first();
  if (!project) return c.json({ error: 'Project not found' }, 404);

  const now = nowIso();
  const status = body.status || 'todo';
  const dueDate = body.dueDate ? String(body.dueDate).trim() : null;
  await c.env.DB.prepare(
    `INSERT INTO tasks (id, user_id, project_id, title, status, priority, due_date, created_at, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(newId('task'), user.id, projectId, title, status, body.priority || 'medium', dueDate, now, status === 'done' ? now : null)
    .run();

  await c.env.DB.prepare('UPDATE projects SET updated_at = ? WHERE id = ? AND user_id = ?')
    .bind(now, projectId, user.id)
    .run();
  return c.json(await buildHubResponse(c.env.DB, user.id), 201);
});

app.patch('/api/tasks/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  const existing = await c.env.DB.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?')
    .bind(id, user.id)
    .first<TaskRow>();
  if (!existing) return c.json({ error: 'Task not found' }, 404);

  const body = (await c.req.json().catch(() => ({}))) as Record<string, string | null>;
  const now = nowIso();
  const nextStatus = body.status ?? existing.status;
  const completedAt = nextStatus === 'done' ? existing.completed_at || now : null;
  const nextDueDate = body.dueDate !== undefined ? body.dueDate || null : existing.due_date;

  await c.env.DB.prepare(
    `UPDATE tasks SET title = ?, status = ?, priority = ?, due_date = ?, completed_at = ? WHERE id = ? AND user_id = ?`
  )
    .bind(body.title ?? existing.title, nextStatus, body.priority ?? existing.priority, nextDueDate, completedAt, id, user.id)
    .run();

  await c.env.DB.prepare('UPDATE projects SET updated_at = ? WHERE id = ? AND user_id = ?')
    .bind(now, existing.project_id, user.id)
    .run();

  return c.json(await buildHubResponse(c.env.DB, user.id));
});

app.delete('/api/tasks/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').bind(id, user.id).run();
  return c.json(await buildHubResponse(c.env.DB, user.id));
});

app.post('/api/logs', async (c) => {
  const user = c.get('user');
  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  const projectId = body.projectId;
  const message = (body.message || '').trim();
  if (!projectId || !message) {
    return c.json({ error: 'projectId and message are required' }, 400);
  }
  const project = await c.env.DB.prepare('SELECT id FROM projects WHERE id = ? AND user_id = ?')
    .bind(projectId, user.id)
    .first();
  if (!project) return c.json({ error: 'Project not found' }, 404);

  const now = nowIso();
  await c.env.DB.prepare(
    `INSERT INTO logs (id, user_id, project_id, task_id, source, type, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(newId('log'), user.id, projectId, body.taskId || null, body.source || 'web', body.type || 'update', message, now)
    .run();

  await c.env.DB.prepare('UPDATE projects SET updated_at = ? WHERE id = ? AND user_id = ?')
    .bind(now, projectId, user.id)
    .run();
  return c.json(await buildHubResponse(c.env.DB, user.id), 201);
});

// --- Weekly Review & Digest ---
function buildReviewData(hub: Awaited<ReturnType<typeof buildHubResponse>>) {
  const now = Date.now();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const todayStr = new Date().toISOString().slice(0, 10);

  const blockers = hub.logs.filter((l) => l.type === 'blocker').slice(0, 10);
  const shippedLast7d = hub.logs.filter(
    (l) => l.type === 'shipped' && now - new Date(l.createdAt).getTime() <= sevenDaysMs
  );
  const staleProjects = hub.projects.filter(
    (p) => p.status === 'active' && now - new Date(p.updatedAt).getTime() >= sevenDaysMs
  );
  const dueTasks = hub.tasks.filter(
    (t) => t.status !== 'done' && t.dueDate && t.dueDate <= todayStr
  );

  return { blockers, shippedLast7d, staleProjects, dueTasks };
}

app.get('/api/review', async (c) => {
  const user = c.get('user');
  const hub = await buildHubResponse(c.env.DB, user.id);
  return c.json(buildReviewData(hub));
});

app.post('/api/review/send-digest', async (c) => {
  const user = c.get('user');
  if (!user.email) {
    return c.json({ error: 'No email on your account to send digest to.' }, 400);
  }
  const hub = await buildHubResponse(c.env.DB, user.id);
  const review = buildReviewData(hub);
  const lines = [
    `Grimm's Hub Weekly Review for @${user.username}`,
    ``,
    `Shipped in last 7 days: ${review.shippedLast7d.length}`,
    ...review.shippedLast7d.slice(0, 5).map((l) => `  • ${l.message}`),
    ``,
    `Active Blockers: ${review.blockers.length}`,
    ...review.blockers.slice(0, 5).map((l) => `  • ${l.message}`),
    ``,
    `Stale Active Projects (7d+): ${review.staleProjects.length}`,
    ...review.staleProjects.map((p) => `  • ${p.name}`),
    ``,
    `Due / Overdue Tasks: ${review.dueTasks.length}`,
    ...review.dueTasks.slice(0, 8).map((t) => `  • [${t.dueDate}] ${t.title}`),
  ];

  const subject = `Grimm's Hub Weekly Review (${review.shippedLast7d.length} shipped, ${review.staleProjects.length} stale)`;
  const text = lines.join('\n');

  try {
    if (c.env.OTP_WEBHOOK_URL) {
      const r = await fetch(c.env.OTP_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: user.email, subject, text, purpose: 'digest' }),
      });
      if (!r.ok) throw new Error(`Webhook error ${r.status}`);
    } else if (c.env.RESEND_API_KEY) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${c.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: c.env.OTP_FROM_EMAIL || "Grimm's Hub <onboarding@resend.dev>",
          to: [user.email],
          subject,
          text,
        }),
      });
      if (!r.ok) throw new Error(`Resend error ${r.status}`);
    } else {
      return c.json({ error: 'Email webhook not configured.' }, 503);
    }
    return c.json({ ok: true, sentTo: user.email });
  } catch (err) {
    return c.json({ error: err instanceof Error ? err.message : 'Failed to send digest' }, 500);
  }
});

// --- Public "Build in Public" Read-Only API ---
app.get('/api/public/:username', async (c) => {
  const username = c.req.param('username').trim().toLowerCase();
  const userRow = await c.env.DB.prepare('SELECT id, username FROM users WHERE username = ?')
    .bind(username)
    .first<{ id: string; username: string }>();
  if (!userRow) return c.json({ error: 'User not found' }, 404);

  const [projRes, taskRes, logRes] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM projects WHERE user_id = ? AND is_public = 1 ORDER BY updated_at DESC')
      .bind(userRow.id)
      .all<ProjectRow>(),
    c.env.DB.prepare('SELECT * FROM tasks WHERE user_id = ?').bind(userRow.id).all<TaskRow>(),
    c.env.DB.prepare('SELECT * FROM logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 100')
      .bind(userRow.id)
      .all<LogRow>(),
  ]);

  const publicProjects = (projRes.results || []).map((p) => toCamelProject(p, taskRes.results || []));
  const publicIds = new Set(publicProjects.map((p) => p.id));
  const publicLogs = (logRes.results || []).filter((l) => publicIds.has(l.project_id)).map(toCamelLog);

  return c.json({
    username: userRow.username,
    projects: publicProjects,
    logs: publicLogs,
  });
});

// --- GitHub Push / PR Webhook Auto-Logging ---
app.post('/api/webhooks/github/:username', async (c) => {
  const username = c.req.param('username').trim().toLowerCase();
  const token =
    new URL(c.req.url).searchParams.get('token') ||
    (c.req.header('authorization') || '').replace(/^Bearer\s+/i, '').trim();

  if (!token) return c.json({ error: 'Missing token' }, 401);

  const userRow = await c.env.DB.prepare('SELECT * FROM users WHERE username = ? AND api_token = ?')
    .bind(username, token)
    .first<UserRow>();
  if (!userRow) return c.json({ error: 'Unauthorized' }, 401);

  const event = c.req.header('x-github-event') || 'push';
  const payload = (await c.req.json().catch(() => ({}))) as {
    repository?: { html_url?: string; full_name?: string; name?: string };
    commits?: Array<{ message?: string; id?: string }>;
    pull_request?: { title?: string; number?: number; merged?: boolean };
    action?: string;
    ref?: string;
  };

  const repoRemote = normalizeGitRemote(payload.repository?.html_url || payload.repository?.full_name || '');
  if (!repoRemote) return c.json({ ok: true, ignored: 'No repository metadata' });

  const project = await c.env.DB.prepare('SELECT * FROM projects WHERE user_id = ? AND git_remote = ?')
    .bind(userRow.id, repoRemote)
    .first<ProjectRow>();
  if (!project) {
    return c.json({ ok: true, ignored: `No project matched git_remote ${repoRemote}` });
  }

  let logType: string | null = null;
  let message = '';

  if (event === 'push' && payload.commits?.length) {
    const branch = (payload.ref || '').replace('refs/heads/', '');
    const latest = payload.commits[payload.commits.length - 1];
    const firstLine = (latest?.message || '').split('\n')[0];
    logType = 'update';
    message = `GitHub push to ${branch || 'repo'} (${payload.commits.length} commit${payload.commits.length > 1 ? 's' : ''}): ${firstLine}`;
  } else if (event === 'pull_request' && payload.action === 'closed' && payload.pull_request?.merged) {
    logType = 'shipped';
    message = `Merged PR #${payload.pull_request.number}: ${payload.pull_request.title}`;
  }

  if (!logType || !message) {
    return c.json({ ok: true, ignored: `Event ${event} not logged` });
  }

  const now = nowIso();
  await Promise.all([
    c.env.DB.prepare(
      `INSERT INTO logs (id, user_id, project_id, source, type, message, created_at)
       VALUES (?, ?, ?, 'github', ?, ?, ?)`
    )
      .bind(newId('log'), userRow.id, project.id, logType, message, now)
      .run(),
    c.env.DB.prepare('UPDATE projects SET updated_at = ? WHERE id = ? AND user_id = ?')
      .bind(now, project.id, userRow.id)
      .run(),
  ]);

  return c.json({ ok: true, logged: true, projectId: project.id });
});

app.get('/api/mcp-configs', (c) => {
  const user = c.get('user');
  const origin = new URL(c.req.url).origin;
  const mcpUrl = `${origin}/mcp`;
  const githubWebhookUrl = `${origin}/api/webhooks/github/${user.username}?token=${user.apiToken}`;
  return c.json({
    serverPath: mcpUrl,
    apiToken: user.apiToken,
    githubWebhookUrl,
    antigravityOrClaudeDesktop: JSON.stringify(
      {
        mcpServers: {
          'learning-account-hub': {
            command: 'node',
            args: ['W:\\learning-account\\project-hub\\mcp\\server.mjs'],
            env: {
              HUB_API_URL: origin,
              HUB_API_TOKEN: user.apiToken,
            },
          },
        },
      },
      null,
      2
    ),
    claudeCodeCli: `claude mcp add --transport http --header "Authorization: Bearer ${user.apiToken}" learning-account-hub "${mcpUrl}"`,
    codexToml: `[mcp_servers.learning-account-hub]\ncommand = "node"\nargs = ["W:\\\\learning-account\\\\project-hub\\\\mcp\\\\server.mjs"]\n\n[mcp_servers.learning-account-hub.env]\nHUB_API_URL = "${origin}"\nHUB_API_TOKEN = "${user.apiToken}"`,
  });
});

// --- User-Scoped MCP JSON-RPC 2.0 Endpoint ---
const MCP_TOOLS_DEF = [
  {
    name: 'get_dashboard_summary',
    description: 'Get overall project hub telemetry: active/completed project counts, task completion %, and recent updates.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_projects',
    description: 'List tracked projects, optionally filtered by status or pillar.',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['active', 'paused', 'handed_off', 'completed'] },
        pillar: { type: 'string', enum: ['engineering', 'content', 'hardware', 'learning', 'creative'] },
      },
    },
  },
  {
    name: 'get_project',
    description: 'Get full details, tasks, and recent logs for a project by ID or slug.',
    inputSchema: {
      type: 'object',
      properties: { idOrSlug: { type: 'string' } },
      required: ['idOrSlug'],
    },
  },
  {
    name: 'upsert_project',
    description: 'Create a new project or update an existing one by id or slug.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        slug: { type: 'string' },
        pillar: { type: 'string', enum: ['engineering', 'content', 'hardware', 'learning', 'creative'] },
        status: { type: 'string', enum: ['active', 'paused', 'handed_off', 'completed'] },
        summary: { type: 'string' },
        repoOrPath: { type: 'string' },
        gitRemote: { type: 'string', description: 'Git remote URL (e.g. https://github.com/user/repo) for cross-agent deduplication' },
        conversationId: { type: 'string' },
      },
      required: ['name'],
    },
  },
  {
    name: 'add_task',
    description: 'Add a new task under a project (by project ID or slug).',
    inputSchema: {
      type: 'object',
      properties: {
        projectIdOrSlug: { type: 'string' },
        title: { type: 'string' },
        priority: { type: 'string', enum: ['high', 'medium', 'low'] },
        status: { type: 'string', enum: ['todo', 'in_progress', 'done'] },
        dueDate: { type: 'string', description: 'Optional YYYY-MM-DD due date' },
      },
      required: ['projectIdOrSlug', 'title'],
    },
  },
  {
    name: 'update_task',
    description: 'Update a task status, title, priority, or dueDate.',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: { type: 'string' },
        status: { type: 'string', enum: ['todo', 'in_progress', 'done'] },
        title: { type: 'string' },
        priority: { type: 'string', enum: ['high', 'medium', 'low'] },
        dueDate: { type: 'string', description: 'Optional YYYY-MM-DD due date' },
      },
      required: ['taskId'],
    },
  },
  {
    name: 'update_project_notes',
    description: 'Replace or append markdown notes / architecture decisions for a project.',
    inputSchema: {
      type: 'object',
      properties: {
        projectIdOrSlug: { type: 'string' },
        notes: { type: 'string' },
        append: { type: 'boolean' },
      },
      required: ['projectIdOrSlug', 'notes'],
    },
  },
  {
    name: 'log_update',
    description: 'Log a progress update, decision, blocker, or shipped milestone for a project.',
    inputSchema: {
      type: 'object',
      properties: {
        projectIdOrSlug: { type: 'string' },
        message: { type: 'string' },
        source: { type: 'string', enum: ['antigravity', 'codex', 'claude-code', 'mcp', 'web'] },
        type: { type: 'string', enum: ['update', 'decision', 'blocker', 'shipped'] },
        taskId: { type: 'string' },
      },
      required: ['projectIdOrSlug', 'message'],
    },
  },
  {
    name: 'get_activity_feed',
    description: 'Get recent update logs across all projects.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number' },
        projectIdOrSlug: { type: 'string' },
      },
    },
  },
];

async function findProject(db: D1Database, userId: string, idOrSlug: string): Promise<ProjectRow | null> {
  return db
    .prepare('SELECT * FROM projects WHERE user_id = ? AND (id = ? OR slug = ?)')
    .bind(userId, idOrSlug, idOrSlug)
    .first<ProjectRow>();
}

async function runMcpTool(db: D1Database, userId: string, name: string, args: Record<string, unknown>) {
  if (name === 'get_dashboard_summary') {
    const hub = await buildHubResponse(db, userId);
    const totalTasks = hub.tasks.length;
    const doneTasks = hub.tasks.filter((t) => t.status === 'done').length;
    const inProgressTasks = hub.tasks.filter((t) => t.status === 'in_progress').length;
    return {
      totalProjects: hub.projects.length,
      activeProjects: hub.projects.filter((p) => p.status === 'active').length,
      completedProjects: hub.projects.filter((p) => p.status === 'completed').length,
      totalTasks,
      doneTasks,
      inProgressTasks,
      completionPercent: totalTasks === 0 ? 0 : Math.round((doneTasks / totalTasks) * 100),
      projects: hub.projects,
      recentLogs: hub.logs.slice(0, 10),
    };
  }

  if (name === 'list_projects') {
    const hub = await buildHubResponse(db, userId);
    let list = hub.projects;
    if (args.status) list = list.filter((p) => p.status === args.status);
    if (args.pillar) list = list.filter((p) => p.pillar === args.pillar);
    return list;
  }

  if (name === 'get_project') {
    const project = await findProject(db, userId, String(args.idOrSlug || ''));
    if (!project) return { error: `Project not found: ${args.idOrSlug}` };
    const hub = await buildHubResponse(db, userId);
    const proj = hub.projects.find((p) => p.id === project.id);
    return {
      project: proj,
      stats: proj?.stats,
      tasks: hub.tasks.filter((t) => t.projectId === project.id),
      logs: hub.logs.filter((l) => l.projectId === project.id),
    };
  }

  if (name === 'upsert_project') {
    const pName = String(args.name || '').trim();
    const resolvedSlug =
      String(args.slug || '') ||
      pName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const repoOrPath = String(args.repoOrPath || '').trim();
    const normPath = normalizePath(repoOrPath);
    const normRemote = normalizeGitRemote(String(args.gitRemote || ''));
    const now = nowIso();

    let existing: ProjectRow | null = null;
    if (args.id) {
      existing = await findProject(db, userId, String(args.id));
    }
    if (!existing && normRemote) {
      existing = await db
        .prepare('SELECT * FROM projects WHERE user_id = ? AND git_remote = ?')
        .bind(userId, normRemote)
        .first<ProjectRow>();
    }
    if (!existing && normPath) {
      existing = await db
        .prepare('SELECT * FROM projects WHERE user_id = ? AND normalized_path = ?')
        .bind(userId, normPath)
        .first<ProjectRow>();
    }
    if (!existing) {
      existing = await findProject(db, userId, resolvedSlug);
    }

    if (existing) {
      const nextRepo = repoOrPath || existing.repo_or_path;
      const nextNormPath = normPath || existing.normalized_path;
      const nextRemote = normRemote || existing.git_remote;
      await db
        .prepare(
          `UPDATE projects SET name = ?, pillar = ?, status = ?, summary = ?, repo_or_path = ?, git_remote = ?, normalized_path = ?, conversation_id = ?, updated_at = ? WHERE id = ? AND user_id = ?`
        )
        .bind(
          pName,
          String(args.pillar || existing.pillar),
          String(args.status || existing.status),
          String(args.summary || existing.summary),
          nextRepo,
          nextRemote,
          nextNormPath,
          String(args.conversationId ?? existing.conversation_id),
          now,
          existing.id,
          userId
        )
        .run();
      return { updated: true, matchedBy: 'canonical', id: existing.id, slug: existing.slug };
    }

    const id = String(args.id || newId('proj'));
    await db
      .prepare(
        `INSERT INTO projects (id, user_id, name, slug, pillar, status, summary, repo_or_path, git_remote, normalized_path, conversation_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        userId,
        pName,
        resolvedSlug,
        String(args.pillar || 'engineering'),
        String(args.status || 'active'),
        String(args.summary || ''),
        repoOrPath,
        normRemote,
        normPath,
        String(args.conversationId || ''),
        now,
        now
      )
      .run();
    return { created: true, id, slug: resolvedSlug };
  }

  if (name === 'add_task') {
    const project = await findProject(db, userId, String(args.projectIdOrSlug || ''));
    if (!project) return { error: `Project not found: ${args.projectIdOrSlug}` };
    const now = nowIso();
    const id = newId('task');
    const status = String(args.status || 'todo');
    const dueDate = args.dueDate ? String(args.dueDate).trim() : null;
    await db
      .prepare(
        `INSERT INTO tasks (id, user_id, project_id, title, status, priority, due_date, created_at, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        userId,
        project.id,
        String(args.title || ''),
        status,
        String(args.priority || 'medium'),
        dueDate,
        now,
        status === 'done' ? now : null
      )
      .run();
    await db.prepare('UPDATE projects SET updated_at = ? WHERE id = ? AND user_id = ?').bind(now, project.id, userId).run();
    return { created: true, id, projectId: project.id };
  }

  if (name === 'update_task') {
    const existing = await db
      .prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?')
      .bind(String(args.taskId || ''), userId)
      .first<TaskRow>();
    if (!existing) return { error: `Task not found: ${args.taskId}` };
    const now = nowIso();
    const nextStatus = String(args.status ?? existing.status);
    const completedAt = nextStatus === 'done' ? existing.completed_at || now : null;
    const nextDue = args.dueDate !== undefined ? (args.dueDate ? String(args.dueDate) : null) : existing.due_date;
    await db
      .prepare(`UPDATE tasks SET title = ?, status = ?, priority = ?, due_date = ?, completed_at = ? WHERE id = ? AND user_id = ?`)
      .bind(
        String(args.title ?? existing.title),
        nextStatus,
        String(args.priority ?? existing.priority),
        nextDue,
        completedAt,
        existing.id,
        userId
      )
      .run();
    await db.prepare('UPDATE projects SET updated_at = ? WHERE id = ? AND user_id = ?').bind(now, existing.project_id, userId).run();
    return { updated: true, id: existing.id, status: nextStatus };
  }

  if (name === 'update_project_notes') {
    const project = await findProject(db, userId, String(args.projectIdOrSlug || ''));
    if (!project) return { error: `Project not found: ${args.projectIdOrSlug}` };
    const now = nowIso();
    const incoming = String(args.notes || '');
    const nextNotes = args.append && project.notes ? `${project.notes}\n\n${incoming}` : incoming;
    await db
      .prepare('UPDATE projects SET notes = ?, updated_at = ? WHERE id = ? AND user_id = ?')
      .bind(nextNotes, now, project.id, userId)
      .run();
    return { updated: true, projectId: project.id, notesLength: nextNotes.length };
  }

  if (name === 'log_update') {
    const project = await findProject(db, userId, String(args.projectIdOrSlug || ''));
    if (!project) return { error: `Project not found: ${args.projectIdOrSlug}` };
    const now = nowIso();
    const id = newId('log');
    await db
      .prepare(
        `INSERT INTO logs (id, user_id, project_id, task_id, source, type, message, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        userId,
        project.id,
        args.taskId ? String(args.taskId) : null,
        String(args.source || 'mcp'),
        String(args.type || 'update'),
        String(args.message || ''),
        now
      )
      .run();
    await db.prepare('UPDATE projects SET updated_at = ? WHERE id = ? AND user_id = ?').bind(now, project.id, userId).run();
    return { created: true, id, projectId: project.id };
  }

  if (name === 'get_activity_feed') {
    const limit = Math.min(100, Math.max(1, Number(args.limit || 20)));
    const hub = await buildHubResponse(db, userId);
    let logs = hub.logs;
    if (args.projectIdOrSlug) {
      const project = await findProject(db, userId, String(args.projectIdOrSlug));
      if (project) logs = logs.filter((l) => l.projectId === project.id);
    }
    return logs.slice(0, limit);
  }

  throw new Error(`Unknown tool: ${name}`);
}

app.post('/mcp', async (c) => {
  const user = c.get('user');
  const rpc = (await c.req.json().catch(() => null)) as {
    jsonrpc?: string;
    id?: string | number | null;
    method?: string;
    params?: Record<string, unknown>;
  } | null;

  if (!rpc || !rpc.method) {
    return c.json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } }, 400);
  }

  const id = rpc.id ?? null;

  if (rpc.method === 'initialize') {
    return c.json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'learning-account-hub', version: '1.0.0' },
      },
    });
  }

  if (rpc.method === 'notifications/initialized') {
    return c.body(null, 202);
  }

  if (rpc.method === 'tools/list') {
    return c.json({ jsonrpc: '2.0', id, result: { tools: MCP_TOOLS_DEF } });
  }

  if (rpc.method === 'tools/call') {
    const params = rpc.params || {};
    const toolName = String(params.name || '');
    const args = (params.arguments || {}) as Record<string, unknown>;
    try {
      const result = await runMcpTool(c.env.DB, user.id, toolName, args);
      return c.json({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        },
      });
    } catch (err) {
      return c.json({
        jsonrpc: '2.0',
        id,
        error: { code: -32603, message: err instanceof Error ? err.message : 'Internal error' },
      });
    }
  }

  return c.json({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } }, 404);
});

// Fallback to static SPA assets
app.all('*', (c) => {
  return c.env.ASSETS.fetch(c.req.raw);
});

export default app;
