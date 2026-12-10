require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const admin = require('firebase-admin');

const app = express();
const PORT = process.env.PORT || 3000;
const BACKEND_URL = process.env.BACKEND_URL;      // np. https://sso.marcin-platform.example
const COOKIE_DOMAIN = process.env.COOKIE_DOMAIN;  // np. .marcin-platform.example
const CORS_ORIGIN = process.env.CORS_ORIGIN;      // np. https://marcin-platform.example,https://notatnik-mamy.example
const SESSION_COOKIE = 'marcin_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 dni

// Inicjalizacja Firebase Admin (weryfikacja tokenów ID Firebase Auth).
let adminApp;
try {
  const saJson = process.env.FIREBASE_SERVICE_ACCOUNT; // JSON klucza konta usługi (zmienna środowiskowa, NIE w kodzie)
  if (saJson) {
    const sa = JSON.parse(saJson);
    adminApp = admin.initializeApp({
      credential: admin.credential.cert(sa),
      projectId: sa.project_id,
    });
  } else {
    adminApp = admin.initializeApp(); // poświadczenia z GOOGLE_APPLICATION_CREDENTIALS
  }
  console.log('[SSO Backend] Firebase Admin zainicjalizowany.');
} catch (e) {
  console.warn('[SSO Backend] Firebase Admin nie został zainicjalizowany (brak FIREBASE_SERVICE_ACCOUNT):', e.message);
}

// Sesje w pamięci (single instance). Na produkcji zastąpić Redisem/db.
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

const corsOrigins = CORS_ORIGIN ? CORS_ORIGIN.split(',').map(s => s.trim()).filter(Boolean) : [];
const corsOpts = {
  origin: corsOrigins.length ? corsOrigins : true,
  credentials: true,
};

app.use(cors(corsOpts));
app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));

app.get('/api/session/health', (req, res) => {
  res.json({ ok: true, admin: !!adminApp, backendUrl: BACKEND_URL });
});

// Zaloguj: weryfikuje Firebase ID token i zakłada sesję (ciasteczko HttpOnly).
app.post('/api/session/login', async (req, res) => {
  try {
    if (!adminApp) {
      return res.status(503).json({ error: 'Backend nie jest skonfigurowany (brak certyfikatu usługi Firebase).' });
    }
    const { idToken } = req.body || {};
    if (!idToken) {
      return res.status(400).json({ error: 'Brak idToken.' });
    }
    const decoded = await admin.auth().verifyIdToken(idToken);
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

// Zweryfikuj sesję (aplikacje wywołują przy wejściu).
app.get('/api/session/verify', (req, res) => {
  const sid = req.cookies[SESSION_COOKIE];
  const s = sid ? getSession(sid) : null;
  if (!s) {
    return res.status(401).json({ error: 'Brak aktywnej sesji.' });
  }
  return res.json({ ok: true, user: { uid: s.uid, email: s.email, displayName: s.displayName } });
});

// Wystaw niestandardowy token Firebase Auth (custom token) dla użytkownika z aktywną sesją SSO.
// Aplikacja wywołuje signInWithCustomToken(token), aby ustanowić lokalną sesję Firebase Auth
// na swoim originie bez ponownego wyświetlania okna logowania Google.
app.post('/api/session/custom-token', async (req, res) => {
  try {
    if (!adminApp) {
      return res.status(503).json({ error: 'Backend nie jest skonfigurowany (brak certyfikatu usługi Firebase).' });
    }
    const sid = req.cookies[SESSION_COOKIE];
    const s = sid ? getSession(sid) : null;
    if (!s) {
      return res.status(401).json({ error: 'Brak aktywnej sesji SSO.' });
    }
    const customToken = await admin.auth().createCustomToken(s.uid, {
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

// Globalne wylogowanie: unieważnia sesje użytkownika i odwołuje odświeżanie Firebase.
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
    if (uid && adminApp) {
      try {
        await admin.auth().revokeRefreshTokens(uid);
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