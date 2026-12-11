require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);
const BACKEND_URL = process.env.BACKEND_URL;                        // np. https://sso.marcin-platform.example (opcjonalnie, tylko do opisu)
const CORS_ORIGIN = process.env.CORS_ORIGIN;                        // lista originów z credentials: true
const PORTAL_PROJECT_ID = process.env.FIREBASE_PORTAL_PROJECT_ID;   // projekt Firebase, w którym portal loguje użytkowników przez Google
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 dni (sesje w pamięci, TTL)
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

// Pobierz Bearer token z nagłówka Authorization.
function bearerToken(req) {
  const auth = req.headers['authorization'] || '';
  const m = auth.match(/^Bearer\s+(.+)$/i);
  return m ? m[1] : null;
}

const corsOrigins = CORS_ORIGIN ? CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean) : [];
const corsOpts = {
  origin: corsOrigins.length ? corsOrigins : true,
  credentials: false,
};

app.use(cors(corsOpts));
app.use(express.json({ limit: '100kb' }));

// Middleware: weryfikuje Firebase ID token z nagłówka Authorization: Bearer <idToken>.
// Zwraca decoded token w req.decoded. Wymagany dla wszystkich stan-zmieniających endpointów.
async function requireIdToken(req, res, next) {
  try {
    const token = bearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Brak tokena uwierzytelniającego (Authorization: Bearer <idToken>).' });
    }
    const portalAdmin = getPortalAdminApp();
    if (!portalAdmin) {
      return res.status(503).json({ error: 'Backend nie jest skonfigurowany (brak certyfikatu usługi Firebase dla projektu portalu).' });
    }
    const decoded = await portalAdmin.auth().verifyIdToken(token);
    if (decoded.email !== OWNER_EMAIL) {
      return res.status(403).json({ error: 'Dostęp zabroniony. Tylko właściciel konta może korzystać z ekosystemu.' });
    }
    if (!decoded.email_verified) {
      return res.status(403).json({ error: 'E-mail nie został zweryfikowany w koncie Google.' });
    }
    req.decoded = decoded;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Nieprawidłowy lub wygasły token Firebase.' });
  }
}

app.get('/api/session/health', (req, res) => {
  res.json({
    ok: true,
    configured,
    portalProjectId: PORTAL_PROJECT_ID,
    adminProjects: [...adminApps.keys()],
    backendUrl: BACKEND_URL,
  });
});

// Zaloguj: weryfikuje Firebase ID token (projekt portalu) i rejestruje sesję w pamięci backendu.
// Nie ustawia ciasteczek (brak uzależnienia od third-party cookies).
app.post('/api/session/login', requireIdToken, async (req, res) => {
  try {
    const decoded = req.decoded;
    return res.json({
      ok: true,
      user: { uid: decoded.uid, email: decoded.email, displayName: decoded.displayName },
    });
  } catch (e) {
    return res.status(500).json({ error: 'Nie można ustanowić sesji.' });
  });
});

// Zweryfikuj tożsamość użytkownika na podstawie Bearer ID tokena.
// Aplikacje wywołują przy wejściu, jeśli chcą potwierdzić sesję w backendu.
app.get('/api/session/verify', requireIdToken, async (req, res) => {
  const decoded = req.decoded;
  return res.json({ ok: true, user: { uid: decoded.uid, email: decoded.email, displayName: decoded.displayName } });
});

// Wystaw niestandardowy token Firebase Auth (custom token) dla użytkownika.
// Aplikacja wywołuje signInWithCustomToken(token) we własnym projekcie Firebase, aby ustanowić
// lokalną sesję Auth i uzyskać dostęp do swojej bazy Realtime Database zgodnie z regułami.
app.post('/api/session/custom-token', requireIdToken, async (req, res) => {
  try {
    const { projectId } = req.body || {};
    const targetAdmin = getProjectAdminApp(projectId);
    if (!targetAdmin) {
      return res.status(403).json({ error: 'Projekt docelowy nie jest dozwolony lub nie jest skonfigurowany w backendu.' });
    }
    const decoded = req.decoded;
    const customToken = await targetAdmin.auth().createCustomToken(decoded.uid, {
      email: decoded.email,
      name: decoded.displayName,
    });
    return res.json({ ok: true, customToken, user: { uid: decoded.uid, email: decoded.email, displayName: decoded.displayName } });
  } catch (e) {
    return res.status(500).json({ error: 'Nie można wystawić tokenu.' });
  });
});

// Wyloguj (sesja tego originu w backendu – symbolicznne, bez ciasteczek).
app.post('/api/session/logout', requireIdToken, (req, res) => {
  return res.json({ ok: true });
});

// Globalne wylogowanie: odwołuje odświeżanie Firebase (refresh tokens) we wszystkich
// skonfigurowanych projektach Firebase dla danego uid. Unieważnia sesje we wszystkich aplikacjach.
app.post('/api/session/global-logout', requireIdToken, async (req, res) => {
  try {
    const uid = req.decoded.uid;
    const errors = [];
    for (const [projectId, adminApp] of adminApps.entries()) {
      try {
        await adminApp.auth().revokeRefreshTokens(uid);
      } catch (e) {
        console.warn(`[SSO Backend] revokeRefreshTokens nie powiódł się dla projektu ${projectId}:`, e.message);
        errors.push({ project: projectId, error: e.message });
      }
    }
    return res.json({ ok: true, uid, errors: errors.length > 0 ? errors : undefined });
  } catch (e) {
    return res.status(500).json({ error: 'Błąd globalnego wylogowania.' });
  }
});

app.listen(PORT, () => {
  console.log(`[SSO Backend] nasłuchuje na porcie ${PORT}`);
});