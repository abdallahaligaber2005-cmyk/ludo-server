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
let SESSION_KEY = process.env.SESSION_SECRET || LUDO_SECRET || crypto.randomBytes(32).toString('hex');
const KEY_FROM_ENV = !!(process.env.SESSION_SECRET || LUDO_SECRET);
const MAX_ACCOUNTS = 20000;
let accounts = {};
try { accounts = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) || {}; } catch (e) {}
/* Upstash Redis (REST) persistence: one hash, field = lowercase username, value = account JSON */
const UP_URL = (process.env.UPSTASH_URL || '').replace(/\/$/, ''), UP_TOKEN = process.env.UPSTASH_TOKEN || '', UP_HASH = process.env.UPSTASH_HASH || 'ludo:acc';
function upCall(path, body) {
  return new Promise((resolve) => {
    if (!UP_URL || !UP_TOKEN) return resolve(null);
    try {
      const u = new URL(UP_URL + path), data = JSON.stringify(body);
      const rq = require('https').request({ hostname: u.hostname, path: u.pathname, method: 'POST', timeout: 8000, headers: { Authorization: 'Bearer ' + UP_TOKEN, 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) } }, (res) => {
        let b = ''; res.on('data', (d) => b += d); res.on('end', () => { try { resolve(JSON.parse(b)); } catch (e) { resolve(null); } });
      });
      rq.on('error', () => resolve(null)); rq.on('timeout', () => { rq.destroy(); resolve(null); });
      rq.end(data);
    } catch (e) { resolve(null); }
  });
}
let upReady = !UP_URL;
async function loadAccounts() {
  if (!UP_URL) return;
  const r = await upCall('', ['HGETALL', UP_HASH]);
  if (r && Array.isArray(r.result)) {
    let n = 0;
    for (let i = 0; i + 1 < r.result.length; i += 2) { try { accounts[r.result[i]] = JSON.parse(r.result[i + 1]); n++; } catch (e) {} }
    upReady = true; console.log('Upstash: loaded ' + n + ' accounts');
    // no SESSION_SECRET configured: keep one signing key in Upstash so logins survive restarts and sleeps
    if (!KEY_FROM_ENV) {
      const kr = await upCall('', ['GET', 'ludo:sessionkey']);
      if (kr && typeof kr.result === 'string' && kr.result.length >= 32) SESSION_KEY = kr.result;
      else if (kr) await upCall('', ['SET', 'ludo:sessionkey', SESSION_KEY]);
    }
  } else console.log('Upstash: load failed, using local file only');
}
const dirty = new Set();
let saveT = null;
function flushAccounts() {
  saveT = null;
  fs.writeFile(DATA_FILE, JSON.stringify(accounts), () => {});
  if (!UP_URL || !upReady || !dirty.size) return;
  const keys = [...dirty]; dirty.clear();
  upCall('/pipeline', keys.filter(k => accounts[k]).map(k => ['HSET', UP_HASH, k, JSON.stringify(accounts[k])])).then((r) => { if (!r) keys.forEach(k => dirty.add(k)); });
}
function saveAcct(k) { if (k) dirty.add(k); if (!saveT) saveT = setTimeout(flushAccounts, 1200); }
function saveAccounts() { Object.keys(accounts).forEach(k => dirty.add(k)); if (!saveT) saveT = setTimeout(flushAccounts, 1200); }
process.on('SIGTERM', () => { try { flushAccounts(); } catch (e) {} setTimeout(() => process.exit(0), 1500); });
const UNAME = /^[A-Za-z0-9_\u0621-\u064A]{3,14}$/;
const EMAIL_RE = /^[A-Za-z0-9._%+\-]{1,64}@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/;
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
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

// PWA assets embedded so the repo needs no extra files (served only when the file is not on disk)
const EMBED = {"/icon-180.png": ["image/png", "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"], "/icon-192.png": ["image/png", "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"], "/icon-512.png": ["image/png", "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"], "/manifest.webmanifest": ["application/manifest+json", "eyJuYW1lIjoiTHVkbyDZhNmI2K/ZiCIsInNob3J0X25hbWUiOiJMdWRvIiwiZGVzY3JpcHRpb24iOiJNdWx0aXBsYXllciBMdWRvIHdpdGggdm9pY2UgY2hhdCIsInN0YXJ0X3VybCI6Ii4vaW5kZXguaHRtbCIsInNjb3BlIjoiLi8iLCJkaXNwbGF5Ijoic3RhbmRhbG9uZSIsIm9yaWVudGF0aW9uIjoicG9ydHJhaXQiLCJiYWNrZ3JvdW5kX2NvbG9yIjoiIzBmMTIyMiIsInRoZW1lX2NvbG9yIjoiIzBmMTIyMiIsImljb25zIjpbeyJzcmMiOiJpY29uLTE5Mi5wbmciLCJzaXplcyI6IjE5MngxOTIiLCJ0eXBlIjoiaW1hZ2UvcG5nIiwicHVycG9zZSI6ImFueSBtYXNrYWJsZSJ9LHsic3JjIjoiaWNvbi01MTIucG5nIiwic2l6ZXMiOiI1MTJ4NTEyIiwidHlwZSI6ImltYWdlL3BuZyIsInB1cnBvc2UiOiJhbnkgbWFza2FibGUifV19Cg=="], "/sw.js": ["text/javascript", "LyogTHVkbyBzZXJ2aWNlIHdvcmtlcjogbmV0d29yay1maXJzdCBhcHAgc2hlbGwgd2l0aCBvZmZsaW5lIGZhbGxiYWNrIChuZXZlciB0b3VjaGVzIHRoZSBnYW1lIHNvY2tldCkuICovCnZhciBDID0gJ2x1ZG8tdjEzJzsKdmFyIFNIRUxMID0gWycuLycsICdpbmRleC5odG1sJywgJ3N0eWxlLmNzcycsICdhcHAuanMnLCAncm9vbS5qcycsICdlbmdpbmUuanMnLCAnY29uZmlnLmpzJywgJ21hbmlmZXN0LndlYm1hbmlmZXN0JywgJ2ljb24tMTkyLnBuZycsICdpY29uLTUxMi5wbmcnXTsKc2VsZi5hZGRFdmVudExpc3RlbmVyKCdpbnN0YWxsJywgZnVuY3Rpb24gKGUpIHsgZS53YWl0VW50aWwoY2FjaGVzLm9wZW4oQykudGhlbihmdW5jdGlvbiAoYykgeyByZXR1cm4gYy5hZGRBbGwoU0hFTEwpOyB9KS50aGVuKGZ1bmN0aW9uICgpIHsgcmV0dXJuIHNlbGYuc2tpcFdhaXRpbmcoKTsgfSkpOyB9KTsKc2VsZi5hZGRFdmVudExpc3RlbmVyKCdhY3RpdmF0ZScsIGZ1bmN0aW9uIChlKSB7IGUud2FpdFVudGlsKGNhY2hlcy5rZXlzKCkudGhlbihmdW5jdGlvbiAoaykgeyByZXR1cm4gUHJvbWlzZS5hbGwoay5maWx0ZXIoZnVuY3Rpb24gKHgpIHsgcmV0dXJuIHggIT09IEM7IH0pLm1hcChmdW5jdGlvbiAoeCkgeyByZXR1cm4gY2FjaGVzLmRlbGV0ZSh4KTsgfSkpOyB9KS50aGVuKGZ1bmN0aW9uICgpIHsgcmV0dXJuIHNlbGYuY2xpZW50cy5jbGFpbSgpOyB9KSk7IH0pOwpzZWxmLmFkZEV2ZW50TGlzdGVuZXIoJ2ZldGNoJywgZnVuY3Rpb24gKGUpIHsKICB2YXIgciA9IGUucmVxdWVzdDsgaWYgKHIubWV0aG9kICE9PSAnR0VUJykgcmV0dXJuOwogIHZhciB1ID0gbmV3IFVSTChyLnVybCk7IGlmICh1Lm9yaWdpbiAhPT0gbG9jYXRpb24ub3JpZ2luIHx8IHUucGF0aG5hbWUgPT09ICcvaGVhbHRoJykgcmV0dXJuOwogIGUucmVzcG9uZFdpdGgoZmV0Y2gocikudGhlbihmdW5jdGlvbiAocmVzKSB7IGlmIChyZXMgJiYgcmVzLm9rKSB7IHZhciBjcCA9IHJlcy5jbG9uZSgpOyBjYWNoZXMub3BlbihDKS50aGVuKGZ1bmN0aW9uIChjKSB7IGMucHV0KHIsIGNwKTsgfSk7IH0gcmV0dXJuIHJlczsgfSkuY2F0Y2goZnVuY3Rpb24gKCkgeyByZXR1cm4gY2FjaGVzLm1hdGNoKHIpLnRoZW4oZnVuY3Rpb24gKG0pIHsgcmV0dXJuIG0gfHwgY2FjaGVzLm1hdGNoKCdpbmRleC5odG1sJyk7IH0pOyB9KSk7Cn0pOwo="]};
const server = http.createServer((req, res) => {
  let u = decodeURIComponent((req.url || '/').split('?')[0]);
  if (u === '/privacy') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Ludo privacy</title><body style="font-family:system-ui;max-width:640px;margin:30px auto;padding:0 16px;line-height:1.6"><h2>Ludo privacy policy</h2><p>Ludo is a free multiplayer Ludo game. If you sign in with Google we receive only your name and verified email address from Google, to create your game account. We do not read any other Google data and do not share, sell or advertise with it. Game data stored: username, avatar, friends, rating, XP. To delete your account, contact the developer at abdallahaligaber155@gmail.com.</p></body>'); }
  if (u === '/gconfig') { res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); return res.end(JSON.stringify({ id: GOOGLE_CLIENT_ID })); }
  if (u === '/gauth') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Ludo</title><body style="margin:0;background:#0f1222;color:#fff;font-family:system-ui;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;gap:18px"><h2>Ludo</h2><div id=b></div><p id=m style="opacity:.7"></p><script src="https://accounts.google.com/gsi/client" async defer></script><script>var CID=' + JSON.stringify(GOOGLE_CLIENT_ID) + ';function init(){if(!window.google||!google.accounts){return setTimeout(init,200)}google.accounts.id.initialize({client_id:CID,callback:function(r){document.getElementById("m").textContent="...";location.href="ludo://auth?c="+encodeURIComponent(r.credential)}});google.accounts.id.renderButton(document.getElementById("b"),{theme:"filled_blue",size:"large",shape:"pill",text:"continue_with"})}init()</script>');
  }
  if (u === '/health') { res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); const qn = {}; Object.keys(QMODES).forEach(md => { qn[md] = queue.filter(q => q.mode === md).length; }); return res.end(JSON.stringify({ ok: true, rooms: rooms.size, online: wss.clients.size, v: '1.9.3', google: !!GOOGLE_CLIENT_ID, qn })); }
  if (u === '/') u = '/index.html';
  const f = path.normalize(path.join(WEB, u));
  if (EMBED[u] && !fs.existsSync(f)) { res.writeHead(200, { 'content-type': EMBED[u][0], 'cache-control': 'no-cache' }); return res.end(Buffer.from(EMBED[u][1], 'base64')); }
  if (!f.startsWith(WEB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache', 'permissions-policy': 'microphone=(self)' });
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

const ICE = (() => {
  const l = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:global.stun.twilio.com:3478'] }];
  const u = process.env.TURN_URLS, user = process.env.TURN_USER, cred = process.env.TURN_CRED;
  if (u && user && cred) l.push({ urls: u.split(',').map(x => x.trim()).filter(Boolean), username: user, credential: cred });
  return l;
})();

function profile(m) {
  const u = readToken(m.token);
  if (!u) return { av: m.av };
  const a = accounts[key(u)];
  return { acct: (a && a.u) || u, av: m.av || (a && a.av) || null };
}

/* ---------- social, progression, matchmaking (accounts only; persisted with the accounts) ---------- */
const online = new Map(); // acct key -> Set(conn)
const SHARE_ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const codeIndex = new Map();
function newShareCode() { for (let t = 0; t < 50; t++) { let c = ''; for (let i = 0; i < 6; i++) c += SHARE_ALPHA[crypto.randomInt(SHARE_ALPHA.length)]; if (!codeIndex.has(c)) return c; } return null; }
function ensure(a) {
  if (!a.code || !codeIndex.has(a.code)) { if (!a.code) a.code = newShareCode(); if (a.code) codeIndex.set(a.code, key(a.u)); }
  a.friends = a.friends || []; a.inReq = a.inReq || []; a.outReq = a.outReq || []; a.blocked = a.blocked || [];
  if (typeof a.rating !== 'number') a.rating = 1000;
  a.xp = a.xp || 0; a.wins = a.wins || 0; a.games = a.games || 0; a.rgames = a.rgames || 0; a.streak = a.streak || 0; a.ach = a.ach || {};
  return a;
}

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '724768833315-11jb59ljf1hcidsq1j4pqrhvrcjqebt8.apps.googleusercontent.com';
function googleVerify(idt) {
  return new Promise((resolve) => {
    if (!GOOGLE_CLIENT_ID || typeof idt !== 'string' || idt.length > 4096 || !/^[\w.\-]+$/.test(idt)) return resolve(null);
    const rq = require('https').get({ hostname: 'oauth2.googleapis.com', path: '/tokeninfo?id_token=' + idt, timeout: 8000 }, (res) => {
      let b = ''; res.on('data', (d) => { b += d; if (b.length > 20000) rq.destroy(); });
      res.on('end', () => { try { const j = JSON.parse(b); if (res.statusCode === 200 && j.aud === GOOGLE_CLIENT_ID && j.sub && String(j.email_verified) === 'true' && /accounts\.google\.com$/.test(j.iss || '')) return resolve(j); } catch (e) {} resolve(null); });
    });
    rq.on('error', () => resolve(null)); rq.on('timeout', () => { rq.destroy(); resolve(null); });
  });
}
function googleAccount(j) {
  const k0 = Object.keys(accounts).find((k) => accounts[k].gsub === j.sub); if (k0) return accounts[k0];
  let base = String(j.given_name || j.name || (j.email || '').split('@')[0] || 'Player').replace(/[^A-Za-z0-9_]/g, '').slice(0, 10) || 'Player';
  let u = '', tries = 0; do { u = base + (1000 + crypto.randomInt(9000)); tries++; } while ((accounts[key(u)] || !UNAME.test(u)) && tries < 30);
  if (accounts[key(u)] || !UNAME.test(u)) return null;
  const salt = crypto.randomBytes(16).toString('hex');
  const a = accounts[key(u)] = { u, salt, h: hashPw(crypto.randomBytes(24).toString('hex'), salt), av: null, gsub: j.sub, em: String(j.email || '').toLowerCase() || undefined, created: Date.now() };
  ensure(a); saveAcct(key(u)); return a;
}
Object.keys(accounts).forEach(k => ensure(accounts[k]));
const TIERS = [[1800, 'master'], [1600, 'diamond'], [1400, 'platinum'], [1200, 'gold'], [1000, 'silver'], [0, 'bronze']];
const tierOf = (r) => { for (const t of TIERS) if (r >= t[0]) return t[1]; return 'bronze'; };
const levelOf = (xp) => 1 + Math.floor(Math.sqrt(xp / 40));
const xpFor = (lvl) => Math.round(40 * (lvl - 1) * (lvl - 1));
const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - 864e5).toISOString().slice(0, 10);
function isOn(k) { const s = online.get(k); return !!(s && s.size); }
function sendKey(k, o) { const s = online.get(k); if (s) s.forEach(c => c.send(o)); }
function fview(k) { const a = accounts[k]; if (!a) return null; return { u: a.u, av: a.av || null, on: isOn(k), rating: a.rating, tier: tierOf(a.rating), level: levelOf(a.xp) }; }
function profileOf(a) {
  const lvl = levelOf(a.xp);
  return { user: a.u, av: a.av || null, code: a.code, rating: a.rating, tier: tierOf(a.rating), xp: a.xp, level: lvl, lvlFrom: xpFor(lvl), lvlTo: xpFor(lvl + 1), wins: a.wins, games: a.games, losses: Math.max(0, a.games - a.wins), winPct: a.games ? Math.round(100 * a.wins / a.games) : 0, rgames: a.rgames, streak: a.streak, winStreak: a.ws || 0, bestWinStreak: a.bws || 0, created: a.created || null, email: a.em ? a.em.replace(/^(.).*(@.*)$/, '$1***$2') : null, google: !!a.gsub, hist: (a.hist || []).slice(0, 20), ach: a.ach, dailyReady: a.lastDay !== today() };
}
function publicProfile(a) {
  const k = key(a.u);
  return { user: a.u, av: a.av || null, on: isOn(k), rating: a.rating, tier: tierOf(a.rating), level: levelOf(a.xp), wins: a.wins, games: a.games, losses: Math.max(0, a.games - a.wins), winPct: a.games ? Math.round(100 * a.wins / a.games) : 0, winStreak: a.ws || 0, bestWinStreak: a.bws || 0, created: a.created || null, hist: (a.hist || []).slice(0, 10).map(h => ({ ts: h.ts, won: h.won, ranked: h.ranked, opp: h.opp })) };
}
function mePayload(a) {
  const k = key(a.u);
  return { t: 'me', p: profileOf(a), friends: a.friends.map(fview).filter(Boolean), inReq: a.inReq.map(fview).filter(Boolean), outReq: a.outReq.map(x => accounts[x] && accounts[x].u).filter(Boolean), blocked: a.blocked.map(x => accounts[x] && accounts[x].u).filter(Boolean) };
}
function pushMe(k) { const a = accounts[k]; if (a) sendKey(k, mePayload(a)); }
function pushPresence(a, on) { const k = key(a.u); a.friends.forEach(f => sendKey(f, { t: 'presence', u: a.u, on })); }
const ACH = {
  firstWin: [a => a.wins >= 1, 50], wins10: [a => a.wins >= 10, 100], games25: [a => a.games >= 25, 80],
  streak3: [a => a.streak >= 3, 60], streak7: [a => a.streak >= 7, 150], friend1: [a => a.friends.length >= 1, 40], gold: [a => a.rating >= 1200, 120]
};
function checkAch(k) {
  const a = accounts[k]; if (!a) return;
  let again = true;
  while (again) {
    again = false;
    for (const id in ACH) if (!a.ach[id] && ACH[id][0](a)) { a.ach[id] = Date.now(); a.xp += ACH[id][1]; sendKey(k, { t: 'ach', id, xp: ACH[id][1] }); again = true; }
  }
}
const socRate = new Map();
function rated(k, n, ms) { const now = Date.now(), a = (socRate.get(k) || []).filter(t => now - t < ms); a.push(now); socRate.set(k, a); return a.length > n; }
setInterval(() => { const n = Date.now(); for (const [k, a] of socRate) if (!a.length || n - a[a.length - 1] > 120000) socRate.delete(k); }, 120000);

const rankPair = new Map(), xpPair = new Map();
function rankMatch(room) {
  if (room.phase !== 'over' || room.ranked_done) return;
  room.ranked_done = true;
  const g = room.game; if (!g || g.seq < MIN_SEQ) return;
  Object.keys(accounts).length; const hs = []; room.players.forEach((p, i) => { const nm = p.acct || p.leftAcct; if ((!p.bot || p.leftAcct) && nm && accounts[key(nm)]) hs.push({ k: key(nm), i }); });
  const uniq = [...new Set(hs.map(h => h.k))]; if (uniq.length < 2) return;
  const day = today(), sorted = uniq.slice().sort();
  const pairKey = (x, y) => day + '|' + x + '|' + y;
  let xpOk = true, rankOk = !!room.ranked;
  for (let x = 0; x < sorted.length; x++) for (let y = x + 1; y < sorted.length; y++) {
    const pk = pairKey(sorted[x], sorted[y]);
    if ((xpPair.get(pk) || 0) >= 6) xpOk = false;
    if ((rankPair.get(pk) || 0) >= 3) rankOk = false;
  }
  if (!xpOk) return;
  for (let x = 0; x < sorted.length; x++) for (let y = x + 1; y < sorted.length; y++) {
    const pk = pairKey(sorted[x], sorted[y]);
    xpPair.set(pk, (xpPair.get(pk) || 0) + 1); if (rankOk) rankPair.set(pk, (rankPair.get(pk) || 0) + 1);
  }
  const winI = g.winners && g.winners[0];
  const isTeams = room.mode === 'teams', winTeam = isTeams && winI != null ? winI % 2 : -1;
  uniq.forEach(k => {
    const a = ensure(accounts[k]);
    const me = hs.find(h => h.k === k);
    const won = isTeams ? (me && winI != null && me.i % 2 === winTeam) : (me && me.i === winI);
    a.games++; a.xp += 10 + (won ? 25 : 0); if (won) a.wins++;
    a.ws = won ? (a.ws || 0) + 1 : 0; a.bws = Math.max(a.bws || 0, a.ws);
    const wk = weekKey(), mo = monthKey(); a.per = a.per || {};
    if (a.per.w !== wk) a.per = Object.assign(a.per, { w: wk, wg: 0, ww: 0, wp: 0 });
    if (a.per.m !== mo) a.per = Object.assign(a.per, { m: mo, mg: 0, mw: 0, mp: 0 });
    a.per.wg++; a.per.mg++; if (won) { a.per.ww++; a.per.mw++; }
    const before = a.rating;
    if (rankOk) {
      a.rgames++;
      let score;
      if (isTeams) score = won ? 1 : 0;
      else if (g.colors.length > 2) score = (g.colors.length - 1 - g.winners.indexOf(me.i)) / (g.colors.length - 1); // FFA: 1st = 1, last = 0
      else score = won ? 1 : 0;
      const others = uniq.filter(x => x !== k);
      const exp = others.reduce((t, x) => t + 1 / (1 + Math.pow(10, (ensure(accounts[x]).rating - a.rating) / 400)), 0) / others.length;
      a.rating = Math.max(100, Math.round(a.rating + 24 * (score - exp)));
    }
    const dr = a.rating - before; a.per.wp += dr; a.per.mp += dr;
    a.hist = a.hist || []; a.hist.unshift({ ts: Date.now(), won: !!won, ranked: rankOk, dr, opp: uniq.filter(x => x !== k).map(x => accounts[x].u) }); if (a.hist.length > 30) a.hist.length = 30;
    checkAch(k); saveAcct(k); pushMe(k);
    sendKey(k, { t: 'gameres', won: !!won, ranked: rankOk, rating: a.rating, xp: a.xp, dr });
  });
}
function weekKey() { const d = new Date(); const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + '-W' + Math.ceil(((t - y0) / 864e5 + 1) / 7); }
function monthKey() { return new Date().toISOString().slice(0, 7); }
let lbCache = { at: 0, rows: [] }, lbCaches = {};
function leaderboard(kind) {
  kind = kind === 'weekly' || kind === 'monthly' ? kind : 'global';
  const c = lbCaches[kind]; if (c && Date.now() - c.at < 20000) return c.rows;
  const wk = weekKey(), mo = monthKey();
  let list = Object.keys(accounts).map(k => accounts[k]);
  let rows;
  if (kind === 'global') rows = list.filter(a => a.rgames > 0).sort((x, y) => y.rating - x.rating || y.wins - x.wins);
  else {
    const f = kind === 'weekly' ? ['w', 'wg', 'ww', 'wp', wk] : ['m', 'mg', 'mw', 'mp', mo];
    rows = list.filter(a => a.per && a.per[f[0]] === f[4] && a.per[f[1]] > 0).sort((x, y) => y.per[f[2]] - x.per[f[2]] || y.per[f[3]] - x.per[f[3]] || y.rating - x.rating);
    rows = rows.map(a => ({ a, _pw: a.per[f[2]], _pg: a.per[f[1]] }));
  }
  rows = rows.slice(0, 100).map((x, i) => { const a = x.a || x; const _pw = x._pw, _pg = x._pg; return { n: i + 1, u: a.u, av: a.av || null, rating: a.rating, tier: tierOf(a.rating), wins: kind === 'global' ? a.wins : _pw, games: kind === 'global' ? a.games : _pg, losses: kind === 'global' ? Math.max(0, a.games - a.wins) : _pg - _pw, streak: a.ws || 0 }; });
  lbCaches[kind] = { at: Date.now(), rows }; return rows;
}

/* matchmaking queue: one pool, entries carry a mode.
   modes: '1v1' (2 players), '2v2' (4 players, teams 0+2 vs 1+3), 'ffa4' (4-player free-for-all). */
const QMODES = { '1v1': { n: 2, teams: false }, '2v2': { n: 4, teams: true }, 'ffa4': { n: 4, teams: false }, 'any': { n: 4, teams: false } };
const QSTART_MS = (+process.env.QSTART_SEC ? +process.env.QSTART_SEC : 20) * 1000; // a mode that cannot fill starts with the humans present after this wait
const GRACE_MS = (+process.env.GRACE_SEC ? +process.env.GRACE_SEC : 30) * 1000; // a disconnected human's turns are held this long before auto-play covers them
const queue = []; // {conn, k, name, ts, ip, av, mode}
function qRemove(conn) { const i = queue.findIndex(q => q.conn === conn); if (i >= 0) queue.splice(i, 1); }
function newRoom(opts) {
  const r = new Room(newCode(), { turnMs: TURN_MS, botMs: BOT_MS, graceMs: GRACE_MS, noBots: true, onChange: (x) => { reportMatch(x); rankMatch(x); } });
  r.onReportLog = onReportLog; rooms.set(r.code, r); Object.assign(r, opts || {}); return r;
}
function seat(r, q) {
  const prof = { acct: q.k ? accounts[q.k].u : null, av: q.av || (q.k && accounts[q.k].av) || null };
  const res = r.join(q.conn, q.name, null, prof); if (res.err) return false;
  q.conn.setRoom(r); q.conn.send({ t: 'joined', code: r.code, secret: res.player.secret, ice: ICE, matched: true }); r.sendAvs(q.conn); return true;
}
function blockedPair(A, B) { return !!(A.k && B.k && (accounts[A.k].blocked.includes(B.k) || accounts[B.k].blocked.includes(A.k))); }
function startMatch(group, mode, ranked) {
  const def = QMODES[mode] || QMODES['ffa4'];
  // shuffle seats so team composition (players 0+2 vs 1+3) is random
  const seats = group.slice();
  for (let i = seats.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); const t = seats[i]; seats[i] = seats[j]; seats[j] = t; }
  const r = newRoom({ ranked, mode: def.teams ? 'teams' : 'classic', matchMode: mode });
  seats.forEach(q => seat(r, q)); r.broadcast(); r.schedule();
  group.forEach(q => { try { q.conn.send({ t: 'matched', ranked, mode }); } catch (e) {} });
  setTimeout(() => { if (r.phase === 'lobby' && r.players.length >= 2) { r.handle(seats[0].conn, { t: 'start' }); } }, 3500);
}
function qTick() {
  const now = Date.now();
  let again = true;
  while (again) {
    again = false;
    // 1v1: pair two compatible players (rating window widens with wait)
    outer: for (let i = 0; i < queue.length; i++) for (let j = i + 1; j < queue.length; j++) {
      const A = queue[i], B = queue[j]; if (!A || !B) continue;
      if (A.mode !== '1v1' || B.mode !== '1v1') continue;
      if (A.k && A.k === B.k) continue;
      const wait = (now - Math.min(A.ts, B.ts)) / 1000, ra = A.k ? accounts[A.k].rating : 1000, rb = B.k ? accounts[B.k].rating : 1000;
      if (Math.abs(ra - rb) > 150 + 60 * wait) continue;
      if (blockedPair(A, B)) continue;
      const ranked = !!(A.k && B.k && A.ip !== B.ip);
      queue.splice(j, 1); queue.splice(i, 1);
      startMatch([A, B], '1v1', ranked);
      again = true; break outer;
    }
    if (again) continue;
    // group modes: gather 4 compatible players around the oldest waiter
    for (const mode of ['2v2', 'ffa4']) {
      const cand = queue.filter(q => q.mode === mode).sort((a, b) => a.ts - b.ts);
      if (cand.length < 4) continue;
      const A = cand[0], ra = A.k ? accounts[A.k].rating : 1000, wait = (now - A.ts) / 1000;
      const group = [A];
      for (let c = 1; c < cand.length && group.length < 4; c++) {
        const B = cand[c];
        if (B.k && group.some(g => g.k === B.k)) continue;
        const rb = B.k ? accounts[B.k].rating : 1000;
        if (Math.abs(ra - rb) > 150 + 60 * wait) continue;
        if (group.some(g => blockedPair(g, B))) continue;
        group.push(B);
      }
      if (group.length < 4) continue;
      const ranked = group.every(g => g.k) && group.every((g, gi) => group.every((h, hi) => hi <= gi || g.ip !== h.ip));
      group.forEach(g => queue.splice(queue.indexOf(g), 1));
      startMatch(group, mode, ranked);
      again = true;
    }
  }
  // no bot fill: queues wait for real players only, a match starts when the mode fills up
  // countdown start: a mode that cannot fill starts anyway with the humans present (2-4), so friends never wait forever
  for (const mode of ['2v2', 'ffa4', 'any']) {
    const cand = queue.filter(q => q.mode === mode).sort((a, b) => a.ts - b.ts);
    if (cand.length < 2 || now - cand[0].ts < QSTART_MS) continue;
    const group = [];
    for (const q of cand) {
      if (group.length >= 4) break;
      if (q.k && group.some(g => g.k === q.k)) continue;
      if (group.some(g => blockedPair(g, q))) continue;
      group.push(q);
    }
    if (group.length < 2) continue;
    const ranked = group.every(g => g.k) && group.every((g, gi) => group.every((h, hi) => hi <= gi || g.ip !== h.ip));
    group.forEach(g => queue.splice(queue.indexOf(g), 1));
    startMatch(group, 'ffa4', ranked); // partial groups always play free-for-all (teams need exactly 4)
  }
}
setInterval(qTick, 1000);
setInterval(() => { if (!queue.length) return; queue.forEach(q => { const same = queue.filter(x => x.mode === q.mode).sort((a, b) => a.ts - b.ts); const n = same.length; const startsIn = (q.mode !== '1v1' && n >= 2) ? Math.max(0, Math.ceil((QSTART_MS - (Date.now() - same[0].ts)) / 1000)) : null; try { q.conn.send({ t: 'qstat', n, waited: Math.round((Date.now() - q.ts) / 1000), names: same.slice(0, 4).map(x => x.name), startsIn }); } catch (e) {} }); }, 3000);

if (process.env.LUDO_TEST) global.__t = { rankMatch, accounts, rankPair };
const SOC = new Set(['prof', 'hello', 'me', 'fadd', 'facc', 'fdec', 'frem', 'fblock', 'funblock', 'invite', 'daily', 'qm', 'qcancel', 'lb']);
function handleSocial(conn, m, ip) {
  if (!SOC.has(m.t)) return false;
  const out = (o) => conn.send(Object.assign({ t: m.t + 'res' }, o));
  const a0 = readToken(m.token) && accounts[key(readToken(m.token))];
  if (m.t === 'qm') {
    qRemove(conn);
    const k = a0 ? key(a0.u) : null;
    if (k) for (let i = queue.length - 1; i >= 0; i--) if (queue[i].k === k) { try { queue[i].conn.send({ t: 'qcancelled' }); } catch (e) {} queue.splice(i, 1); } // same account on a second device: newest wins
    if (queue.length > 500) return out({ err: 'busy' }) || true;
    const mode = QMODES[m.mode] ? m.mode : '1v1';
    queue.push({ conn, k, name: String(m.name || 'Player').slice(0, 14), ts: Date.now(), ip, av: validAvatar(m.av), mode });
    conn.send({ t: 'qmres', ok: true, ranked: !!k, mode }); return true;
  }
  if (m.t === 'qcancel') { qRemove(conn); out({ ok: true }); return true; }
  if (m.t === 'lb') { const rows = leaderboard(m.kind); out({ kind: m.kind || 'global', rows, me: a0 ? rows.findIndex(r => r.u === a0.u) + 1 : 0 }); return true; }
  if (!a0) { out({ err: 'badtoken' }); return true; }
  const a = ensure(a0), k = key(a.u);
  if (m.t === 'prof') { const t = accounts[key(String(m.u || ''))]; if (!t) return out({ err: 'nouser' }) || true; out({ p: publicProfile(ensure(t)) }); return true; }
  if (m.t === 'hello') {
    if (conn.key && conn.key !== k) { const s = online.get(conn.key); if (s) s.delete(conn); }
    conn.key = k; if (!online.has(k)) online.set(k, new Set());
    const was = online.get(k).size > 0; online.get(k).add(conn);
    if (!was) pushPresence(a, true);
    conn.send(mePayload(a)); return true;
  }
  if (m.t === 'me') { conn.send(mePayload(a)); return true; }
  if (rated(k, 25, 60000)) { out({ err: 'rate' }); return true; }
  const lookup = (x) => { x = String(x || '').trim(); if (!x) return null; const up = x.toUpperCase(); if (/^[A-Z2-9]{6}$/.test(up) && codeIndex.has(up)) return codeIndex.get(up); return accounts[key(x)] ? key(x) : null; };
  const rm = (arr, x) => { const i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); };
  if (m.t === 'fadd') {
    const t = lookup(m.to); if (!t) return out({ err: 'nouser' }) || true;
    if (t === k) return out({ err: 'self' }) || true;
    const b = ensure(accounts[t]);
    if (b.blocked.includes(k) || a.blocked.includes(t)) return out({ err: 'blocked' }) || true;
    if (a.friends.includes(t)) return out({ err: 'already' }) || true;
    if (a.friends.length >= 100 || b.friends.length >= 100) return out({ err: 'limit' }) || true;
    if (a.outReq.length >= 30) return out({ err: 'limit' }) || true;
    if (a.inReq.includes(t)) { rm(a.inReq, t); rm(b.outReq, k); a.friends.push(t); b.friends.push(k); }
    else if (!a.outReq.includes(t)) { a.outReq.push(t); b.inReq.push(k); if (b.inReq.length > 50) b.inReq.shift(); }
    checkAch(k); checkAch(t); saveAcct(k); saveAcct(t); pushMe(k); pushMe(t); out({ ok: true, u: b.u }); return true;
  }
  const other = m.u ? key(String(m.u)) : null;
  if (m.t === 'facc') {
    if (!other || !a.inReq.includes(other) || !accounts[other]) return out({ err: 'none' }) || true;
    const b = ensure(accounts[other]); rm(a.inReq, other); rm(b.outReq, k);
    if (!a.friends.includes(other)) a.friends.push(other); if (!b.friends.includes(k)) b.friends.push(k);
    checkAch(k); checkAch(other); saveAcct(k); saveAcct(other); pushMe(k); pushMe(other); out({ ok: true }); return true;
  }
  if (m.t === 'fdec') { if (other && accounts[other]) { rm(a.inReq, other); rm(accounts[other].outReq || [], k); saveAcct(k); saveAcct(other); pushMe(other); } pushMe(k); out({ ok: true }); return true; }
  if (m.t === 'frem') { if (other && accounts[other]) { const b = ensure(accounts[other]); rm(a.friends, other); rm(b.friends, k); saveAcct(k); saveAcct(other); pushMe(other); } pushMe(k); out({ ok: true }); return true; }
  if (m.t === 'fblock') {
    if (!other || !accounts[other] || other === k) return out({ err: 'none' }) || true;
    const b = ensure(accounts[other]); [a.friends, a.inReq, a.outReq].forEach(l => rm(l, other)); [b.friends, b.inReq, b.outReq].forEach(l => rm(l, k));
    if (!a.blocked.includes(other)) a.blocked.push(other);
    saveAcct(k); saveAcct(other); pushMe(k); pushMe(other); out({ ok: true }); return true;
  }
  if (m.t === 'funblock') { rm(a.blocked, other); saveAcct(k); pushMe(k); out({ ok: true }); return true; }
  if (m.t === 'invite') {
    const t = other; if (!t || !accounts[t] || !a.friends.includes(t)) return out({ err: 'notfriend' }) || true;
    if (rated(k + ':inv', 8, 60000)) return out({ err: 'rate' }) || true;
    const r = rooms.get(String(m.code || '').toUpperCase());
    if (!r || r.phase !== 'lobby' || !r.players.some(p => p.acct && key(p.acct) === k)) return out({ err: 'noroom' }) || true;
    if (!isOn(t)) return out({ err: 'offline' }) || true;
    sendKey(t, { t: 'invite', from: a.u, av: a.av || null, code: r.code });
    out({ ok: true }); return true;
  }
  if (m.t === 'daily') {
    if (a.lastDay === today()) return out({ err: 'claimed' }) || true;
    a.streak = a.lastDay === yesterday() ? a.streak + 1 : 1; a.lastDay = today();
    const gain = 20 + Math.min(a.streak, 7) * 5; a.xp += gain;
    checkAch(k); saveAcct(k); pushMe(k); out({ ok: true, gain, streak: a.streak }); return true;
  }
  return true;
}

wss.on('connection', (ws, req) => {
  const ip = String((req.headers['x-forwarded-for'] || req.socket.remoteAddress || '')).split(',')[0].trim();
  let room = null;
  const conn = { send: (o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); }, close: () => ws.close(), setRoom: (r) => { room = r; } };
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  let last = 0, burst = 0;

  ws.on('message', (raw) => {
    const now = Date.now();
    const isRtc = raw.length < 9000 && raw.indexOf('"rtc"') > 0 && raw.indexOf('"t":"rtc"') >= 0;
    if (!isRtc && !process.env.LUDO_TEST) { if (now - last < 1000) burst++; else burst = 0; last = now; if (burst > 20) return; }
    let m; try { m = JSON.parse(raw.toString()); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    if (raw.length > 2000 && !(m.t === 'google' || m.t === 'create' || m.t === 'join' || m.t === 'register' || m.t === 'setavatar' || m.t === 'rtc')) return;

    if (m.t === 'google') {
      if (authLimited(ip)) return conn.send({ t: 'auth', op: 'google', err: 'rate' });
      googleVerify(m.credential).then((j) => {
        if (!j) return conn.send({ t: 'auth', op: 'google', err: 'google' });
        if (!Object.keys(accounts).some((k) => accounts[k].gsub === j.sub) && Object.keys(accounts).length >= MAX_ACCOUNTS) return conn.send({ t: 'auth', op: 'google', err: 'full' });
        const a = googleAccount(j); if (!a) return conn.send({ t: 'auth', op: 'google', err: 'google' });
        conn.send({ t: 'auth', op: 'google', ok: true, user: a.u, token: mkToken(a.u), av: a.av || null });
      });
      return;
    }
    if (m.t === 'register' || m.t === 'login' || m.t === 'setavatar') {
      const out = (o) => conn.send(Object.assign({ t: 'auth', op: m.t }, o));
      if (authLimited(ip)) return out({ err: 'rate' });
      if (m.t === 'setavatar') {
        const u = readToken(m.token); if (!u) return out({ err: 'badtoken' });
        const av = m.av === '' ? null : validAvatar(m.av); if (m.av && !av) return out({ err: 'badavatar' });
        if (accounts[key(u)]) { accounts[key(u)].av = av; saveAcct(key(u)); }
        return out({ ok: true, user: u, av });
      }
      let u = String(m.user || '').trim(); const pw = String(m.pass || '');
      let email = String(m.email || '').trim().toLowerCase();
      if (m.t === 'login' && u.indexOf('@') > 0) { const ek = Object.keys(accounts).find(x => accounts[x].em === u.toLowerCase()); if (!ek) return out({ err: 'nouser' }); u = accounts[ek].u; }
      if (!UNAME.test(u)) return out({ err: 'badname' });
      if (pw.length > 64 || !pw.length || (m.t === 'register' && pw.length < 6)) return out({ err: 'badpass' });
      const a = accounts[key(u)];
      if (m.t === 'register') {
        if (!EMAIL_RE.test(email) || email.length > 120) return out({ err: 'bademail' });
        if (a) return out({ err: 'taken' });
        if (Object.keys(accounts).some(x => accounts[x].em === email)) return out({ err: 'emailtaken' });
        if (Object.keys(accounts).length >= MAX_ACCOUNTS) return out({ err: 'full' });
        const salt = crypto.randomBytes(16).toString('hex'), av = validAvatar(m.av);
        accounts[key(u)] = { u, em: email, salt, h: hashPw(pw, salt), av, created: Date.now() }; ensure(accounts[key(u)]); saveAcct(key(u));
        return out({ ok: true, user: u, token: mkToken(u), av });
      }
      if (!a) return out({ err: 'nouser' });
      const h = Buffer.from(hashPw(pw, a.salt)), e = Buffer.from(a.h);
      if (h.length !== e.length || !crypto.timingSafeEqual(h, e)) return out({ err: 'wrongpass' });
      return out({ ok: true, user: a.u, token: mkToken(a.u), av: a.av || null });
    }

    if (handleSocial(conn, m, ip)) return;

    if (m.t === 'create' || m.t === 'join' || m.t === 'resume') {
      if (room) return;
      let r, res;
      if (m.t === 'create') {
        r = newRoom({});
        res = r.join(conn, m.name, verifyTicket(m.ticket), profile(m));
      } else {
        r = rooms.get(String(m.code || '').toUpperCase().trim());
        if (!r) return conn.send({ t: 'error', code: m.t === 'resume' ? 'noresume' : 'noroom' });
        res = m.t === 'join' ? r.join(conn, m.name, verifyTicket(m.ticket), profile(m)) : r.resume(conn, String(m.secret || ''));
      }
      if (res.err) { if (m.t === 'create') rooms.delete(r.code); return conn.send({ t: 'error', code: res.err }); }
      room = r;
      conn.send({ t: 'joined', code: r.code, secret: res.player.secret, ice: ICE });
      r.sendAvs(conn);
      r.broadcast(); r.schedule();
      return;
    }
    if (room) {
      room.handle(conn, m);
      if (m.t === 'leave' || m.t === 'kicked') room = null;
    }
  });
  ws.on('close', () => {
    qRemove(conn);
    if (conn.key) { const st = online.get(conn.key); if (st) { st.delete(conn); if (!st.size && accounts[conn.key]) pushPresence(accounts[conn.key], false); } }
    if (room) room.disconnect(conn);
  });
});

setInterval(() => { wss.clients.forEach(ws => { if (!ws.isAlive) return ws.terminate(); ws.isAlive = false; ws.ping(); }); }, 10000);
setInterval(() => {
  const now = Date.now();
  for (const [c, r] of rooms) if (r.isEmpty() && now - r.touched > 15 * 60 * 1000) { r.destroy(); rooms.delete(c); }
}, 60000);

Promise.race([loadAccounts(), new Promise(r => setTimeout(r, 9000))]).then(() => { Object.keys(accounts).forEach(k => ensure(accounts[k])); server.listen(PORT, () => console.log('Ludo server on :' + PORT)); });
