/* Room logic shared by the Node server and the offline "play vs computer" mode.
   A "conn" is any object with send(obj). Server is authoritative: clients only
   send intents (roll, move), the room validates them against the engine. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.LudoRoom = factory(root.LudoEngine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';

  var MAX = 4, MIN = 2;

  function rid(n) {
    var s = '', a = 'abcdefghijklmnopqrstuvwxyz0123456789';
    for (var i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)];
    return s;
  }
  function cleanName(n, fallback) {
    n = String(n == null ? '' : n).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14);
    return n || fallback;
  }

  var BAD = /(fuck|shit|bitch|asshole|dick|cunt|porn|\u0643\u0633\u0645|\u0634\u0631\u0645\u0648\u0637|\u0645\u062a\u0646\u0627\u0643|\u0639\u0631\u0635|\u062e\u0648\u0644|\u0644\u0648\u0637\u064a|\u0627\u0628\u0646 \u0627\u0644\u0643\u0644\u0628|\u0642\u062d\u0628)/gi;
  var REACTS = ['\uD83D\uDC4D', '\uD83D\uDE02', '\uD83D\uDE2E', '\uD83D\uDD25', '\uD83D\uDC4F', '\uD83D\uDE2D', '\u2764\uFE0F', '\uD83C\uDFB2'];
  function cleanAvatar(a) {
    if (typeof a !== 'string') return null;
    if (/^e:\d{1,2}$/.test(a)) return a;
    if (a.length <= 14000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(a)) return a;
    return null;
  }
  function cleanText(t) {
    t = String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
    return t.replace(BAD, '***');
  }

  function Room(code, opts) {
    opts = opts || {};
    this.code = code;
    this.turnMs = opts.turnMs || 45000;
    this.graceMs = opts.graceMs || 8000;
    this.botMs = opts.botMs || 900;
    this.players = [];
    this.phase = 'lobby';
    this.game = null;
    this.timer = null;
    this.turnEnds = 0;
    this.touched = Date.now();
    this.onChange = opts.onChange || null;
  }

  Room.prototype.humans = function () { return this.players.filter(function (p) { return !p.bot; }); };
  Room.prototype.connectedHumans = function () { return this.players.filter(function (p) { return !p.bot && p.conn; }); };
  Room.prototype.isEmpty = function () { return this.connectedHumans().length === 0; };
  Room.prototype.hostIdx = function () {
    for (var i = 0; i < this.players.length; i++) if (!this.players[i].bot) return i;
    return -1;
  };

  Room.prototype.join = function (conn, name, userId, avatar) {
    if (this.phase !== 'lobby') return { err: 'started' };
    if (this.players.length >= MAX) return { err: 'full' };
    var p = { name: cleanName(name, 'Player ' + (this.players.length + 1)), secret: rid(24), bot: false, conn: conn, userId: userId ? String(userId).slice(0, 64) : null, avatar: cleanAvatar(avatar), lastChat: 0, lastReact: 0, rosterSig: null };
    this.players.push(p);
    this.touched = Date.now();
    return { player: p };
  };

  Room.prototype.resume = function (conn, secret) {
    for (var i = 0; i < this.players.length; i++) {
      var p = this.players[i];
      if (!p.bot && p.secret === secret) {
        if (p.conn && p.conn !== conn && p.conn.close) { try { p.conn.close(); } catch (e) {} }
        p.conn = conn; this.touched = Date.now();
        return { player: p };
      }
    }
    return { err: 'noresume' };
  };

  Room.prototype.disconnect = function (conn) {
    var p = this.byConn(conn);
    if (!p) return;
    p.conn = null; this.touched = Date.now();
    if (this.phase === 'lobby') {
      this.players.splice(this.players.indexOf(p), 1);
    }
    this.broadcast(); this.schedule();
  };

  Room.prototype.byConn = function (conn) {
    for (var i = 0; i < this.players.length; i++) if (this.players[i].conn === conn) return this.players[i];
    return null;
  };

  Room.prototype.handle = function (conn, m) {
    var p = this.byConn(conn);
    if (!p) return;
    this.touched = Date.now();
    var idx = this.players.indexOf(p);
    switch (m.t) {
      case 'addBot':
        if (this.phase !== 'lobby' || idx !== this.hostIdx()) return;
        if (this.players.length >= MAX) return this.err(conn, 'full');
        var n = this.players.filter(function (x) { return x.bot; }).length + 1;
        this.players.push({ name: 'Bot ' + n, bot: true, conn: null });
        break;
      case 'kick':
        if (this.phase !== 'lobby' || idx !== this.hostIdx()) return;
        var k = m.i | 0;
        if (k > 0 && k < this.players.length && k !== idx) {
          var kp = this.players[k];
          if (kp.conn) { this.sendTo(kp.conn, { t: 'kicked' }); }
          this.players.splice(k, 1);
        }
        break;
      case 'start':
        if (this.phase !== 'lobby' || idx !== this.hostIdx()) return;
        if (this.players.length < MIN) return this.err(conn, 'need2');
        this.start();
        break;
      case 'roll':
        if (this.phase !== 'playing' || this.game.turn !== idx || this.game.phase !== 'roll') return;
        E.roll(this.game);
        this.afterAction();
        return;
      case 'move':
        if (this.phase !== 'playing' || this.game.turn !== idx || this.game.phase !== 'move') return;
        if (!E.move(this.game, m.i | 0)) return this.err(conn, 'illegal');
        this.afterAction();
        return;
      case 'rematch':
        if (this.phase !== 'over' || idx !== this.hostIdx()) return;
        this.phase = 'lobby'; this.game = null; this.matchId = null; this.reported = false;
        break;
      case 'leave':
        this.leave(p);
        return;
      case 'chat':
        var tx = cleanText(m.text), nowt = Date.now();
        if (!tx || nowt - p.lastChat < 1200) return;
        p.lastChat = nowt;
        this.toAll({ t: 'chat', i: idx, name: p.name, text: tx, ts: nowt });
        return;
      case 'react':
        if (REACTS.indexOf(m.e) < 0 || Date.now() - p.lastReact < 700) return;
        p.lastReact = Date.now();
        this.toAll({ t: 'react', i: idx, e: m.e });
        return;
      case 'report':
        if (m.i !== idx && this.players[m.i | 0] && !this.players[m.i | 0].bot) {
          this.reports = this.reports || {}; var rk = m.i | 0;
          this.reports[rk] = (this.reports[rk] || 0) + 1;
          if (typeof console !== 'undefined' && console.log) console.log('report room', this.code, 'player', rk, 'count', this.reports[rk]);
        }
        this.sendTo(conn, { t: 'reported' });
        return;
      case 'avatar':
        p.avatar = cleanAvatar(m.a); if (m.name) p.name = cleanName(m.name, p.name);
        break;
      case 'ping':
        this.sendTo(conn, { t: 'pong' });
        return;
      default:
        return;
    }
    this.broadcast(); this.schedule();
  };

  Room.prototype.leave = function (p) {
    var i = this.players.indexOf(p);
    var conn = p.conn;
    if (this.phase === 'lobby') {
      this.players.splice(i, 1);
    } else {
      // keep the seat, a bot takes over so the others can finish
      p.bot = true; p.conn = null; p.secret = null;
    }
    if (conn) this.sendTo(conn, { t: 'left' });
    this.broadcast(); this.schedule();
  };

  Room.prototype.start = function () {
    // humans first keep their order; game players = lobby players in order
    this.game = E.newGame(this.players.length);
    this.phase = 'playing';
    this.matchId = this.code + '-' + Date.now().toString(36) + '-' + rid(6); this.reported = false;
  };

  Room.prototype.afterAction = function () {
    if (this.game.phase === 'over') this.phase = 'over';
    this.broadcast(); this.schedule();
  };

  Room.prototype.toAll = function (obj) {
  for (var i = 0; i < this.players.length; i++) if (this.players[i].conn) this.sendTo(this.players[i].conn, obj);
};

Room.prototype.sendTo = function (conn, obj) { try { conn.send(obj); } catch (e) {} };
  Room.prototype.err = function (conn, code) { this.sendTo(conn, { t: 'error', code: code }); };

  Room.prototype.view = function (idx) {
    var g = this.game, self = this;
    var out = {
      code: this.code, phase: this.phase, you: idx, host: this.hostIdx(),
      players: this.players.map(function (p, i) {
        return { name: p.name, bot: !!p.bot, online: !!p.bot || !!p.conn, color: g ? g.colors[i] : null };
      }),
      now: Date.now(), turnEnds: this.turnEnds
    };
    if (g) {
      out.game = {
        colors: g.colors, pos: g.pos, turn: g.turn, dice: g.dice, phase: g.phase,
        winners: g.winners, seq: g.seq, last: g.last,
        legal: (g.turn === idx) ? E.legalMoves(g) : []
      };
    }
    return out;
  };

  Room.prototype.broadcast = function () {
    var sig = this.players.map(function (q) { return q.name + '|' + (q.avatar ? q.avatar.length + q.avatar.slice(-12) : ''); }).join('~');
    for (var i = 0; i < this.players.length; i++) {
      var p = this.players[i];
      if (p.conn) {
        if (p.rosterSig !== sig) { p.rosterSig = sig; this.sendTo(p.conn, { t: 'roster', a: this.players.map(function (q) { return q.avatar || null; }) }); }
        this.sendTo(p.conn, { t: 'state', s: this.view(i) });
      }
    }
    if (this.onChange) this.onChange(this);
  };

  Room.prototype.schedule = function () {
    var self = this;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this.turnEnds = 0;
    if (this.phase !== 'playing') return;
    var g = this.game, p = this.players[g.turn], delay;
    if (p.bot) delay = this.botMs + Math.random() * 500;
    else if (!p.conn) delay = this.graceMs;
    else { delay = this.turnMs; this.turnEnds = Date.now() + delay; }
    this.timer = setTimeout(function () { self.autoplay(); }, delay);
    if (this.turnEnds) {
      // let clients know the deadline (state already broadcast before schedule, so resend)
      this.broadcast();
    }
  };

  Room.prototype.autoplay = function () {
    this.timer = null;
    if (this.phase !== 'playing') return;
    var g = this.game;
    if (g.phase === 'roll') E.roll(g);
    else {
      var c = E.botChoose(g);
      if (c != null) E.move(g, c);
    }
    this.afterAction();
  };

  Room.prototype.destroy = function () {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  };

  return { Room: Room, rid: rid, cleanName: cleanName, REACTS: REACTS, MAX: MAX, MIN: MIN };
});
