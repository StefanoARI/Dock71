import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SMTP_HOST = process.env.SMTP_HOST || '';
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const SMTP_FROM_EMAIL = process.env.SMTP_FROM_EMAIL || 'info@dock71birreria.it';
const SMTP_FROM_NAME = process.env.SMTP_FROM_NAME || 'Dock 71 Cantù';
const COMPANY_NOTIFICATION_EMAIL = process.env.COMPANY_NOTIFICATION_EMAIL || 'info@dock71birreria.it';

const ADMIN_USER = (process.env.ADMIN_USER || '').trim().toLowerCase();
const ADMIN_PASS = process.env.ADMIN_PASS || '';
const ADMIN_TOTP_SECRET = (process.env.ADMIN_TOTP_SECRET || '').trim();
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const META_PIXEL_ID = (process.env.META_PIXEL_ID || '1091351930345742').trim();
const META_CAPI_TOKEN = (process.env.META_CAPI_TOKEN || '').trim();
const META_CAPI_TEST_EVENT_CODE = (process.env.META_CAPI_TEST_EVENT_CODE || '').trim();

function metaSha256Norm(val: string): string {
  const clean = val.trim().toLowerCase();
  return clean ? crypto.createHash('sha256').update(clean).digest('hex') : '';
}

function metaNormalizePhoneHash(phone: string): string {
  let digits = phone.replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length >= 9 && digits.length <= 11 && !digits.startsWith('39')) {
    digits = `39${digits}`;
  }
  return digits.length >= 8 ? crypto.createHash('sha256').update(digits).digest('hex') : '';
}

async function sendMetaCapiEvent(params: {
  eventName: string;
  eventId: string;
  eventSourceUrl?: string;
  clientIp?: string;
  userAgent?: string;
  fbp?: string;
  fbc?: string;
  email?: string;
  phone?: string;
  name?: string;
  customData?: Record<string, string | number>;
}): Promise<{ sent: boolean; eventId: string }> {
  const eventId = (params.eventId || `srv_${crypto.randomBytes(8).toString('hex')}`).slice(0, 128);
  if (!META_PIXEL_ID || !META_CAPI_TOKEN) {
    return { sent: false, eventId };
  }

  const userData: Record<string, unknown> = {};
  if (params.clientIp && params.clientIp !== '0.0.0.0') {
    userData.client_ip_address = params.clientIp;
  }
  if (params.userAgent) {
    userData.client_user_agent = params.userAgent.slice(0, 500);
  }
  if (params.fbp && /^[a-zA-Z0-9._\-]{1,200}$/.test(params.fbp)) {
    userData.fbp = params.fbp;
  }
  if (params.fbc && /^[a-zA-Z0-9._\-]{1,200}$/.test(params.fbc)) {
    userData.fbc = params.fbc;
  }
  if (params.email) {
    const em = metaSha256Norm(params.email);
    if (em) userData.em = [em];
  }
  if (params.phone) {
    const ph = metaNormalizePhoneHash(params.phone);
    if (ph) userData.ph = [ph];
  }
  if (params.name) {
    const parts = params.name.trim().replace(/\s+/g, ' ').split(' ');
    const fn = metaSha256Norm(parts[0] || '');
    const ln = metaSha256Norm(parts.slice(1).join(' '));
    if (fn) userData.fn = [fn];
    if (ln) userData.ln = [ln];
  }

  const eventPayload: Record<string, unknown> = {
    event_name: params.eventName,
    event_time: Math.floor(Date.now() / 1000),
    event_id: eventId,
    action_source: 'website',
    event_source_url: (params.eventSourceUrl || 'https://www.dock71birreria.it/').slice(0, 1000),
    user_data: userData,
  };
  if (params.customData && Object.keys(params.customData).length > 0) {
    eventPayload.custom_data = params.customData;
  }

  const payload: Record<string, unknown> = { data: [eventPayload] };
  if (META_CAPI_TEST_EVENT_CODE) {
    payload.test_event_code = META_CAPI_TEST_EVENT_CODE;
  }

  try {
    const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(META_PIXEL_ID)}/events?access_token=${encodeURIComponent(META_CAPI_TOKEN)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000),
    });
    return { sent: res.ok, eventId };
  } catch {
    return { sent: false, eventId };
  }
}

const memoryBookings: Array<Record<string, unknown>> = [];
const memoryContacts: Array<Record<string, unknown>> = [];
const memoryConsents: Array<Record<string, unknown>> = [];

interface NodeSessionData {
  id: string;
  csrfToken: string;
  twoFaPendingUser?: string;
  twoFaStep?: boolean;
  adminLoggedIn?: boolean;
  adminUser?: string;
  lastActivity: number;
  lastTotpSlice?: number;
}

const nodeSessions = new Map<string, NodeSessionData>();
const rateLimitBuckets = new Map<string, number[]>();

const PHP_ENDPOINTS = [
  'https://www.dock71birreria.it/produzione_cpanel/backend/process-form.php',
  'https://www.dock71birreria.it/backend/process-form.php',
];

function getClientIp(req: express.Request): string {
  const raw = req.socket.remoteAddress || '127.0.0.1';
  return raw.replace(/^::ffff:/, '');
}

function checkRateLimit(bucket: string, maxAttempts: number, windowMs: number): boolean {
  const now = Date.now();
  const prev = (rateLimitBuckets.get(bucket) || []).filter((ts) => now - ts < windowMs);
  if (prev.length >= maxAttempts) {
    rateLimitBuckets.set(bucket, prev);
    return false;
  }
  prev.push(now);
  rateLimitBuckets.set(bucket, prev);
  return true;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

function signSessionId(sid: string): string {
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(sid).digest('hex');
  return `${sid}.${sig}`;
}

function verifySignedSessionId(cookieVal: string | undefined): string | null {
  if (!cookieVal) return null;
  const parts = cookieVal.split('.');
  if (parts.length !== 2) return null;
  const [sid, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(sid).digest('hex');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  return sid;
}

function getOrCreateSession(req: express.Request, res: express.Response): NodeSessionData {
  const cookies = parseCookies(req.headers.cookie);
  const verifiedSid = verifySignedSessionId(cookies['dock71_node_sid']);
  const now = Date.now();

  if (verifiedSid && nodeSessions.has(verifiedSid)) {
    const sess = nodeSessions.get(verifiedSid)!;
    if (sess.adminLoggedIn && now - sess.lastActivity > 30 * 60 * 1000) {
      nodeSessions.delete(verifiedSid);
    } else {
      sess.lastActivity = now;
      return sess;
    }
  }

  const sid = crypto.randomBytes(24).toString('hex');
  const fresh: NodeSessionData = {
    id: sid,
    csrfToken: crypto.randomBytes(32).toString('hex'),
    lastActivity: now,
  };
  nodeSessions.set(sid, fresh);

  const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.setHeader(
    'Set-Cookie',
    `dock71_node_sid=${encodeURIComponent(signSessionId(sid))}; Path=/; HttpOnly; SameSite=Lax${isSecure ? '; Secure' : ''}`
  );
  return fresh;
}

function verifyCsrf(sess: NodeSessionData, req: express.Request, bodyCsrf?: unknown): boolean {
  const provided =
    (typeof req.headers['x-csrf-token'] === 'string' ? req.headers['x-csrf-token'] : undefined) ||
    (typeof bodyCsrf === 'string' ? bodyCsrf : undefined);
  if (!provided) return false;
  const a = Buffer.from(sess.csrfToken, 'utf8');
  const b = Buffer.from(provided.trim(), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function decodeBase32(secret: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const ch of clean) {
    const idx = alphabet.indexOf(ch);
    if (idx === -1) return Buffer.alloc(0);
    bits += idx.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

function verifyTotp(secret: string, code: string, sess: NodeSessionData): boolean {
  const cleanCode = code.trim();
  if (!/^[0-9]{6}$/.test(cleanCode)) return false;
  const key = decodeBase32(secret);
  if (key.length < 10) return false;

  const currentSlice = Math.floor(Date.now() / 30000);
  const lastUsed = sess.lastTotpSlice || 0;

  for (let offset = -1; offset <= 1; offset++) {
    const slice = currentSlice + offset;
    if (slice <= lastUsed) continue;
    const buf = Buffer.alloc(8);
    buf.writeUInt32BE(0, 0);
    buf.writeUInt32BE(slice, 4);
    const hmac = crypto.createHmac('sha1', key).update(buf).digest();
    const pos = hmac[hmac.length - 1] & 0x0f;
    const bin =
      ((hmac[pos] & 0x7f) << 24) |
      ((hmac[pos + 1] & 0xff) << 16) |
      ((hmac[pos + 2] & 0xff) << 8) |
      (hmac[pos + 3] & 0xff);
    const expected = String(bin % 1000000).padStart(6, '0');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(cleanCode, 'utf8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      sess.lastTotpSlice = slice;
      return true;
    }
  }
  return false;
}

function stripCrlf(value: unknown): string {
  return String(value ?? '').replace(/[\r\n\0]+/g, ' ').trim();
}

function sanitizeRecipientEmail(raw: unknown): string {
  const email = stripCrlf(raw);
  const lower = email.toLowerCase();
  if (!email || !email.includes('@') || ['info@dock71.it', 'info@dock71birreria.it'].includes(lower) || lower.endsWith('@dock71.it')) {
    return '';
  }
  return email;
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildDock71EmailHtml(
  badgeText: string,
  badgeColor: string,
  headline: string,
  customerName: string,
  bodyHtml: string,
  details: Record<string, string | number | undefined> = {}
): string {
  const safeBadgeColor = /^#[0-9a-fA-F]{3,8}$/.test(badgeColor) ? badgeColor : '#7B2039';
  const rowsHtml = Object.entries(details)
    .filter(([, val]) => val !== undefined && val !== '')
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #E8E2D4;font-size:12px;color:#7A7265;font-weight:bold;text-transform:uppercase;">${escapeHtml(label)}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #E8E2D4;font-size:13px;color:#1D1C13;font-weight:bold;text-align:right;">${escapeHtml(String(val))}</td>
        </tr>`
    )
    .join('');

  const detailsTable = rowsHtml
    ? `<table width="100%" cellpadding="0" cellspacing="0" style="background:#FAF7F2;border:1px solid #E8E2D4;border-radius:10px;margin:18px 0;overflow:hidden;">${rowsHtml}</table>`
    : '';

  return `<!DOCTYPE html>
<html lang="it">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:24px;background-color:#FAF7F2;font-family:Arial,Helvetica,sans-serif;color:#1D1C13;">
  <div style="max-width:600px;margin:0 auto;background-color:#FFF9EB;border:3px solid #7B2039;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(29,28,19,0.12);">
    <div style="background-color:#7B2039;padding:22px 24px;text-align:center;border-bottom:4px solid #E0A93B;">
      <div style="display:inline-block;padding:5px 14px;background-color:${safeBadgeColor};color:#FFFFFF;border-radius:20px;font-size:11px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;margin-bottom:8px;">
        ${escapeHtml(badgeText)}
      </div>
      <h1 style="margin:0;color:#FFF9EB;font-size:22px;text-transform:uppercase;letter-spacing:0.5px;">DOCK 71 • BIRRERIA &amp; PUB INDUSTRIAL</h1>
      <p style="margin:4px 0 0;color:#E0A93B;font-size:12px;font-weight:bold;">Via Milano 71, 22063 Cantù (CO) • Griglia, Malto e Farina</p>
    </div>
    <div style="padding:26px 24px;">
      <h2 style="margin-top:0;color:#7B2039;font-size:19px;">${escapeHtml(headline)}</h2>
      <p style="font-size:14px;line-height:1.6;color:#1D1C13;">Ciao <strong>${escapeHtml(customerName || 'Cliente')}</strong>,</p>
      <div style="font-size:14px;line-height:1.6;color:#554245;">${bodyHtml}</div>
      ${detailsTable}
      <p style="font-size:12px;color:#7A7265;margin-top:22px;line-height:1.5;">Per qualsiasi necessità puoi contattarci telefonicamente al <strong>031 4487120</strong> oppure rispondere direttamente a questa email (<a href="mailto:info@dock71birreria.it" style="color:#7B2039;font-weight:bold;">info@dock71birreria.it</a>).</p>
    </div>
    <div style="background-color:#F3EDDF;padding:14px 24px;text-align:center;border-top:1px solid #E8E2D4;font-size:11px;color:#7A7265;">
      © ${new Date().getFullYear()} Dock 71 Cantù • Via Milano 71, 22063 Cantù (CO)
    </div>
  </div>
</body>
</html>`;
}

async function sendDirectNodemailer(
  toEmail: string,
  toName: string,
  subject: string,
  html: string,
  replyTo?: string
): Promise<{ sent: boolean; error?: string }> {
  const cleanTo = stripCrlf(toEmail);
  const cleanName = stripCrlf(toName);
  const cleanSubject = stripCrlf(subject);
  const cleanReplyTo = stripCrlf(replyTo || '');

  if (!cleanTo || !cleanTo.includes('@')) {
    return { sent: false, error: 'Email destinatario non valida' };
  }
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return { sent: false, error: 'SMTP non configurato' };
  }

  const isLoopback = SMTP_HOST === 'localhost' || SMTP_HOST === '127.0.0.1';
  const attempts = [
    { port: 465, secure: true },
    { port: 587, secure: false },
  ];

  for (const cfg of attempts) {
    try {
      const transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: cfg.port,
        secure: cfg.secure,
        family: 4,
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS,
        },
        tls: {
          servername: SMTP_HOST,
          rejectUnauthorized: !isLoopback,
        },
        connectionTimeout: 6000,
        greetingTimeout: 6000,
        socketTimeout: 8000,
      } as Parameters<typeof nodemailer.createTransport>[0]);

      await transporter.sendMail({
        from: `"${SMTP_FROM_NAME}" <${SMTP_FROM_EMAIL}>`,
        to: cleanName ? `"${cleanName}" <${cleanTo}>` : cleanTo,
        replyTo: cleanReplyTo && cleanReplyTo.includes('@') ? cleanReplyTo : SMTP_FROM_EMAIL,
        subject: cleanSubject,
        html,
      });

      return { sent: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[Dock71 SMTP Error ${SMTP_HOST}:${cfg.port}]`, msg);
    }
  }

  return { sent: false, error: 'Invio email SMTP non riuscito' };
}

async function relayPublicFormToLivePhp(
  queryOrBody: Record<string, unknown>
): Promise<Record<string, unknown> | null> {
  for (const baseUrl of PHP_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 55000);
      const res = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ ...queryOrBody, ajax: '1' }),
        signal: controller.signal,
      });

      clearTimeout(timer);
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
        if (data && typeof data === 'object' && 'success' in data) {
          return data;
        }
      }
    } catch {
      // Prova endpoint PHP successivo
    }
  }
  return null;
}

function handleAdminAuthGet(req: express.Request, res: express.Response) {
  const sess = getOrCreateSession(req, res);
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    success: true,
    authenticated: Boolean(sess.adminLoggedIn),
    step: sess.adminLoggedIn ? 'logged_in' : sess.twoFaStep ? 'totp' : 'credentials',
    user: sess.adminLoggedIn ? sess.adminUser || null : null,
    csrf_token: sess.csrfToken,
  });
}

function handleAdminAuthPost(req: express.Request, res: express.Response) {
  const sess = getOrCreateSession(req, res);
  res.setHeader('Cache-Control', 'no-store');
  const body = (req.body || {}) as Record<string, unknown>;
  const action = String(body.action || '');
  const ip = getClientIp(req);

  if (!verifyCsrf(sess, req, body.csrf_token)) {
    res.status(403).json({ success: false, error: 'Token CSRF non valido.' });
    return;
  }

  if (action === 'login') {
    if (!checkRateLimit(`node_login_${ip}`, 5, 15 * 60 * 1000)) {
      res.status(429).json({ success: false, error: 'Troppi tentativi falliti. Riprova tra 15 minuti.' });
      return;
    }

    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!ADMIN_USER || !ADMIN_PASS || !ADMIN_TOTP_SECRET) {
      res.status(503).json({
        success: false,
        error: 'Credenziali admin non configurate nelle variabili ambiente del server (ADMIN_USER, ADMIN_PASS, ADMIN_TOTP_SECRET).',
      });
      return;
    }

    const userMatch =
      username.length === ADMIN_USER.length &&
      crypto.timingSafeEqual(Buffer.from(username), Buffer.from(ADMIN_USER));
    const passHashA = crypto.createHash('sha256').update(password).digest();
    const passHashB = crypto.createHash('sha256').update(ADMIN_PASS).digest();
    const passMatch = crypto.timingSafeEqual(passHashA, passHashB);

    if (!userMatch || !passMatch) {
      res.status(401).json({ success: false, error: 'Credenziali non valide.' });
      return;
    }

    sess.twoFaStep = true;
    sess.twoFaPendingUser = username;
    sess.adminLoggedIn = false;
    res.json({ success: true, step: 'totp', csrf_token: sess.csrfToken });
    return;
  }

  if (action === 'verify_totp') {
    if (!checkRateLimit(`node_totp_${ip}`, 6, 15 * 60 * 1000)) {
      res.status(429).json({ success: false, error: 'Troppi tentativi TOTP errati. Riprova tra 15 minuti.' });
      return;
    }

    if (!sess.twoFaStep || !sess.twoFaPendingUser || !ADMIN_TOTP_SECRET) {
      res.status(401).json({ success: false, error: 'Sessione 2FA non valida.' });
      return;
    }

    const code = String(body.totp_code || '');
    if (!verifyTotp(ADMIN_TOTP_SECRET, code, sess)) {
      res.status(401).json({ success: false, error: 'Codice TOTP 2FA non valido o scaduto.' });
      return;
    }

    sess.adminLoggedIn = true;
    sess.adminUser = sess.twoFaPendingUser;
    sess.twoFaStep = false;
    sess.twoFaPendingUser = undefined;
    sess.csrfToken = crypto.randomBytes(32).toString('hex');

    res.json({
      success: true,
      authenticated: true,
      step: 'logged_in',
      user: sess.adminUser,
      csrf_token: sess.csrfToken,
    });
    return;
  }

  if (action === 'logout') {
    nodeSessions.delete(sess.id);
    const fresh = getOrCreateSession(req, res);
    res.json({
      success: true,
      authenticated: false,
      step: 'credentials',
      csrf_token: fresh.csrfToken,
    });
    return;
  }

  res.status(400).json({ success: false, error: 'Azione non supportata.' });
}

async function handleCrmGet(req: express.Request, res: express.Response) {
  const sess = getOrCreateSession(req, res);
  if (!sess.adminLoggedIn) {
    res.status(401).json({ success: false, error: 'Autenticazione amministratore richiesta.' });
    return;
  }

  res.json({
    success: true,
    bookings: memoryBookings,
    contacts: memoryContacts,
    consents: memoryConsents,
  });
}

async function handleCrmPost(req: express.Request, res: express.Response) {
  const sess = getOrCreateSession(req, res);
  const body = (req.body || {}) as Record<string, unknown>;
  const action = String(body.action || 'booking');
  const ip = getClientIp(req);

  const adminActions = new Set([
    'list_crm_data',
    'update_booking_status',
    'reply_contact',
    'delete_records',
    'test_smtp',
  ]);

  if (adminActions.has(action)) {
    if (!sess.adminLoggedIn) {
      res.status(401).json({ success: false, error: 'Autenticazione amministratore richiesta.' });
      return;
    }
    if (!verifyCsrf(sess, req, body.csrf_token)) {
      res.status(403).json({ success: false, error: 'Token CSRF non valido.' });
      return;
    }
  } else {
    if (!checkRateLimit(`node_public_${ip}`, 10, 10 * 60 * 1000)) {
      res.status(429).json({ success: false, error: 'Troppe richieste inviate. Riprova tra qualche minuto.' });
      return;
    }
  }

  const cleanEmail = sanitizeRecipientEmail(body.email);
  const sanitizedBody = 'email' in body ? { ...body, email: cleanEmail } : body;

  if (action === 'booking' || action === 'contact') {
    const phpResult = await relayPublicFormToLivePhp(sanitizedBody);
    if (phpResult) {
      const phpAdminSent = Boolean(phpResult.admin_mail_sent);
      const phpClientSent = Boolean(phpResult.client_mail_sent);
      if (phpAdminSent && (!cleanEmail || phpClientSent)) {
        res.json({ ...phpResult, via: 'php_relay' });
        return;
      }
    }
  }

  if (action === 'booking') {
    const name = stripCrlf(body.name || 'Cliente').slice(0, 120);
    const email = cleanEmail.slice(0, 160);
    const phone = stripCrlf(body.phone || '').slice(0, 40);
    const date = stripCrlf(body.booking_date || body.date || '').slice(0, 20);
    const mealPeriod = stripCrlf(body.meal_period || body.mealPeriod || '').slice(0, 40);
    const timeSlot = stripCrlf(body.time_slot || '20:30').slice(0, 20);
    const guests = Math.max(1, Math.min(60, Number(body.guests || 2)));
    const area = stripCrlf(body.area || body.room_area || 'Tavolo Standard').slice(0, 80);
    const notes = String(body.notes || '').trim().slice(0, 1500);
    const bookingCode = stripCrlf(body.booking_code || `DK71-${crypto.randomInt(1000, 9999)}`).slice(0, 24);

    memoryBookings.unshift({
      id: Date.now(),
      booking_code: bookingCode,
      booking_date: date,
      meal_period: mealPeriod || undefined,
      time_slot: timeSlot,
      name,
      email,
      phone,
      guests,
      room_area: area,
      notes,
      status: 'In Attesa',
      created_at: new Date().toISOString(),
    });

    const clientRes = email
      ? await sendDirectNodemailer(
          email,
          name,
          `Dock 71 Cantù - Riepilogo Richiesta Prenotazione #${bookingCode}`,
          buildDock71EmailHtml(
            'RICHIESTA PRENOTAZIONE RICEVUTA',
            '#E0A93B',
            `Riepilogo Richiesta Tavolo #${bookingCode}`,
            name,
            `<p>Grazie per aver scelto <strong>Dock 71 Cantù</strong>! Abbiamo ricevuto la tua richiesta di prenotazione tavolo.</p>
             <p>La tua prenotazione è attualmente <strong>IN ATTESA DI CONFERMA</strong> da parte del nostro staff: riceverai a breve una seconda email di conferma definitiva.</p>`,
            {
              'Codice Prenotazione': `#${bookingCode}`,
              ...(mealPeriod ? { 'Servizio / Fascia': mealPeriod } : {}),
              'Data e Orario': `${date} • Ore ${timeSlot}`,
              'Numero Ospiti': `${guests} ${guests === 1 ? 'Persona' : 'Persone'}`,
              'Recapito Telefonico': phone,
              'Note / Richieste': notes || 'Nessuna nota particolare',
            }
          )
        )
      : { sent: false };

    const adminSubjectSuffix = mealPeriod ? ` • ${mealPeriod}` : '';
    const adminRes = await sendDirectNodemailer(
      COMPANY_NOTIFICATION_EMAIL,
      'Dock 71 Prenotazioni',
      `Nuova Prenotazione [#${bookingCode}] - ${name} (${guests} pax - ${date} ${timeSlot}${adminSubjectSuffix})`,
      buildDock71EmailHtml(
        'NUOVA PRENOTAZIONE TAVOLO',
        '#7B2039',
        `Nuova Richiesta Tavolo #${bookingCode} (${guests} pax)`,
        'Staff Dock 71',
        `<p>È arrivata una nuova richiesta di prenotazione tavolo dal sito web. Accedi al Gestionale CRM per <strong>Confermare</strong> o <strong>Rifiutare</strong> la richiesta con un clic.</p>`,
        {
          'Codice Prenotazione': `#${bookingCode}`,
          Cliente: name,
          'Telefono / WhatsApp': phone,
          'Email Cliente': email || 'Non indicata',
          'Servizio / Fascia': mealPeriod || 'Non specificata',
          'Data e Orario': `${date} • Ore ${timeSlot}`,
          Coperti: `${guests} pax`,
          'Zona / Sala': area,
          'Note Cliente': notes || '-',
        }
      ),
      email || COMPANY_NOTIFICATION_EMAIL
    );

    const metaEventId = String(body.meta_event_id || `lead_bk_${bookingCode}`).replace(/[^a-zA-Z0-9_\-.]/g, '');
    const capiRes = await sendMetaCapiEvent({
      eventName: 'Lead',
      eventId: metaEventId,
      eventSourceUrl: String(body.event_source_url || 'https://www.dock71birreria.it/prenota'),
      clientIp: ip,
      userAgent: String(req.headers['user-agent'] || ''),
      fbp: String(body.meta_fbp || ''),
      fbc: String(body.meta_fbc || ''),
      email,
      phone,
      name,
      customData: {
        content_name: 'Prenotazione Tavolo',
        content_category: 'booking',
        booking_code: bookingCode,
        num_guests: guests,
        status: 'submitted',
      },
    });

    res.json({
      success: true,
      booking_code: bookingCode,
      client_mail_sent: clientRes.sent,
      admin_mail_sent: adminRes.sent,
      meta_capi: { sent: capiRes.sent, event_id: capiRes.eventId },
    });
    return;
  }

  if (action === 'contact') {
    const name = stripCrlf(body.name || 'Cliente').slice(0, 120);
    const email = cleanEmail.slice(0, 160);
    const phone = stripCrlf(body.phone || '').slice(0, 40);
    const subject = stripCrlf(body.subject || 'Richiesta Contatto Dock 71').slice(0, 160);
    const message = String(body.message || '').trim().slice(0, 3000);

    memoryContacts.unshift({
      id: Date.now(),
      name,
      email,
      phone,
      subject,
      message,
      status: 'Nuovo',
      created_at: new Date().toISOString(),
    });

    const clientRes = email
      ? await sendDirectNodemailer(
          email,
          name,
          'Dock 71 Cantù - Riepilogo del tuo messaggio',
          buildDock71EmailHtml(
            'MESSAGGIO RICEVUTO',
            '#336859',
            'Abbiamo ricevuto la tua richiesta!',
            name,
            `<p>Grazie per aver contattato <strong>Dock 71 Cantù</strong>. Il nostro staff ha preso in carico il tuo messaggio e ti risponderà al più presto.</p>
             <div style="padding:14px;background:#FFFFFF;border:1px solid #E8E2D4;border-radius:8px;margin-top:12px;font-style:italic;">"${escapeHtml(message).replace(/\n/g, '<br>')}"</div>`,
            {
              Oggetto: subject,
              Telefono: phone || '-',
              Email: email,
            }
          )
        )
      : { sent: false };

    const adminRes = await sendDirectNodemailer(
      COMPANY_NOTIFICATION_EMAIL,
      'Dock 71 Admin',
      `Nuovo Messaggio da ${name} - Dock 71 Cantù`,
      buildDock71EmailHtml(
        'NUOVO MESSAGGIO DAL SITO',
        '#7B2039',
        `Nuova richiesta contatto da ${name}`,
        'Staff Dock 71',
        `<p>È stato appena inviato un nuovo messaggio dal modulo contatti del sito web:</p>
         <div style="padding:14px;background:#FFFFFF;border:1px solid #E8E2D4;border-radius:8px;margin-top:12px;">${escapeHtml(message).replace(/\n/g, '<br>')}</div>`,
        {
          'Nome Cliente': name,
          Email: email || '-',
          Telefono: phone || '-',
          Oggetto: subject,
        }
      ),
      email || COMPANY_NOTIFICATION_EMAIL
    );

    const metaEventId = String(body.meta_event_id || `lead_ct_${Date.now()}`).replace(/[^a-zA-Z0-9_\-.]/g, '');
    const capiRes = await sendMetaCapiEvent({
      eventName: 'Lead',
      eventId: metaEventId,
      eventSourceUrl: String(body.event_source_url || 'https://www.dock71birreria.it/contatti'),
      clientIp: ip,
      userAgent: String(req.headers['user-agent'] || ''),
      fbp: String(body.meta_fbp || ''),
      fbc: String(body.meta_fbc || ''),
      email,
      phone,
      name,
      customData: {
        content_name: subject || 'Richiesta Contatto',
        content_category: 'contact',
        status: 'submitted',
      },
    });

    res.json({
      success: true,
      client_mail_sent: clientRes.sent,
      admin_mail_sent: adminRes.sent,
      meta_capi: { sent: capiRes.sent, event_id: capiRes.eventId },
    });
    return;
  }

  if (action === 'update_booking_status') {
    const newStatus = String(body.new_status || 'Confermato');
    const bookingCode = stripCrlf(body.booking_code || '').slice(0, 30);
    const customerName = stripCrlf(body.name || 'Cliente').slice(0, 120);
    const customerEmail = sanitizeRecipientEmail(body.email);
    const bookingDate = stripCrlf(body.date || body.booking_date || '').slice(0, 20);
    const mealPeriod = stripCrlf(body.meal_period || body.mealPeriod || '').slice(0, 40);
    const timeSlot = stripCrlf(body.time_slot || '').slice(0, 20);
    const guests = Math.max(1, Math.min(60, Number(body.guests || 2)));
    const rejectionReason = String(body.rejection_reason || '').trim().slice(0, 1000);

    let sendRes: { sent: boolean; error?: string } = { sent: false };
    if (customerEmail) {
      if (newStatus === 'Confermato' || newStatus === 'confirmed') {
        sendRes = await sendDirectNodemailer(
          customerEmail,
          customerName,
          `Prenotazione Confermata #${bookingCode} - Dock 71 Cantù`,
          buildDock71EmailHtml(
            'PRENOTAZIONE CONFERMATA ✓',
            '#336859',
            'Il tuo tavolo al Dock 71 è confermato!',
            customerName,
            `<p>Siamo felici di comunicarti che la tua richiesta di prenotazione tavolo presso <strong>Dock 71 Cantù</strong> è stata <strong>ACCETTATA E CONFERMATA</strong>!</p>
             <p>Il tuo tavolo ti aspetta in <strong>Via Milano 71 a Cantù</strong>. Ti chiediamo cortesemente di avvisarci in caso di ritardo superiore ai 15 minuti.</p>`,
            {
              'Stato Prenotazione': 'CONFERMATA',
              'Codice Prenotazione': `#${bookingCode}`,
              ...(mealPeriod ? { 'Servizio / Fascia': mealPeriod } : {}),
              'Data e Orario': `${bookingDate} • Ore ${timeSlot}`,
              'Numero Ospiti': `${guests} ${guests === 1 ? 'Persona' : 'Persone'}`,
              Indirizzo: 'Via Milano 71, 22063 Cantù (CO)',
            }
          )
        );
      } else if (newStatus === 'Rifiutato' || newStatus === 'cancelled') {
        const safeReason = escapeHtml(
          rejectionReason || 'Disponibilità tavoli esaurita per la fascia oraria richiesta.'
        );
        sendRes = await sendDirectNodemailer(
          customerEmail,
          customerName,
          `Aggiornamento Richiesta Prenotazione #${bookingCode} - Dock 71 Cantù`,
          buildDock71EmailHtml(
            'PRENOTAZIONE NON DISPONIBILE',
            '#7B2039',
            'Comunicazione sulla tua richiesta di prenotazione',
            customerName,
            `<p>Ti ringraziamo per aver scelto <strong>Dock 71 Cantù</strong>. Purtroppo non ci è possibile confermare la tua richiesta di prenotazione per il seguente motivo:</p>
             <div style="padding:14px 16px;background:#FEE2E2;border-left:4px solid #7B2039;border-radius:8px;margin:14px 0;color:#7B2039;font-weight:bold;">${safeReason}</div>
             <p>Saremo felici di accoglierti in un'altra fascia oraria o in un'altra serata: puoi contattarci direttamente al <strong>031 4487120</strong>.</p>`,
            {
              'Codice Richiesta': `#${bookingCode}`,
              ...(mealPeriod ? { 'Servizio / Fascia': mealPeriod } : {}),
              'Data Richiesta': `${bookingDate} • Ore ${timeSlot}`,
              Coperti: `${guests} ${guests === 1 ? 'Persona' : 'Persone'}`,
            }
          )
        );
      }
    }

    res.json({
      success: true,
      status: newStatus,
      booking_code: bookingCode,
      email_sent: sendRes.sent,
    });
    return;
  }

  if (action === 'reply_contact') {
    const customerName = stripCrlf(body.name || 'Cliente').slice(0, 120);
    const customerEmail = sanitizeRecipientEmail(body.email);
    const replyMessage = String(body.reply_message || '').trim().slice(0, 3000);
    const origMessage = String(body.original_message || '').trim().slice(0, 500);

    const sendRes =
      customerEmail && replyMessage
        ? await sendDirectNodemailer(
            customerEmail,
            customerName,
            'Risposta da Dock 71 Cantù',
            buildDock71EmailHtml(
              'RISPOSTA UFFICIALE DOCK 71',
              '#336859',
              'Risposta alla tua richiesta di informazioni',
              customerName,
              `<div style="padding:16px;background:#FFFFFF;border:1px solid #E8E2D4;border-radius:10px;">${escapeHtml(replyMessage).replace(/\n/g, '<br>')}</div>`,
              origMessage ? { 'Il tuo messaggio originale': origMessage.slice(0, 140) } : {}
            )
          )
        : { sent: false };

    res.json({
      success: true,
      status: 'Risposto',
      email_sent: sendRes.sent,
    });
    return;
  }

  if (action === 'test_smtp') {
    const directRes = await sendDirectNodemailer(
      COMPANY_NOTIFICATION_EMAIL,
      'Dock 71 Test SMTP',
      'Test Connessione SMTP - Dock 71 Cantù',
      buildDock71EmailHtml(
        'TEST SMTP DIAGNOSTICO',
        '#336859',
        'Verifica invio email SMTP',
        'Staff Dock 71',
        '<p>Questa è un\'email automatica di verifica inviata per confermare che l\'invio SMTP è operativo.</p>',
        { 'Data/Ora Test': new Date().toLocaleString('it-IT') }
      )
    );
    res.json({ success: directRes.sent, email_sent: directRes.sent });
    return;
  }

  res.json({ success: true });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    next();
  });

  app.use(express.json({ limit: '512kb' }));
  app.use(express.urlencoded({ extended: true, limit: '512kb' }));

  app.get('/api/admin-auth', handleAdminAuthGet);
  app.post('/api/admin-auth', handleAdminAuthPost);
  app.get('/backend/admin-auth.php', handleAdminAuthGet);
  app.post('/backend/admin-auth.php', handleAdminAuthPost);
  app.get('/produzione_cpanel/backend/admin-auth.php', handleAdminAuthGet);
  app.post('/produzione_cpanel/backend/admin-auth.php', handleAdminAuthPost);

  app.get('/api/crm', handleCrmGet);
  app.post('/api/crm', handleCrmPost);
  app.post('/api/save-consent', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`node_consent_${ip}`, 30, 10 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many requests' });
      return;
    }
    const payload = (req.body || {}) as Record<string, unknown>;
    memoryConsents.unshift({
      consent_id: String(payload.consent_id || '').slice(0, 64),
      consents_given: payload.consents_given || {},
      received_at: new Date().toISOString(),
    });
    res.json({ success: true });
  });

  app.get('/backend/process-form.php', handleCrmGet);
  app.post('/backend/process-form.php', handleCrmPost);
  app.get('/produzione_cpanel/backend/process-form.php', handleCrmGet);
  app.post('/produzione_cpanel/backend/process-form.php', handleCrmPost);

  const handleMetaCapiRelay = async (req: express.Request, res: express.Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`node_meta_capi_${ip}`, 90, 60 * 1000)) {
      res.status(429).json({ success: false, error: 'Too many requests' });
      return;
    }
    const payload = (req.body || {}) as Record<string, unknown>;
    const allowed = new Set(['PageView', 'Contact', 'FindLocation', 'ViewContent']);
    const eventName = String(payload.eventName || '').replace(/[^a-zA-Z0-9_]/g, '');
    const eventId = String(payload.eventId || '').replace(/[^a-zA-Z0-9_\-.]/g, '');
    if (!allowed.has(eventName) || !eventId) {
      res.status(422).json({ success: false, error: 'Evento o eventId non valido.' });
      return;
    }
    const customData: Record<string, string | number> = {};
    if (payload.customData && typeof payload.customData === 'object') {
      for (const [k, v] of Object.entries(payload.customData as Record<string, unknown>)) {
        const cleanKey = k.replace(/[^a-zA-Z0-9_]/g, '');
        if (cleanKey && (typeof v === 'string' || typeof v === 'number')) {
          customData[cleanKey] = typeof v === 'string' ? v.slice(0, 160) : v;
        }
      }
    }
    const result = await sendMetaCapiEvent({
      eventName,
      eventId,
      eventSourceUrl: String(payload.eventSourceUrl || ''),
      clientIp: ip,
      userAgent: String(req.headers['user-agent'] || ''),
      fbp: String(payload.fbp || ''),
      fbc: String(payload.fbc || ''),
      customData,
    });
    res.json({ success: true, sent: result.sent, event_id: result.eventId });
  };

  app.post('/api/meta-capi', handleMetaCapiRelay);
  app.post('/backend/meta-capi.php', handleMetaCapiRelay);
  app.post('/produzione_cpanel/backend/meta-capi.php', handleMetaCapiRelay);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dock 71 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
