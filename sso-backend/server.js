require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const admin = require('firebase-admin');

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);
const BACKEND_URL = process.env.BACKEND_URL;                        // np. https://sso.marcin-platform.example
const COOKIE_DOMAIN = process.env.COOKIE_DOMAIN;                    // np. .marcin-platform.example (opcjonalnie)
const CORS_ORIGIN = process.env.CORS_ORIGIN;                        // lista originów z credentials: true
const PORTAL_PROJECT_ID = process.env.FIREBASE_PORTAL_PROJECT_ID;   // projekt Firebase, w którym portal loguje użytkowników przez Google
const SESSION_COOKIE = 'marcin_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 dni

// Dozwolone projekty docelowe dla niestandardowych tokenów Firebase (klucz = projectId).
// Aplikacja wysyła projectId w zapytaniu /api/session/custom-token; backend wystawia token
// wyłącznie dla projektów z tej listy (ochrona przed wystawieniem tokenu dla obcego projektu).
const ALLOWED_CUSTOM_TOKEN_PROJECTS = (process.env.AUTHZ_CUSTOM_TOKEN_PROJECTS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

// Inicjalizacja Firebase Admin dla każdego skonfigurowanego projektu (poświadczenia z zmiennych środowiskowych, NIE z kodu).
// adminApps[projectId] -> AdminApp danego projektu.
// Używane do: verifyIdToken (projekt portalu) oraz createCustomToken (projekty docelowe aplikacji).
const adminApps = new Map();

function initAdminApp(projectId, saJson) {
  if (!saJson) return null;
  try {
    const sa = JSON.parse(saJson);
    const existing = admin.apps.find((a) => a.options.projectId === projectId);
    const adminApp = existing || admin.initializeApp(
      { credential: admin.credential.cert(sa), projectId: sa.project_id || projectId },
      'sso-' + projectId
    );
    adminApps.set(projectId, adminApp);
    console.log('[SSO Backend] Firebase Admin zainicjalizowany dla projektu:', projectId);
    return adminApp;
  } catch (e) {
    console.warn('[SSO Backend] Nie można zainicjalizować Firebase Admin dla projektu', projectId, ':', e.message);
    return null;
  }
}

// Pojedynczy klucz konta usługi (legacy) – traktowany jako projekt portalu, jeśli podany.
const legacySa = process.env.FIREBASE_SERVICE_ACCOUNT;
if (legacySa && PORTAL_PROJECT_ID) initAdminApp(PORTAL_PROJECT_ID, legacySa);

// Mapa projektów z zmiennych środowiskowych: FIREBASE_SERVICE_ACCOUNTS={"marcin-dom":"{...}","monopoly-go-c374f":"{...}"}
const servicesAccountsJson = process.env.FIREBASE_SERVICE_ACCOUNTS;
if (servicesAccountsJson) {
  try {
    const servicesAccounts = JSON.parse(servicesAccountsJson);
    for (const [projectId, saJson] of Object.entries(servicesAccounts)) {
      initAdminApp(projectId, saJson);
    }
  } catch (e) {
    console.warn('[SSO Backend] Nie można sparsować FIREBASE_SERVICE_ACCOUNTS:', e.message);
  }
}

// Projekt używany do weryfikacji tokenów ID z portalu (logowanie Google).
function getPortalAdminApp() {
  if (PORTAL_PROJECT_ID && adminApps.has(PORTAL_PROJECT_ID)) return adminApps.get(PORTAL_PROJECT_ID);
  return adminApps.size > 0 ? adminApps.values().next().value : null;
}

// Projekt używany do wystawienia niestandardowego tokenu dla danej aplikacji.
function getProjectAdminApp(projectId) {
  if (!projectId || !ALLOWED_CUSTOM_TOKEN_PROJECTS.includes(projectId)) return null;
  return adminApps.get(projectId) || null;
}

const configured = adminApps.size > 0;
console.log('[SSO Backend] zainstalowane projekty Admin:', [...adminApps.keys()].join(', ') || '(brak)');

// Sesje w pamięci (single instance procesu). Na produkcji zastąpić Redisem/bazą.
const sessions = new Map(); // sessionId -> { uid, email, displayName, issuedAt, expiresAt }

function makeSession(user) {
  const sid = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  sessions.set(sid, {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    issuedAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });
  return sid;
}

function getSession(sid) {
  const s = sessions.get(sid);
  if (!s || s.expiresAt < Date.now()) {
    sessions.delete(sid);
    return null;
  }
  return s;
}

function clearExpired() {
  const now = Date.now();
  for (const [sid, s] of sessions) {
    if (s.expiresAt < now) sessions.delete(sid);
  }
}
setInterval(clearExpired, 1000 * 60 * 10);

const cookieOpts = {
  httpOnly: true,
  secure: true,
  sameSite: 'none',
  path: '/',
  maxAge: SESSION_TTL_MS,
};
if (COOKIE_DOMAIN) cookieOpts.domain = COOKIE_DOMAIN;

const corsOrigins = CORS_ORIGIN ? CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean) : [];
const corsOpts = {
  origin: corsOrigins.length ? corsOrigins : true,
  credentials: true,
};

app.use(cors(corsOpts));
app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));

app.get('/api/session/health', (req, res) => {
  res.json({
    ok: true,
    configured,
    portalProjectId: PORTAL_PROJECT_ID,
    adminProjects: [...adminApps.keys()],
    backendUrl: BACKEND_URL,
  });
});

// Zaloguj: weryfikuje Firebase ID token (projekt portalu) i zakłada sesję (ciasteczko HttpOnly).
app.post('/api/session/login', async (req, res) => {
  try {
    const portalAdmin = getPortalAdminApp();
    if (!portalAdmin) {
      return res.status(503).json({ error: 'Backend nie jest skonfigurowany (brak certyfikatu usługi Firebase dla projektu portalu).' });
    }
    const { idToken } = req.body || {};
    if (!idToken) {
      return res.status(400).json({ error: 'Brak idToken.' });
    }
    const decoded = await portalAdmin.auth().verifyIdToken(idToken);
    const sid = makeSession(decoded);
    res.cookie(SESSION_COOKIE, sid, cookieOpts);
    return res.json({
      ok: true,
      user: { uid: decoded.uid, email: decoded.email, displayName: decoded.displayName },
    });
  } catch (e) {
    return res.status(401).json({ error: 'Nieprawidłowy lub wygasły token Firebase: ' + e.message });
  }
});

// Zweryfikuj sesję (aplikacje wywołują przy wejściu, z ciasteczkiem, credentials: include).
app.get('/api/session/verify', (req, res) => {
  const sid = req.cookies[SESSION_COOKIE];
  const s = sid ? getSession(sid) : null;
  if (!s) {
    return res.status(401).json({ error: 'Brak aktywnej sesji.' });
  }
  return res.json({ ok: true, user: { uid: s.uid, email: s.email, displayName: s.displayName } });
});

// Wystaw niestandardowy token Firebase Auth (custom token) dla użytkownika z aktywną sesją SSO.
// Aplikacja wywołuje signInWithCustomToken(token) we własnym projekcie Firebase, aby ustanowić
// lokalną sesję Auth i uzyskać dostęp do swojej bazy Realtime Database zgodnie z regułami.
app.post('/api/session/custom-token', async (req, res) => {
  try {
    const { projectId } = req.body || {};
    const targetAdmin = getProjectAdminApp(projectId);
    if (!targetAdmin) {
      return res.status(403).json({ error: 'Projekt docelowy nie jest dozwolony lub nie jest skonfigurowany w backendu.' });
    }
    const sid = req.cookies[SESSION_COOKIE];
    const s = sid ? getSession(sid) : null;
    if (!s) {
      return res.status(401).json({ error: 'Brak aktywnej sesji SSO.' });
    }
    const customToken = await targetAdmin.auth().createCustomToken(s.uid, {
      email: s.email,
      name: s.displayName,
    });
    return res.json({ ok: true, customToken, user: { uid: s.uid, email: s.email, displayName: s.displayName } });
  } catch (e) {
    return res.status(500).json({ error: 'Nie można wystawić tokenu: ' + e.message });
  }
});

// Wyloguj (sesja tego originu).
app.post('/api/session/logout', (req, res) => {
  const sid = req.cookies[SESSION_COOKIE];
  if (sid) sessions.delete(sid);
  res.clearCookie(SESSION_COOKIE, { path: '/', domain: COOKIE_DOMAIN, secure: true, sameSite: 'none' });
  return res.json({ ok: true });
});

// Globalne wylogowanie: unieważnia sesję SSO i odwołuje odświeżanie Firebase w projekcie portalu.
app.post('/api/session/global-logout', async (req, res) => {
  try {
    const sid = req.cookies[SESSION_COOKIE];
    let uid = null;
    if (sid) {
      const s = getSession(sid);
      if (s) uid = s.uid;
      sessions.delete(sid);
    }
    res.clearCookie(SESSION_COOKIE, { path: '/', domain: COOKIE_DOMAIN, secure: true, sameSite: 'none' });
    const portalAdmin = getPortalAdminApp();
    if (uid && portalAdmin) {
      try {
        await portalAdmin.auth().revokeRefreshTokens(uid);
      } catch (e) {
        console.warn('revokeRefreshTokens:', e.message);
      }
    }
    return res.json({ ok: true, uid });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

app.listen(PORT, () => {
  console.log(`[SSO Backend] nasłuchuje na porcie ${PORT}`);
});