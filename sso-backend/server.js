require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const admin = require('firebase-admin');

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);
const BACKEND_URL = process.env.BACKEND_URL;                        // np. https://marcin-platform-sso.onrender.com
const COOKIE_DOMAIN = process.env.COOKIE_DOMAIN;                    // np. .marcin-platform.example (opcjonalnie)
const CORS_ORIGIN = process.env.CORS_ORIGIN;                        // lista originów z credentials: true
const PORTAL_PROJECT_ID = process.env.FIREBASE_PORTAL_PROJECT_ID;   // projekt Firebase, w którym portal loguje użytkowników przez Google
const SESSION_COOKIE = 'marcin_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 dni
const OWNER_EMAIL = process.env.OWNER_EMAIL || 'marcink0408@gmail.com';

// Rate limiting: max LOGIN_MAX_REQUESTS logins/verifications per LOGIN_WINDOW_MS per IP.
const LOGIN_MAX_REQUESTS = parseInt(process.env.LOGIN_MAX_REQUESTS || '10', 10);
const LOGIN_WINDOW_MS = parseInt(process.env.LOGIN_WINDOW_MS || '600000', 10); // 10 minut
const loginAttempts = new Map(); // ip -> { count, firstAttempt }
function rateLimit(ip) {
  const now = Date.now();
  let entry = loginAttempts.get(ip);
  if (!entry || now - entry.firstAttempt > LOGIN_WINDOW_MS) {
    entry = { count: 0, firstAttempt: now };
    loginAttempts.set(ip, entry);
  }
  entry.count++;
  return entry.count <= LOGIN_MAX_REQUESTS;
}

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

// Dedukowane poświadczenia dla SSO Monopoly GO – Karty (alternatywa dla mapy FIREBASE_SERVICE_ACCOUNTS).
// FIREBASE_SERVICE_ACCOUNT_MARCIN_DOM – weryfikacja Google ID tokena (projekt marcin-dom).
// FIREBASE_SERVICE_ACCOUNT_MONOPOLY_DB – wystawienie Custom Token (projekt monopoly-go-c374f).
const marcinDomSa = process.env.FIREBASE_SERVICE_ACCOUNT_MARCIN_DOM;
if (marcinDomSa) initAdminApp('marcin-dom', marcinDomSa);

const monopolyDbSa = process.env.FIREBASE_SERVICE_ACCOUNT_MONOPOLY_DB;
if (monopolyDbSa) initAdminApp('monopoly-go-c374f', monopolyDbSa);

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

// CSRF token (double-submit): ciasteczko marcin_csrf + nagłówek X-CSRF-Token dla stan-zmieniających endpointów.
const CSRF_COOKIE = 'marcin_csrf';
function makeCsrfToken() {
  return crypto.randomBytes(16).toString('hex');
}
function csrfProtection(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
  const cookieToken = req.cookies[CSRF_COOKIE] || '';
  const headerToken = req.headers['x-csrf-token'] || '';
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ error: 'Nieprawidłowy token CSRF.' });
  }
  next();
}

// Middleware musi być zarejestrowane PRZED trasami – w przeciwnym razie
// endpointy zdefiniowane wcześniej nie mają dostępu do req.cookies (cookie-parser)
// ani nagłówków CORS (cors), co powoduje błąd 500 na /api/session/csrf-token.
const corsOrigins = CORS_ORIGIN ? CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean) : [];
const corsOpts = {
  origin: corsOrigins.length ? corsOrigins : true,
  credentials: true,
};

app.use(cors(corsOpts));
app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));

// Strona główna backendu SSO MARCIN PLATFORM.
app.get('/', (req, res) => {
  return res.status(200).json({ name: 'MARCIN PLATFORM SSO Backend', status: 'running' });
});

// Healthcheck backendu SSO (brak danych konfiguracyjnych ani użytkowników w odpowiedzi).
app.get('/health', (req, res) => {
  return res.status(200).json({ status: 'ok' });
});

// Dostarcz token CSRF klientowi (bezpieczne, tylko-czytanie endpoint).
app.get('/api/session/csrf-token', (req, res) => {
  let token = req.cookies[CSRF_COOKIE];
  if (!token) {
    token = makeCsrfToken();
    res.cookie(CSRF_COOKIE, token, cookieOpts);
  }
  return res.json({ ok: true, csrfToken: token });
});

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
app.post('/api/session/login', csrfProtection, async (req, res) => {
  try {
    const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
    if (!rateLimit(clientIp)) {
      return res.status(429).json({ error: 'Za wiele prób logowania. Spróbuj ponownie później.' });
    }
    const portalAdmin = getPortalAdminApp();
    if (!portalAdmin) {
      console.warn('[SSO Backend] Login: brak skonfigurowanego Firebase Admin dla projektu portalu.');
      return res.status(503).json({ error: 'Backend nie jest skonfigurowany (brak certyfikatu usługi Firebase dla projektu portalu).' });
    }
    const { idToken } = req.body || {};
    if (!idToken) {
      console.warn('[SSO Backend] Login: brak idToken w ciele żądania.');
      return res.status(400).json({ error: 'Brak idToken.' });
    }
    const decoded = await portalAdmin.auth().verifyIdToken(idToken);
    // Tylko właściciel konta może korzystać z ekosystemu. Sprawdzenie e-mail i zweryfikowanego statusu.
    if (decoded.email !== OWNER_EMAIL) {
      console.warn('[SSO Backend] Login: odrzucono e-mail różny od właściciela:', decoded.email);
      return res.status(403).json({ error: 'Dostęp zabroniony. Aplikacja jest prywatna – tylko właściciel konta może się zalogować.' });
    }
    if (!decoded.email_verified) {
      console.warn('[SSO Backend] Login: e-mail nie zweryfikowany:', decoded.email);
      return res.status(403).json({ error: 'E-mail nie został zweryfikowany w koncie Google.' });
    }
    const sid = makeSession(decoded);
    res.cookie(SESSION_COOKIE, sid, cookieOpts);
    console.log('[SSO Backend] Login udany:', decoded.email, 'uid:', decoded.uid);
    return res.json({
      ok: true,
      user: { uid: decoded.uid, email: decoded.email, displayName: decoded.displayName },
    });
  } catch (e) {
    console.warn('[SSO Backend] Login nieudany:', e.code || e.name || 'błąd nieznany', '-', e.message);
    return res.status(401).json({ error: 'Nieprawidłowy lub wygasły token Firebase.' });
  }
});

// Zweryfikuj sesję (aplikacje wywołują przy wejściu, z ciasteczkiem, credentials: include).
app.get('/api/session/verify', (req, res) => {
  const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
  if (!rateLimit(clientIp)) {
    return res.status(429).json({ error: 'Za wiele żądań weryfikacji. Spróbuj ponownie później.' });
  }
  const sid = req.cookies[SESSION_COOKIE];
  const s = sid ? getSession(sid) : null;
  if (!s) {
    console.warn('[SSO Backend] Verify: brak aktywnej sesji (brak lub wygasłe ciasteczko marcin_session).');
    return res.status(401).json({ error: 'Brak aktywnej sesji.' });
  }
  console.log('[SSO Backend] Verify: sesja aktywna dla:', s.email);
  return res.json({ ok: true, user: { uid: s.uid, email: s.email, displayName: s.displayName } });
});

// Wystaw niestandardowy token Firebase Auth (custom token) dla użytkownika z aktywną sesją SSO.
// Aplikacja wywołuje signInWithCustomToken(token) we własnym projekcie Firebase, aby ustanowić
// lokalną sesję Auth i uzyskać dostęp do swojej bazy Realtime Database zgodnie z regułami.
app.post('/api/session/custom-token', csrfProtection, async (req, res) => {
  try {
    const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
    if (!rateLimit(clientIp)) {
      return res.status(429).json({ error: 'Za wiele żądań tokenu. Spróbuj ponownie później.' });
    }

    // Google ID Token pobieramy wyłącznie z nagłówka Authorization: Bearer <idToken>.
    // Nie ufamy polu idToken ani emailowi przesłanemu w ciele żądania przez frontend.
    const authHeader = req.headers.authorization || '';
    const idToken = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7)
      : null;
    const { projectId } = req.body || {};

    if (!idToken) {
      return res.status(401).json({ error: 'Brak Google ID tokena.' });
    }
    if (projectId !== 'monopoly-go-c374f') {
      return res.status(403).json({ error: 'Niedozwolony projekt docelowy.' });
    }

    const portalAdmin = getPortalAdminApp();
    const targetAdmin = getProjectAdminApp(projectId);
    if (!portalAdmin || !targetAdmin) {
      return res.status(500).json({ error: 'Backend SSO nie jest skonfigurowany (brak poświadczeń Admin SDK).' });
    }

    // Istniejący mechanizm sesji SSO (ciasteczko marcin_session ustawione przy /api/session/login).
    const sid = req.cookies[SESSION_COOKIE];
    const s = sid ? getSession(sid) : null;
    if (!s) {
      return res.status(401).json({ error: 'Brak aktywnej sesji SSO.' });
    }

    // 1. Weryfikacja Google ID tokena w projekcie marcin-dom (weryfikuje podpis i wystawcę).
    let decoded;
    try {
      decoded = await portalAdmin.auth().verifyIdToken(idToken);
    } catch (err) {
      console.error('[SSO Backend] Błąd weryfikacji ID tokena:', err.message);
      return res.status(401).json({ error: 'Nieprawidłowy Google ID token.' });
    }

    // 2. Weryfikacja tożsamości właściciela po stronie serwera.
    // Używamy wyłącznie zweryfikowanego tokena, nie danych z body requestu.
    if (decoded.email !== OWNER_EMAIL) {
      return res.status(403).json({ error: 'Adres e-mail nie należy do właściciela.' });
    }
    if (decoded.email_verified !== true) {
      return res.status(403).json({ error: 'Adres e-mail nie został zweryfikowany.' });
    }

    // 3. Wystawienie Custom Token z dedykowanym custom claimiem owner: true.
    const customToken = await targetAdmin.auth().createCustomToken(decoded.uid, {
      owner: true,
    });

    return res.json({
      ok: true,
      customToken,
      user: { uid: decoded.uid, email: decoded.email, displayName: decoded.displayName },
    });
  } catch (e) {
    console.error('[SSO Backend] Błąd wystawiania Custom Token:', e.message);
    return res.status(500).json({ error: 'Nie można wystawić tokenu.' });
  }
});

// Wyloguj (sesja tego originu).
app.post('/api/session/logout', csrfProtection, (req, res) => {
  const sid = req.cookies[SESSION_COOKIE];
  if (sid) sessions.delete(sid);
  res.clearCookie(SESSION_COOKIE, { path: '/', domain: COOKIE_DOMAIN, secure: true, sameSite: 'none' });
  return res.json({ ok: true });
});

// Globalne wylogowanie: unieważnia sesję SSO i odwołuje odświeżanie Firebase we WSZYSTKIE
// skonfigurowane projekty (portal `marcin-dom` oraz cele aplikacji, np. `monopoly-go-c374f`).
// revokeRefreshTokens nie unieważnia natychmiast wcześniej wydanych ID tokenów — ich kurze
// życie i weryfikacja sesji przez backend (/api/session/verify) stanowią dodatkowe zabezpieczenie.
app.post('/api/session/global-logout', csrfProtection, async (req, res) => {
  try {
    const sid = req.cookies[SESSION_COOKIE];
    let uid = null;
    if (sid) {
      const s = getSession(sid);
      if (s) uid = s.uid;
      sessions.delete(sid);
    }
    res.clearCookie(SESSION_COOKIE, { path: '/', domain: COOKIE_DOMAIN, secure: true, sameSite: 'none' });
    if (uid) {
      // Odwołaj odświeżanie tokenów w każdym skonfigurowanym projekcie Admin.
      for (const [projectId, adminApp] of adminApps.entries()) {
        try {
          await adminApp.auth().revokeRefreshTokens(uid);
          console.log('[SSO Backend] Odwołano odświeżanie tokenów w projekcie:', projectId, 'dla uid:', uid);
        } catch (e) {
          console.warn('[SSO Backend] revokeRefreshTokens w projekcie', projectId, ':', e.message);
        }
      }
    }
    return res.json({ ok: true, uid });
  } catch (e) {
    return res.status(500).json({ error: 'Błąd globalnego wylogowania.' });
  }
});

app.listen(PORT, () => {
  console.log(`[SSO Backend] nasłuchuje na porcie ${PORT}`);
});