import 'dotenv/config';
import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_SITE_SETTINGS, DEFAULT_STARTER_APPS } from './src/data/defaultStoreData.ts';
import type { AppBadge, AppCategory, AppItem, SiteSettings } from './src/types/store.ts';

interface AdminCredentialRecord {
  username: string;
  salt: string;
  passwordHash: string;
  updatedAt: string;
}

interface PersistedStoreData {
  apps: AppItem[];
  settings: SiteSettings;
  adminCredential: AdminCredentialRecord | null;
}

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function readStore(): PersistedStoreData {
  ensureDirs();
  if (!fs.existsSync(STORE_FILE)) {
    const initial: PersistedStoreData = {
      apps: DEFAULT_STARTER_APPS,
      settings: DEFAULT_SITE_SETTINGS,
      adminCredential: null,
    };
    writeStore(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PersistedStoreData>;
    const apps = Array.isArray(parsed.apps)
      ? parsed.apps.map((a) => ({
          ...a,
          installCount: typeof a.installCount === 'number' ? a.installCount : 100,
        }))
      : DEFAULT_STARTER_APPS;
    return {
      apps,
      settings: { ...DEFAULT_SITE_SETTINGS, ...(parsed.settings || {}) },
      adminCredential: parsed.adminCredential ?? null,
    };
  } catch (err) {
    console.error('Failed to read store.json, using defaults:', err);
    return {
      apps: DEFAULT_STARTER_APPS,
      settings: DEFAULT_SITE_SETTINGS,
      adminCredential: null,
    };
  }
}

function writeStore(data: PersistedStoreData) {
  ensureDirs();
  const tempFile = `${STORE_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempFile, STORE_FILE);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPasswordHash(password: string, salt: string, expectedHex: string): boolean {
  const actualBuf = Buffer.from(hashPassword(password, salt), 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function signSessionToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      exp: Date.now() + TOKEN_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): { username: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      sub?: string;
      exp?: number;
    };
    if (!decoded.sub || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) {
      return null;
    }
    return { username: decoded.sub };
  } catch {
    return null;
  }
}

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (!envPass) return null;
  const envUser = process.env.ADMIN_USERNAME?.trim() || 'admin';
  return { username: envUser, password: envPass };
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  (req as Request & { adminUser?: string }).adminUser = session.username;
  next();
}

function sanitizeSafeUrl(raw: unknown, allowRelativePath = false): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 500);
  if (!trimmed) return '';
  if (allowRelativePath && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
  } catch {
    return '';
  }
  return '';
}

function normalizeInstallUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 500);
  if (!trimmed) return '';
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return sanitizeSafeUrl(candidate, false);
}

const VALID_BADGES: AppBadge[] = ['', 'Featured', "Editor's Choice", 'Popular', 'New'];

function sanitizeAppInput(body: Record<string, unknown>) {
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  const category: AppCategory = body.category === 'Games' ? 'Games' : 'Tools';
  const installUrl = normalizeInstallUrl(body.installUrl);
  const iconUrl = sanitizeSafeUrl(body.iconUrl, true);
  const description =
    typeof body.description === 'string' ? body.description.trim().slice(0, 2000) : '';
  const badge: AppBadge =
    typeof body.badge === 'string' && VALID_BADGES.includes(body.badge as AppBadge)
      ? (body.badge as AppBadge)
      : '';
  const version = typeof body.version === 'string' ? body.version.trim().slice(0, 24) : '';
  const developer = typeof body.developer === 'string' ? body.developer.trim().slice(0, 60) : '';

  if (!name) {
    throw new Error('App Name is required.');
  }
  if (!installUrl) {
    throw new Error('A valid Install Link (http/https) is required.');
  }

  return { name, category, installUrl, iconUrl, description, badge, version, developer };
}

function sanitizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

function sanitizeSettingsInput(body: Record<string, unknown>, prev: SiteSettings): SiteSettings {
  const str = (key: keyof SiteSettings, maxLen: number, fallback: string) => {
    const val = body[key];
    return typeof val === 'string' ? val.trim().slice(0, maxLen) : fallback;
  };
  const nonEmptyStr = (key: keyof SiteSettings, maxLen: number, fallback: string) => {
    const val = str(key, maxLen, fallback);
    return val || fallback;
  };

  const preset = body.darkSurfacePreset;
  const validPresets = ['obsidian', 'midnight', 'charcoal', 'forest', 'custom'];
  const darkSurfacePreset =
    typeof preset === 'string' && validPresets.includes(preset)
      ? (preset as SiteSettings['darkSurfacePreset'])
      : prev.darkSurfacePreset;

  const displayFonts = [
    'Bricolage Grotesque',
    'Outfit',
    'Archivo',
    'Plus Jakarta Sans',
    'Playfair Display',
  ];
  const displayFont =
    typeof body.displayFont === 'string' && displayFonts.includes(body.displayFont)
      ? (body.displayFont as SiteSettings['displayFont'])
      : prev.displayFont;

  const bodyFonts = ['Plus Jakarta Sans', 'Manrope', 'DM Sans'];
  const bodyFont =
    typeof body.bodyFont === 'string' && bodyFonts.includes(body.bodyFont)
      ? (body.bodyFont as SiteSettings['bodyFont'])
      : prev.bodyFont;

  const guideStepsRaw = Array.isArray(body.guideSteps)
    ? body.guideSteps
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 320))
        .slice(0, 8)
    : prev.guideSteps;

  const heroImageUrl =
    typeof body.heroImageUrl === 'string'
      ? body.heroImageUrl.trim() === ''
        ? ''
        : sanitizeSafeUrl(body.heroImageUrl, true)
      : prev.heroImageUrl;

  return {
    siteName: nonEmptyStr('siteName', 60, prev.siteName),
    navDiscoverLabel: nonEmptyStr('navDiscoverLabel', 24, prev.navDiscoverLabel),
    navFeaturedLabel: nonEmptyStr('navFeaturedLabel', 24, prev.navFeaturedLabel),
    navGamesLabel: nonEmptyStr('navGamesLabel', 24, prev.navGamesLabel),
    navToolsLabel: nonEmptyStr('navToolsLabel', 24, prev.navToolsLabel),
    guideButtonLabel: nonEmptyStr('guideButtonLabel', 28, prev.guideButtonLabel),

    promoBannerEnabled:
      typeof body.promoBannerEnabled === 'boolean'
        ? body.promoBannerEnabled
        : prev.promoBannerEnabled,
    promoBannerText: str('promoBannerText', 180, prev.promoBannerText),

    showHeroBanner:
      typeof body.showHeroBanner === 'boolean' ? body.showHeroBanner : prev.showHeroBanner,
    heroEyebrow: str('heroEyebrow', 40, prev.heroEyebrow),
    heroTitle: str('heroTitle', 160, prev.heroTitle),
    heroSubtitle: str('heroSubtitle', 360, prev.heroSubtitle),
    heroImageUrl,
    searchPlaceholder: nonEmptyStr('searchPlaceholder', 80, prev.searchPlaceholder),

    filterAllLabel: nonEmptyStr('filterAllLabel', 20, prev.filterAllLabel),
    filterGamesLabel: nonEmptyStr('filterGamesLabel', 20, prev.filterGamesLabel),
    filterToolsLabel: nonEmptyStr('filterToolsLabel', 20, prev.filterToolsLabel),
    installButtonLabel: nonEmptyStr('installButtonLabel', 24, prev.installButtonLabel),
    detailsButtonLabel: nonEmptyStr('detailsButtonLabel', 24, prev.detailsButtonLabel),

    showFeaturedSection:
      typeof body.showFeaturedSection === 'boolean'
        ? body.showFeaturedSection
        : prev.showFeaturedSection,
    featuredSectionTitle: nonEmptyStr('featuredSectionTitle', 80, prev.featuredSectionTitle),
    gamesSectionTitle: nonEmptyStr('gamesSectionTitle', 80, prev.gamesSectionTitle),
    toolsSectionTitle: nonEmptyStr('toolsSectionTitle', 80, prev.toolsSectionTitle),
    footerCopyrightText: str('footerCopyrightText', 180, prev.footerCopyrightText),
    footerText: str('footerText', 180, prev.footerText),

    guideAutoOpen:
      typeof body.guideAutoOpen === 'boolean' ? body.guideAutoOpen : prev.guideAutoOpen,
    guideTitle: nonEmptyStr('guideTitle', 120, prev.guideTitle),
    guideWarningText: nonEmptyStr('guideWarningText', 500, prev.guideWarningText),
    guideSteps: guideStepsRaw.length > 0 ? guideStepsRaw : prev.guideSteps,
    guideDismissLabel: nonEmptyStr('guideDismissLabel', 40, prev.guideDismissLabel),

    darkSurfacePreset,
    customBgColor: sanitizeHexColor(body.customBgColor, prev.customBgColor),
    customCardColor: sanitizeHexColor(body.customCardColor, prev.customCardColor),
    accentColor: sanitizeHexColor(body.accentColor, prev.accentColor),
    displayFont,
    bodyFont,
    gridColumns: body.gridColumns === 2 ? 2 : 3,
    cardDensity: body.cardDensity === 'compact' ? 'compact' : 'comfortable',
    cardRadius:
      body.cardRadius === 'sharp' || body.cardRadius === 'soft' ? body.cardRadius : 'rounded',
  };
}

function detectImageExtension(buffer: Buffer, mimeType: string): string | null {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  if (
    buffer.length >= 6 &&
    (buffer.subarray(0, 6).toString('ascii') === 'GIF87a' ||
      buffer.subarray(0, 6).toString('ascii') === 'GIF89a')
  ) {
    return 'gif';
  }
  if (mimeType === 'image/png') return null;
  return null;
}

async function startServer() {
  ensureDirs();
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // Public store data endpoint
  app.get('/api/store', (_req, res) => {
    const store = readStore();
    res.json({
      apps: store.apps,
      settings: store.settings,
    });
  });

  // Record install count increment endpoint
  app.post('/api/apps/:id/install', (req, res) => {
    const appId = req.params.id;
    const store = readStore();
    const appItem = store.apps.find((a) => a.id === appId);
    if (!appItem) {
      res.status(404).json({ error: 'App not found.' });
      return;
    }
    appItem.installCount = (typeof appItem.installCount === 'number' ? appItem.installCount : 0) + 1;
    writeStore(store);
    res.json({ success: true, installCount: appItem.installCount, apps: store.apps });
  });

  // Safe uploaded image serving with path traversal confinement
  app.get('/api/uploads/:filename', (req, res) => {
    const filename = path.basename(req.params.filename || '');
    if (!/^[a-zA-Z0-9_-]+\.(png|jpg|webp|gif)$/.test(filename)) {
      res.status(400).json({ error: 'Invalid file name.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    res.sendFile(resolved);
  });

  // Admin auth status
  app.get('/api/admin/status', (req, res) => {
    const store = readStore();
    const envCreds = getEnvAdminCredentials();
    const authHeader = req.headers.authorization;
    let authenticatedUsername: string | null = null;

    if (authHeader?.startsWith('Bearer ')) {
      const verified = verifySessionToken(authHeader.slice('Bearer '.length).trim());
      if (verified) {
        authenticatedUsername = verified.username;
      }
    }

    res.json({
      isConfigured: Boolean(envCreds || store.adminCredential),
      envOverrideActive: Boolean(envCreds),
      authenticated: Boolean(authenticatedUsername),
      username: authenticatedUsername,
    });
  });

  // One-time initial Admin Setup
  app.post('/api/admin/setup', (req, res) => {
    const store = readStore();
    const envCreds = getEnvAdminCredentials();
    if (envCreds || store.adminCredential) {
      res.status(409).json({ error: 'Admin credentials are already configured.' });
      return;
    }

    const username =
      typeof req.body?.username === 'string' ? req.body.username.trim().slice(0, 60) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (username.length < 2) {
      res.status(400).json({ error: 'Username must be at least 2 characters.' });
      return;
    }
    if (password.length < 4) {
      res.status(400).json({ error: 'Password must be at least 4 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);

    store.adminCredential = {
      username,
      salt,
      passwordHash,
      updatedAt: new Date().toISOString(),
    };
    writeStore(store);

    const token = signSessionToken(username);
    res.json({ token, username });
  });

  // Admin Login
  app.post('/api/admin/login', (req, res) => {
    const store = readStore();
    const envCreds = getEnvAdminCredentials();

    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    if (envCreds) {
      const userMatch = timingSafeStringEqual(username, envCreds.username);
      const passMatch = timingSafeStringEqual(password, envCreds.password);
      if (!userMatch || !passMatch) {
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
      }
      res.json({ token: signSessionToken(envCreds.username), username: envCreds.username });
      return;
    }

    if (!store.adminCredential) {
      res.status(400).json({ error: 'Admin credentials not yet initialized.' });
      return;
    }

    const userMatch = timingSafeStringEqual(username, store.adminCredential.username);
    const passMatch = verifyPasswordHash(
      password,
      store.adminCredential.salt,
      store.adminCredential.passwordHash
    );

    if (!userMatch || !passMatch) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    res.json({
      token: signSessionToken(store.adminCredential.username),
      username: store.adminCredential.username,
    });
  });

  // Change Admin Credentials
  app.put('/api/admin/credentials', requireAdminAuth, (req, res) => {
    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      res.status(400).json({
        error:
          'Credentials are currently locked to server environment variables (ADMIN_USERNAME / ADMIN_PASSWORD).',
      });
      return;
    }

    const store = readStore();
    if (!store.adminCredential) {
      res.status(400).json({ error: 'Admin credentials not initialized.' });
      return;
    }

    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newUsername =
      typeof req.body?.newUsername === 'string' ? req.body.newUsername.trim().slice(0, 60) : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    const validCurrent = verifyPasswordHash(
      currentPassword,
      store.adminCredential.salt,
      store.adminCredential.passwordHash
    );
    if (!validCurrent) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    if (newUsername.length < 2) {
      res.status(400).json({ error: 'New username must be at least 2 characters.' });
      return;
    }
    if (newPassword.length < 4) {
      res.status(400).json({ error: 'New password must be at least 4 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(newPassword, salt);

    store.adminCredential = {
      username: newUsername,
      salt,
      passwordHash,
      updatedAt: new Date().toISOString(),
    };
    writeStore(store);

    const token = signSessionToken(newUsername);
    res.json({ token, username: newUsername });
  });

  // Upload Image
  app.post('/api/admin/upload-image', requireAdminAuth, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(
      dataUrl
    );
    if (!match) {
      res.status(400).json({
        error: 'Please select a valid PNG, JPG, WEBP, or GIF image file.',
      });
      return;
    }

    const mimeType = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 3 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be smaller than 3 MB.' });
      return;
    }

    const ext = detectImageExtension(buffer, mimeType);
    if (!ext) {
      res.status(400).json({ error: 'Unsupported or corrupted image file.' });
      return;
    }

    const filename = `${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.json({ url: `/api/uploads/${filename}` });
  });

  // Create App
  app.post('/api/admin/apps', requireAdminAuth, (req, res) => {
    try {
      const sanitized = sanitizeAppInput((req.body || {}) as Record<string, unknown>);
      const store = readStore();
      const slug = sanitized.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40);
      const id = `${slug || 'app'}-${crypto.randomBytes(3).toString('hex')}`;
      const created: AppItem = { id, ...sanitized, installCount: 150 };
      store.apps = [created, ...store.apps];
      writeStore(store);
      res.status(201).json({ app: created, apps: store.apps });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid app payload.' });
    }
  });

  // Update App
  app.put('/api/admin/apps/:id', requireAdminAuth, (req, res) => {
    try {
      const appId = req.params.id;
      const store = readStore();
      const idx = store.apps.findIndex((item) => item.id === appId);
      if (idx === -1) {
        res.status(404).json({ error: 'App not found.' });
        return;
      }
      const existing = store.apps[idx];
      const sanitized = sanitizeAppInput((req.body || {}) as Record<string, unknown>);
      const updated: AppItem = {
        id: appId,
        ...sanitized,
        installCount: typeof existing.installCount === 'number' ? existing.installCount : 100,
      };
      store.apps[idx] = updated;
      writeStore(store);
      res.json({ app: updated, apps: store.apps });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid app payload.' });
    }
  });

  // Delete App
  app.delete('/api/admin/apps/:id', requireAdminAuth, (req, res) => {
    const appId = req.params.id;
    const store = readStore();
    const nextApps = store.apps.filter((item) => item.id !== appId);
    if (nextApps.length === store.apps.length) {
      res.status(404).json({ error: 'App not found.' });
      return;
    }
    store.apps = nextApps;
    writeStore(store);
    res.json({ apps: store.apps });
  });

  // Update Settings
  app.put('/api/admin/settings', requireAdminAuth, (req, res) => {
    const store = readStore();
    const nextSettings = sanitizeSettingsInput(
      (req.body || {}) as Record<string, unknown>,
      store.settings
    );
    store.settings = nextSettings;
    writeStore(store);
    res.json({ settings: store.settings });
  });

  // Reset Settings
  app.post('/api/admin/settings/reset', requireAdminAuth, (_req, res) => {
    const store = readStore();
    store.settings = DEFAULT_SITE_SETTINGS;
    writeStore(store);
    res.json({ settings: store.settings });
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
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Alozaf Store server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
