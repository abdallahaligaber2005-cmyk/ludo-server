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

  /* ---------- chat safety ---------- */
  var REACTS = 8;
  var BAD_LATIN = ['fuck', 'shit', 'bitch', 'cunt', 'whore', 'slut', 'bastard', 'faggot', 'nigg', 'pussy', 'asshole', 'motherfuck'];
  var BAD_LATIN_EXACT = ['dick', 'ass', 'cock', 'sex'];
  var BAD_AR = ['كسمك', 'كس', 'كسم', 'خول', 'شرموط', 'شرموطه', 'عرص', 'متناك', 'منيوك', 'زب', 'طيز', 'قحبه', 'ابن الكلب', 'ابن المتناكه', 'متناكه', 'ملعون', 'بنت الكلب', 'كلب', 'حمار', 'غبي'];
  function normAr(s) {
    return s.replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  }
  function normLatin(s) {
    return s.toLowerCase().replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
  }
  var BAD_AR_N = BAD_AR.map(normAr);
  function badToken(tok) {
    var a = normAr(tok).replace(/[^\u0621-\u064A]/g, '');
    if (a && BAD_AR_N.indexOf(a) >= 0) return true;
    var l = normLatin(tok);
    if (l.length < 3) return false;
    for (var i = 0; i < BAD_LATIN.length; i++) if (l.indexOf(BAD_LATIN[i].replace(/(.)\1+/g, '$1')) >= 0) return true;
    return BAD_LATIN_EXACT.indexOf(l) >= 0;
  }
  function filterText(text) {
    var parts = String(text).split(/(\s+)/), out = '';
    for (var i = 0; i < parts.length; i++) out += (/^\s+$/.test(parts[i]) || !parts[i]) ? parts[i] : (badToken(parts[i]) ? '***' : parts[i]);
    return out;
  }
  function cleanChat(t) {
    t = String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();
    return t.slice(0, 120);
  }
  function validAvatar(a) {
    if (typeof a !== 'string' || !a) return null;
    if (a.length <= 8 && a.indexOf('e:') === 0) return a;            // preset emoji avatar "e:🦁"
    if (/^a:[a-z]{2,8}$/.test(a)) return a;                           // illustrated preset avatar "a:fox"
    if (a.length <= 16000 && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(a)) return a;
    return null;
  }

  function Room(code, opts) {
    opts = opts || {};
    this.code = code;
    this.mode = opts.mode === 'teams' ? 'teams' : 'classic';
    this.matchMode = opts.matchMode || null;   // '1v1' | '2v2' | 'ffa4' | null (private/custom)
    this.turnMs = opts.turnMs || 45000;
    this.graceMs = opts.graceMs || 8000;
    this.botMs = opts.botMs || 900;
    this.autoMs = opts.autoMs || 1000;
    this.noBots = !!opts.noBots;  // online rooms: real players only, the host can never add bots
    this.players = [];
    this.phase = 'lobby';
    this.game = null;
    this.timer = null;
    this.turnEnds = 0;
    this.touched = Date.now();
    this.onChange = opts.onChange || null;
    this.chat = [];
    this.chatId = 0;
    this.avSig = '';
  }

  Room.prototype.humans = function () { return this.players.filter(function (p) { return !p.bot; }); };
  Room.prototype.connectedHumans = function () { return this.players.filter(function (p) { return !p.bot && p.conn; }); };
  Room.prototype.isEmpty = function () { return this.connectedHumans().length === 0; };
  Room.prototype.hostIdx = function () {
    for (var i = 0; i < this.players.length; i++) if (!this.players[i].bot) return i;
    return -1;
  };

  Room.prototype.join = function (conn, name, userId, prof) {
    if (this.phase !== 'lobby') return { err: 'started' };
    var dup = this.byConn(conn); if (dup) return { player: dup }; // same socket joining twice: reuse the seat, never duplicate it
    if (this.players.length >= MAX) return { err: 'full' };
    prof = prof || {};
    var av = validAvatar(prof.av);
    var p = { name: cleanName(prof.acct || name, 'Player ' + (this.players.length + 1)), secret: rid(24), bot: false, conn: conn, userId: userId ? String(userId).slice(0, 64) : null,
      acct: prof.acct || null, av: av, avId: av ? rid(6) : null, hits: [], rhits: [], reporters: {}, mutedUntil: 0 };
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
    p.conn = null; p.voice = false; this.touched = Date.now();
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
        if (this.noBots) return this.err(conn, 'nobots');
        if (this.players.length >= MAX) return this.err(conn, 'full');
        var n = this.players.filter(function (x) { return x.bot; }).length + 1;
        this.players.push({ name: 'Bot ' + n, bot: true, conn: null, av: 'e:' + ['🤖', '👾', '🧠'][(n - 1) % 3], avId: 'bot' + ((n - 1) % 3) });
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
        this.onChat(p, idx, m);
        return;
      case 'react':
        this.onReact(p, idx, m);
        return;
      case 'report':
        this.onReport(p, idx, m);
        return;
      case 'ping':
        this.sendTo(conn, { t: 'pong' });
        return;
      case 'vjoin': p.voice = true; break;
      case 'sync': this.sendTo(conn, { t: 'state', s: this.view(idx) }); break;
      case 'vleave': p.voice = false; break;
      case 'rtc':
        var tp = this.players[m.to | 0];
        if (!p.voice || !tp || tp === p || !tp.voice || !tp.conn || !m.d || typeof m.d !== 'object') return;
        if (JSON.stringify(m.d).length > 8000) return;
        this.sendTo(tp.conn, { t: 'rtc', from: idx, d: m.d });
        return;
      default:
        return;
    }
    this.broadcast(); this.schedule();
  };

  Room.prototype.sendChat = function (obj) {
    for (var i = 0; i < this.players.length; i++) if (this.players[i].conn) this.sendTo(this.players[i].conn, obj);
  };
  Room.prototype.onChat = function (p, idx, m) {
    var now = Date.now();
    if (p.mutedUntil > now) return this.err(p.conn, 'muted');
    p.hits = p.hits.filter(function (x) { return now - x < 10000; });
    if (p.hits.length && now - p.hits[p.hits.length - 1] < 1000) return this.err(p.conn, 'slow');
    if (p.hits.length >= 5) return this.err(p.conn, 'slow');
    var text = cleanChat(m.text);
    if (!text) return;
    p.hits.push(now);
    var msg = { id: ++this.chatId, i: idx, name: p.name, text: filterText(text), ts: now };
    this.chat.push(msg); if (this.chat.length > 40) this.chat.shift();
    this.sendChat({ t: 'chat', m: msg });
  };
  Room.prototype.onReact = function (p, idx, m) {
    var now = Date.now(), e = m.e | 0;
    if (e < 0 || e >= REACTS || p.mutedUntil > now) return;
    p.rhits = p.rhits.filter(function (x) { return now - x < 6000; });
    if (p.rhits.length >= 4) return;
    p.rhits.push(now);
    this.sendChat({ t: 'react', i: idx, e: e });
  };
  Room.prototype.onReport = function (p, idx, m) {
    var k = m.i | 0, tp = this.players[k];
    if (!tp || tp.bot || k === idx) return;
    tp.reporters = tp.reporters || {};
    tp.reporters[p.secret] = 1;
    var need = Math.max(1, Math.min(2, this.humans().length - 1));
    if (Object.keys(tp.reporters).length >= need) { tp.mutedUntil = Date.now() + 10 * 60 * 1000; tp.reporters = {}; }
    if (this.onReportLog) this.onReportLog(this, p, tp, String(m.why || '').slice(0, 60));
    this.sendTo(p.conn, { t: 'info', code: 'reported' });
  };
  Room.prototype.avatars = function () {
    var o = {};
    this.players.forEach(function (p) { if (p.avId && p.av) o[p.avId] = p.av; });
    return o;
  };
  Room.prototype.sendAvs = function (conn) {
    this.sendTo(conn, { t: 'avs', m: this.avatars() });
    this.sendTo(conn, { t: 'chathist', list: this.chat });
  };

  Room.prototype.leave = function (p) {
    var i = this.players.indexOf(p);
    var conn = p.conn;
    if (this.phase === 'lobby') {
      this.players.splice(i, 1);
    } else {
      // keep the seat, a bot takes over so the others can finish
      p.leftAcct = p.acct || null; p.bot = true; p.conn = null; p.secret = null; p.voice = false;
    }
    if (conn) this.sendTo(conn, { t: 'left' });
    this.broadcast(); this.schedule();
  };

  Room.prototype.start = function () {
    // humans first keep their order; game players = lobby players in order
    this.game = E.newGame(this.players.length, { teams: this.mode === 'teams' });
    this.phase = 'playing';
    this.matchId = this.code + '-' + Date.now().toString(36) + '-' + rid(6); this.reported = false;
  };

  Room.prototype.afterAction = function () {
    if (this.game.phase === 'over') this.phase = 'over';
    this.broadcast(); this.schedule();
  };

  Room.prototype.sendTo = function (conn, obj) { try { conn.send(obj); } catch (e) {} };
  Room.prototype.err = function (conn, code) { this.sendTo(conn, { t: 'error', code: code }); };

  Room.prototype.view = function (idx) {
    var g = this.game, self = this;
    var out = {
      code: this.code, ranked: !!this.ranked, mode: this.mode, matchMode: this.matchMode, phase: this.phase, you: idx, host: this.hostIdx(),
      players: this.players.map(function (p, i) {
        return { name: p.name, bot: !!p.bot, online: !!p.bot || !!p.conn, color: g ? g.colors[i] : null, av: p.avId || null, acct: !!p.acct, v: !!p.voice };
      }),
      now: Date.now(), turnEnds: this.turnEnds
    };
    if (g) {
      out.game = {
        colors: g.colors, pos: g.pos, turn: g.turn, dice: g.dice, phase: g.phase, teams: !!g.teams,
        winners: g.winners, seq: g.seq, last: g.last,
        legal: (g.turn === idx) ? E.legalMoves(g) : []
      };
    }
    return out;
  };

  Room.prototype.broadcast = function () {
    var sig = this.players.map(function (p) { return p.avId || '-'; }).join(',');
    if (sig !== this.avSig) {
      this.avSig = sig;
      var av = this.avatars();
      for (var j = 0; j < this.players.length; j++) if (this.players[j].conn) this.sendTo(this.players[j].conn, { t: 'avs', m: av });
    }
    for (var i = 0; i < this.players.length; i++) {
      var p = this.players[i];
      if (p.conn) this.sendTo(p.conn, { t: 'state', s: this.view(i) });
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
    else if (p.conn && g.phase === 'move' && this.onlyChoice(g)) delay = this.autoMs;
    else if (!p.conn) delay = this.graceMs;
    else { delay = this.turnMs; this.turnEnds = Date.now() + delay; }
    this.timer = setTimeout(function () { self.autoplay(); }, delay);
    if (this.turnEnds) {
      // let clients know the deadline (state already broadcast before schedule, so resend)
      this.broadcast();
    }
  };

  // true when every legal move is equivalent (one legal move, or tokens sharing one square): nothing to choose
  Room.prototype.onlyChoice = function (g) {
    var mv = E.legalMoves(g);
    if (!mv.length) return false;
    var pos = g.pos[g.turn], first = pos[mv[0]];
    for (var i = 1; i < mv.length; i++) if (pos[mv[i]] !== first) return false;
    return true;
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

  return { Room: Room, rid: rid, cleanName: cleanName, filterText: filterText, validAvatar: validAvatar, REACTS: REACTS, MAX: MAX, MIN: MIN };
});
