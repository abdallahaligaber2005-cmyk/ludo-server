'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const WEB = fs.existsSync(path.join(__dirname, 'room.js')) ? __dirname : path.join(__dirname, '..', 'web');
const { Room, rid, validAvatar } = require(path.join(WEB, 'room.js'));

const PORT = +process.env.PORT || 8080;
const TURN_MS = +process.env.TURN_SEC ? +process.env.TURN_SEC * 1000 : 45000;
const BOT_MS = +process.env.BOT_MS || 900;
// Optional rewards link (off unless REWARDS_URL and LUDO_SECRET are set)
const crypto = require('crypto');
const REWARDS_URL = process.env.REWARDS_URL || '';
const LUDO_SECRET = process.env.LUDO_SECRET || '';
const MIN_SEQ = +process.env.MIN_MATCH_ACTIONS || 40;   // rolls+moves before a match counts
const PAIR_DAILY = +process.env.PAIR_DAILY_LIMIT || 3;  // rewarded matches per same pair per day
const pairCount = new Map();

function verifyTicket(ticket) {
  if (!LUDO_SECRET || typeof ticket !== 'string' || ticket.length > 600) return null;
  const parts = ticket.split('.');
  if (parts.length !== 2) return null;
  const sig = crypto.createHmac('sha256', LUDO_SECRET).update(parts[0]).digest('base64url');
  const a = Buffer.from(sig), b = Buffer.from(parts[1]);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const d = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
    if (!d || typeof d.u !== 'string' || !d.u || typeof d.exp !== 'number' || d.exp < Date.now()) return null;
    return d.u.slice(0, 64);
  } catch (e) { return null; }
}

/* ---------- accounts (username + scrypt password hash, JSON file store) ---------- */
// NOTE: on Render free the disk is ephemeral. The client keeps its credentials and silently re-creates
// the account after a redeploy, and signed session tokens stay valid because they are stateless.
const DATA_FILE = process.env.DATA_FILE || path.join(require('os').tmpdir(), 'ludo-accounts.json');
const SESSION_KEY = process.env.SESSION_SECRET || LUDO_SECRET || crypto.randomBytes(32).toString('hex');
const MAX_ACCOUNTS = 20000;
let accounts = {};
try { accounts = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) || {}; } catch (e) {}
let saveT = null;
function saveAccounts() { if (saveT) return; saveT = setTimeout(() => { saveT = null; fs.writeFile(DATA_FILE, JSON.stringify(accounts), () => {}); }, 1500); }
const UNAME = /^[A-Za-z0-9_\u0621-\u064A]{3,14}$/;
const key = (u) => u.toLowerCase();
function hashPw(pw, salt) { return crypto.scryptSync(pw, salt, 32, { N: 4096 }).toString('hex'); }
function mkToken(u) {
  const body = Buffer.from(JSON.stringify({ u, exp: Date.now() + 30 * 864e5 })).toString('base64url');
  return body + '.' + crypto.createHmac('sha256', SESSION_KEY).update('s:' + body).digest('base64url');
}
function readToken(tok) {
  if (typeof tok !== 'string' || tok.length > 300) return null;
  const p = tok.split('.'); if (p.length !== 2) return null;
  const sig = crypto.createHmac('sha256', SESSION_KEY).update('s:' + p[0]).digest('base64url');
  const a = Buffer.from(sig), b = Buffer.from(p[1]);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { const d = JSON.parse(Buffer.from(p[0], 'base64url').toString()); return d && d.exp > Date.now() && UNAME.test(d.u) ? d.u : null; } catch (e) { return null; }
}
const authHits = new Map();
function authLimited(ip) {
  const now = Date.now(), a = (authHits.get(ip) || []).filter(t => now - t < 60000);
  a.push(now); authHits.set(ip, a); return a.length > 12;
}
setInterval(() => { const n = Date.now(); for (const [k, a] of authHits) if (!a.length || n - a[a.length - 1] > 60000) authHits.delete(k); }, 120000);

const reportLog = [];
function onReportLog(room, from, target, why) {
  reportLog.push({ ts: Date.now(), room: room.code, from: from.name, target: target.name, why });
  if (reportLog.length > 200) reportLog.shift();
  console.log('REPORT', room.code, from.name, '->', target.name, why);
}

const rooms = new Map();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  let u = decodeURIComponent((req.url || '/').split('?')[0]);
  if (u === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ ok: true, rooms: rooms.size, v: '1.2' })); }
  if (u === '/') u = '/index.html';
  const f = path.normalize(path.join(WEB, u));
  if (!f.startsWith(WEB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  fs.createReadStream(f).pipe(res);
});

const wss = new WebSocketServer({ server, maxPayload: 24000 });

function newCode() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    let c = ''; for (let i = 0; i < 4; i++) c += a[Math.floor(Math.random() * a.length)];
    if (!rooms.has(c)) return c;
  }
}

async function postEvent(body, tries) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(REWARDS_URL.replace(/\/$/, '') + '/api/ludo/event', {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-ludo-secret': LUDO_SECRET }, body: JSON.stringify(body)
      });
      if (r.status === 200 || r.status === 400 || r.status === 403) return r.status;
    } catch (e) {}
    await new Promise(res => setTimeout(res, 2000 * (i + 1)));
  }
  return 0;
}

function reportMatch(room) {
  if (!REWARDS_URL || !LUDO_SECRET || room.reported || room.phase !== 'over') return;
  room.reported = true;
  const g = room.game;
  if (g.seq < MIN_SEQ) return;
  // only real, ticketed participants who stayed to the end
  const real = [];
  room.players.forEach((p, i) => { if (!p.bot && p.userId) real.push({ p, i }); });
  const ids = new Set(real.map(x => x.p.userId));
  if (ids.size < 2) return;
  const day = new Date().toISOString().slice(0, 10);
  const sorted = [...ids].sort();
  for (let a = 0; a < sorted.length; a++) for (let b = a + 1; b < sorted.length; b++) {
    const k = day + '|' + sorted[a] + '|' + sorted[b];
    if ((pairCount.get(k) || 0) >= PAIR_DAILY) return; // same pair played too often today
  }
  for (let a = 0; a < sorted.length; a++) for (let b = a + 1; b < sorted.length; b++) {
    const k = day + '|' + sorted[a] + '|' + sorted[b]; pairCount.set(k, (pairCount.get(k) || 0) + 1);
  }
  const done = new Set();
  real.forEach(({ p, i }) => {
    if (done.has(p.userId)) return; done.add(p.userId);
    const event = g.winners[0] === i ? 'won' : 'played';
    postEvent({ userId: p.userId, event, matchId: room.matchId + ':' + i }, 3).then(st => {
      if (st !== 200) console.error('rewards event failed', event, st);
    });
  });
}

function profile(m) {
  const u = readToken(m.token);
  if (!u) return { av: m.av };
  const a = accounts[key(u)];
  return { acct: (a && a.u) || u, av: m.av || (a && a.av) || null };
}

wss.on('connection', (ws, req) => {
  const ip = String((req.headers['x-forwarded-for'] || req.socket.remoteAddress || '')).split(',')[0].trim();
  const conn = { send: (o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); }, close: () => ws.close() };
  let room = null;
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  let last = 0, burst = 0;

  ws.on('message', (raw) => {
    const now = Date.now();
    if (now - last < 1000) burst++; else burst = 0;
    last = now;
    if (burst > 20) return;
    let m; try { m = JSON.parse(raw.toString()); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    if (raw.length > 2000 && !(m.t === 'create' || m.t === 'join' || m.t === 'register' || m.t === 'setavatar')) return;

    if (m.t === 'register' || m.t === 'login' || m.t === 'setavatar') {
      const out = (o) => conn.send(Object.assign({ t: 'auth', op: m.t }, o));
      if (authLimited(ip)) return out({ err: 'rate' });
      if (m.t === 'setavatar') {
        const u = readToken(m.token); if (!u) return out({ err: 'badtoken' });
        const av = m.av === '' ? null : validAvatar(m.av); if (m.av && !av) return out({ err: 'badavatar' });
        if (accounts[key(u)]) { accounts[key(u)].av = av; saveAccounts(); }
        return out({ ok: true, user: u, av });
      }
      const u = String(m.user || '').trim(), pw = String(m.pass || '');
      if (!UNAME.test(u)) return out({ err: 'badname' });
      if (pw.length < 4 || pw.length > 64) return out({ err: 'badpass' });
      const a = accounts[key(u)];
      if (m.t === 'register') {
        if (a) return out({ err: 'taken' });
        if (Object.keys(accounts).length >= MAX_ACCOUNTS) return out({ err: 'full' });
        const salt = crypto.randomBytes(16).toString('hex'), av = validAvatar(m.av);
        accounts[key(u)] = { u, salt, h: hashPw(pw, salt), av, created: Date.now() }; saveAccounts();
        return out({ ok: true, user: u, token: mkToken(u), av });
      }
      if (!a) return out({ err: 'nouser' });
      const h = Buffer.from(hashPw(pw, a.salt)), e = Buffer.from(a.h);
      if (h.length !== e.length || !crypto.timingSafeEqual(h, e)) return out({ err: 'wrongpass' });
      return out({ ok: true, user: a.u, token: mkToken(a.u), av: a.av || null });
    }

    if (m.t === 'create' || m.t === 'join' || m.t === 'resume') {
      if (room) return;
      let r, res;
      if (m.t === 'create') {
        r = new Room(newCode(), { turnMs: TURN_MS, botMs: BOT_MS, onChange: reportMatch });
        r.onReportLog = onReportLog;
        rooms.set(r.code, r);
        res = r.join(conn, m.name, verifyTicket(m.ticket), profile(m));
      } else {
        r = rooms.get(String(m.code || '').toUpperCase().trim());
        if (!r) return conn.send({ t: 'error', code: m.t === 'resume' ? 'noresume' : 'noroom' });
        res = m.t === 'join' ? r.join(conn, m.name, verifyTicket(m.ticket), profile(m)) : r.resume(conn, String(m.secret || ''));
      }
      if (res.err) { if (m.t === 'create') rooms.delete(r.code); return conn.send({ t: 'error', code: res.err }); }
      room = r;
      conn.send({ t: 'joined', code: r.code, secret: res.player.secret });
      r.sendAvs(conn);
      r.broadcast(); r.schedule();
      return;
    }
    if (room) {
      room.handle(conn, m);
      if (m.t === 'leave' || m.t === 'kicked') room = null;
    }
  });
  ws.on('close', () => { if (room) room.disconnect(conn); });
});

setInterval(() => { wss.clients.forEach(ws => { if (!ws.isAlive) return ws.terminate(); ws.isAlive = false; ws.ping(); }); }, 20000);
setInterval(() => {
  const now = Date.now();
  for (const [c, r] of rooms) if (r.isEmpty() && now - r.touched > 15 * 60 * 1000) { r.destroy(); rooms.delete(c); }
}, 60000);

server.listen(PORT, () => console.log('Ludo server on :' + PORT));
