(function () {
  'use strict';
  var E = window.LudoEngine, R = window.LudoRoom;
  var $ = function (id) { return document.getElementById(id); };
  var NS = 'http://www.w3.org/2000/svg';
  var COLORS = ['#ef4444', '#22c55e', '#facc15', '#3b82f6'];
  var COLORS_DARK = ['#b91c1c', '#15803d', '#a16207', '#1d4ed8'];

  /* ---------- i18n ---------- */
  var I = {
    ar: {
      yourName: 'اسمك', createRoom: 'إنشاء غرفة', join: 'دخول', or: 'أو', playBots: 'العب ضد الكمبيوتر',
      server: 'إعدادات السيرفر', serverHint: 'عنوان سيرفر اللعبة للعب أونلاين مع أصحابك، مثال: wss://اسم-السيرفر.onrender.com أو ws://192.168.1.20:8080',
      howManyBots: 'كام لاعب كمبيوتر؟', lobby: 'غرفة الانتظار', roomCode: 'كود الغرفة', share: 'شارك الكود',
      addBot: 'أضف كمبيوتر', start: 'ابدأ اللعب', waitHost: 'مستني صاحب الغرفة يبدأ اللعبة…',
      host: 'صاحب الغرفة', bot: 'كمبيوتر', you: 'أنت', home: 'الرئيسية', again: 'العب تاني', waitAgain: 'مستني صاحب الغرفة',
      yourTurnRoll: 'دورك، ارمي النرد', yourTurnMove: 'اختار الحجر اللي هتحركه', turnOf: 'دور', waiting: 'بيلعب…',
      rolled: 'طلع', noMove: 'مفيش حركة متاحة', tripleSix: 'ثلاث ستات ورا بعض، الدور ضاع',
      captured: 'أكلت حجر!', finished: 'حجر وصل البيت!', extra: 'دور إضافي',
      connecting: 'بيتصل بالسيرفر…', waking: 'السيرفر بيصحى (ممكن ياخد دقيقة)…', reconnecting: 'انقطع الاتصال، بحاول أرجع…', connFail: 'مش قادر أوصل للسيرفر. اتأكد من العنوان في إعدادات السيرفر.',
      noServer: 'اكتب عنوان السيرفر الأول (إعدادات السيرفر).', noroom: 'الغرفة مش موجودة', full: 'الغرفة مليانة', started: 'اللعبة بدأت بالفعل',
      noresume: 'الغرفة انتهت', need2: 'لازم لاعبين على الأقل', illegal: 'حركة غير مسموحة', kicked: 'تم إخراجك من الغرفة',
      enterCode: 'اكتب كود الغرفة (4 حروف)', winner: 'الفائز', gameOver: 'انتهت اللعبة', place: 'المركز',
      copied: 'اتنسخ الكود', shareMsg: 'تعالى العب لودو معايا! كود الغرفة: ', srvOk: 'السيرفر شغال ✓', srvBad: 'السيرفر مش بيرد', srvChecking: 'بيجرب الاتصال…',
      finTxt: 'وصل', leaveQ: 'تخرج من اللعبة؟ كمبيوتر هيكمل مكانك.', offline: 'بدون إنترنت', you2: '(أنت)'
    },
    en: {
      yourName: 'Your name', createRoom: 'Create room', join: 'Join', or: 'or', playBots: 'Play vs computer',
      server: 'Server settings', serverHint: 'Game server address for online play with friends, e.g. wss://your-name.onrender.com or ws://192.168.1.20:8080',
      howManyBots: 'How many computer players?', lobby: 'Lobby', roomCode: 'Room code', share: 'Share code',
      addBot: 'Add bot', start: 'Start game', waitHost: 'Waiting for the host to start…',
      host: 'Host', bot: 'Bot', you: 'You', home: 'Home', again: 'Play again', waitAgain: 'Waiting for host',
      yourTurnRoll: 'Your turn, roll the dice', yourTurnMove: 'Pick a token to move', turnOf: 'Turn:', waiting: 'is playing…',
      rolled: 'Rolled', noMove: 'No move available', tripleSix: 'Three sixes in a row, turn lost',
      captured: 'Captured a token!', finished: 'A token got home!', extra: 'Extra turn',
      connecting: 'Connecting…', waking: 'Server is waking up (up to a minute)…', reconnecting: 'Connection lost, reconnecting…', connFail: 'Cannot reach the server. Check the address in Server settings.',
      noServer: 'Enter the server address first (Server settings).', noroom: 'Room not found', full: 'Room is full', started: 'Game already started',
      noresume: 'That room has ended', need2: 'Need at least 2 players', illegal: 'Illegal move', kicked: 'You were removed from the room',
      enterCode: 'Enter the 4-letter room code', winner: 'Winner', gameOver: 'Game over', place: 'Place',
      copied: 'Code copied', shareMsg: 'Come play Ludo with me! Room code: ', srvOk: 'Server is up ✓', srvBad: 'Server not responding', srvChecking: 'Testing…',
      finTxt: 'home', leaveQ: 'Leave the game? A bot will take your place.', offline: 'Offline', you2: '(you)'
    }
  };
  var CN = { ar: ['أحمر', 'أخضر', 'أصفر', 'أزرق'], en: ['Red', 'Green', 'Yellow', 'Blue'] };

  var ls = window.localStorage;
  function get(k, d) { try { var v = ls.getItem('ludo.' + k); return v == null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { ls.setItem('ludo.' + k, v); } catch (e) {} }
  var lang = get('lang', (navigator.language || 'ar').toLowerCase().indexOf('ar') === 0 ? 'ar' : 'en');
  var theme = get('theme', 'dark');
  var sound = get('sound', '1') === '1';
  function t(k) { return (I[lang] && I[lang][k]) || k; }

  /* ---------- icons ---------- */
  var ICON = {
    moon: '<svg viewBox="0 0 24 24"><path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>',
    snd: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  /* ---------- toast / banner ---------- */
  var toastT;
  function toast(msg) { var el = $('toast'); el.textContent = msg; el.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.add('hidden'); }, 2600); }
  function banner(msg) { var el = $('banner'); if (msg) { el.textContent = msg; el.classList.remove('hidden'); } else el.classList.add('hidden'); }

  /* ---------- sound ---------- */
  var actx;
  function beep(freq, dur, type, vol, delay) {
    if (!sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain(), st = actx.currentTime + (delay || 0);
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.08, st); g.gain.exponentialRampToValueAtTime(0.0001, st + dur);
      o.connect(g); g.connect(actx.destination); o.start(st); o.stop(st + dur + 0.02);
    } catch (e) {}
  }
  var SFX = {
    roll: function () { for (var i = 0; i < 5; i++) beep(300 + Math.random() * 300, 0.05, 'square', 0.04, i * 0.06); },
    step: function () { beep(520, 0.05, 'triangle', 0.06); },
    cap: function () { beep(260, 0.12, 'sawtooth', 0.07); beep(160, 0.2, 'sawtooth', 0.07, 0.1); },
    home: function () { beep(660, 0.1, 'sine', 0.08); beep(880, 0.16, 'sine', 0.08, 0.1); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { beep(f, 0.2, 'sine', 0.09, i * 0.13); }); },
    turn: function () { beep(740, 0.08, 'sine', 0.06); beep(990, 0.1, 'sine', 0.06, 0.09); }
  };
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  /* ---------- applying settings ---------- */
  function applySettings() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.body.classList.toggle('light', theme === 'light');
    var mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = theme === 'light' ? '#eef1ff' : '#0f1222';
    document.querySelectorAll('[data-i]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i')); });
    $('b-again').textContent = t('again');
    ['tools-home', 'tools-lobby', 'tools-game'].forEach(buildTools);
    $('name').placeholder = t('yourName');
    ['b-bots-back', 'b-lobby-leave', 'b-game-leave'].forEach(function (id, i) { $(id).innerHTML = i === 0 ? ICON.back : ICON.close; });
    if ($('b-bots-back')) $('b-bots-back').innerHTML = '<span style="display:inline-block;transform:scaleX(' + (lang === 'ar' ? -1 : 1) + ')">' + ICON.back + '</span>';
    if (S.view) renderView();
  }
  function buildTools(id) {
    var el = $(id); if (!el) return;
    el.innerHTML = '';
    function mk(html, fn, label) { var b = document.createElement('button'); b.className = 'tbtn'; b.innerHTML = html; b.setAttribute('aria-label', label); b.onclick = fn; el.appendChild(b); }
    mk('<span style="font-size:13px;font-weight:800">' + (lang === 'ar' ? 'EN' : 'ع') + '</span>', function () { lang = lang === 'ar' ? 'en' : 'ar'; set('lang', lang); applySettings(); }, 'language');
    mk(theme === 'dark' ? ICON.sun : ICON.moon, function () { theme = theme === 'dark' ? 'light' : 'dark'; set('theme', theme); applySettings(); }, 'theme');
    mk(sound ? ICON.snd : ICON.mute, function () { sound = !sound; set('sound', sound ? '1' : '0'); applySettings(); }, 'sound');
  }

  /* ---------- screens ---------- */
  var screens = ['home', 'bots', 'lobby', 'game'];
  function show(n) { screens.forEach(function (s) { $('s-' + s).classList.toggle('hidden', s !== n); }); S.screen = n; }

  /* ---------- state ---------- */
  var S = { screen: 'home', view: null, net: null, mode: null, session: null };

  /* ---------- networking ---------- */
  function serverUrl() {
    var u = ($('server').value || '').trim();
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) u = u.replace(/^http/i, 'ws');
    if (!/^wss?:\/\//i.test(u)) u = (/^[\d.]+(:\d+)?$/.test(u) || /^localhost/.test(u) ? 'ws://' : 'wss://') + u;
    return u.replace(/\/$/, '');
  }

  function Net(url) {
    var self = this;
    this.url = url; this.ws = null; this.closed = false; this.tries = 0; this.queue = [];
    this.open = function () {
      if (self.closed) return;
      var ws;
      try { ws = new WebSocket(self.url); } catch (e) { return self.fail(); }
      self.ws = ws;
      var timeout = setTimeout(function () { try { ws.close(); } catch (e) {} }, 20000);
      ws.onopen = function () {
        clearTimeout(timeout);
        var was = self.tries; self.tries = 0; banner(''); clearInterval(self.ka); self.ka = setInterval(function () { self.send({ t: 'ping' }); }, 25000);
        var q = self.queue; self.queue = []; q.forEach(function (m) { self.send(m); });
        if (S.session && S.session.code && S.session.secret && !q.length) self.send({ t: 'resume', code: S.session.code, secret: S.session.secret });
      };
      ws.onmessage = function (ev) { var m; try { m = JSON.parse(ev.data); } catch (e) { return; } onMsg(m); };
      ws.onclose = function () { clearTimeout(timeout); if (!self.closed) self.fail(); };
      ws.onerror = function () {};
    };
    this.fail = function () {
      self.tries++;
      if (!S.session) { // first connect: a free host may be waking up (up to ~1 min), so retry a few times
        if (self.tries >= 9) { self.closed = true; banner(''); toast(t('connFail')); S.net = null; return; }
        banner(t('waking')); setTimeout(self.open, 5000); return;
      }
      banner(t('reconnecting'));
      if (self.tries > 40) { self.closed = true; S.net = null; S.session = null; set('session', ''); banner(''); toast(t('connFail')); goHome(); return; }
      setTimeout(self.open, Math.min(1000 * self.tries, 5000));
    };
    this.send = function (m) {
      if (self.ws && self.ws.readyState === 1) self.ws.send(JSON.stringify(m));
      else self.queue.push(m);
    };
    this.close = function () { self.closed = true; clearInterval(self.ka); try { self.ws.close(); } catch (e) {} };
    this.open();
  }

  function LocalNet() {
    var self = this;
    this.room = new R.Room('LOCAL', { turnMs: 3600000, botMs: 750 });
    this.conn = { send: function (o) { setTimeout(function () { onMsg(o); }, 0); } };
    this.send = function (m) {
      if (m.t === 'create') { var r = self.room.join(self.conn, m.name); self.conn.send({ t: 'joined', code: 'LOCAL', secret: r.player.secret }); self.room.broadcast(); return; }
      if (m.t === 'leave') { self.close(); S.session = null; goHome(); return; }
      self.room.handle(self.conn, m);
    };
    this.close = function () { self.room.destroy(); };
  }

  function sendNet(m) { if (S.net) S.net.send(m); }

  function onMsg(m) {
    if (m.t === 'joined') {
      S.session = { code: m.code, secret: m.secret };
      if (S.mode === 'online') set('session', JSON.stringify({ code: m.code, secret: m.secret, server: S.net && S.net.url }));
      return;
    }
    if (m.t === 'state') { onState(m.s); return; }
    if (m.t === 'error') {
      if (m.code === 'noresume') { S.session = null; set('session', ''); toast(t('noresume')); goHome(); return; }
      toast(t(m.code) || m.code);
      if (!S.session) { if (S.net) S.net.close(); S.net = null; }
      return;
    }
    if (m.t === 'kicked' || m.t === 'left') { if (m.t === 'kicked') toast(t('kicked')); goHome(); }
  }

  function goHome() {
    if (S.net) S.net.close();
    S.net = null; S.session = null; S.view = null; S.mode = null; set('session', '');
    anim.reset(); $('result').classList.add('hidden'); banner(''); show('home');
  }

  /* ---------- board ---------- */
  var PATH = [[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]];
  var COL = [[[7,1],[7,2],[7,3],[7,4],[7,5]], [[1,7],[2,7],[3,7],[4,7],[5,7]], [[7,13],[7,12],[7,11],[7,10],[7,9]], [[13,7],[12,7],[11,7],[10,7],[9,7]]];
  var YARD = [[0, 0], [9, 0], [9, 9], [0, 9]];
  var YSLOT = [[2, 2], [4, 2], [2, 4], [4, 4]];

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function star(parent, cx, cy, r, fill) {
    var pts = [];
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push((cx + Math.cos(a) * rr).toFixed(3) + ',' + (cy + Math.sin(a) * rr).toFixed(3)); }
    el('polygon', { points: pts.join(' '), fill: fill }, parent);
  }

  function drawBoard(svg, small) {
    svg.innerHTML = '';
    var defs = el('defs', {}, svg);
    COLORS.forEach(function (c, i) {
      var g = el('linearGradient', { id: 'g' + i + (small ? 's' : ''), x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
      el('stop', { offset: '0', 'stop-color': c }, g); el('stop', { offset: '1', 'stop-color': COLORS_DARK[i] }, g);
    });
    // quadrants
    YARD.forEach(function (y, i) {
      el('rect', { x: y[0] + 0.15, y: y[1] + 0.15, width: 5.7, height: 5.7, rx: 0.9, fill: 'url(#g' + i + (small ? 's' : '') + ')' }, svg);
      el('rect', { x: y[0] + 1, y: y[1] + 1, width: 4, height: 4, rx: 0.8, fill: 'rgba(255,255,255,.92)' }, svg);
      if (!small) YSLOT.forEach(function (s) { el('circle', { cx: y[0] + s[0], cy: y[1] + s[1], r: 0.62, fill: COLORS[i], opacity: 0.22 }, svg); });
    });
    // track cells
    var cellFill = 'var(--cell)', stroke = 'var(--cellline)';
    PATH.forEach(function (p, i) {
      var startOf = i % 13 === 0 ? i / 13 : -1;
      el('rect', { x: p[1] + 0.04, y: p[0] + 0.04, width: 0.92, height: 0.92, rx: 0.16, fill: startOf >= 0 ? COLORS[startOf] : cellFill, stroke: stroke, 'stroke-width': 0.04 }, svg);
      if (i % 13 === 8 && !small) star(svg, p[1] + 0.5, p[0] + 0.5, 0.36, '#9aa0c8');
      if (startOf >= 0 && !small) star(svg, p[1] + 0.5, p[0] + 0.5, 0.3, 'rgba(255,255,255,.85)');
    });
    COL.forEach(function (cells, i) {
      cells.forEach(function (p) { el('rect', { x: p[1] + 0.04, y: p[0] + 0.04, width: 0.92, height: 0.92, rx: 0.16, fill: COLORS[i], opacity: 0.88 }, svg); });
    });
    // center
    var cx = 7.5, cy = 7.5;
    var tri = [[6, 6, 9, 6, 7.5, 7.5], [9, 6, 9, 9, 7.5, 7.5], [9, 9, 6, 9, 7.5, 7.5], [6, 9, 6, 6, 7.5, 7.5]];
    var cols = [0, 1, 2, 3];
    tri.forEach(function (p, i) { el('polygon', { points: p.join(','), fill: COLORS[cols[i]] }, svg); });
    // triangle order: top=green(1)? remap for correct side colours
    if (small) return;
  }
  // centre triangles by side: left red, top green, right yellow, bottom blue
  function drawCenter(svg) {
    var T = [[[6,6],[6,9],[7.5,7.5],0],[[6,6],[9,6],[7.5,7.5],1],[[9,6],[9,9],[7.5,7.5],2],[[6,9],[9,9],[7.5,7.5],3]];
    T.forEach(function (x) { el('polygon', { points: x[0] + ' ' + x[1] + ' ' + x[2], fill: COLORS[x[3]] }, svg); });
  }

  function cellCenter(color, p, tok) {
    if (p < 0) { var y = YARD[color], s = YSLOT[tok]; return [y[0] + s[0], y[1] + s[1]]; }
    if (p <= 50) { var c = PATH[(13 * color + p) % 52]; return [c[1] + 0.5, c[0] + 0.5]; }
    if (p <= 55) { var h = COL[color][p - 51]; return [h[1] + 0.5, h[0] + 0.5]; }
    var off = [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]][tok];
    var d = [[-0.55, 0], [0, -0.55], [0.55, 0], [0, 0.55]][color];
    return [7.5 + d[0] + off[0] * 0.35, 7.5 + d[1] + off[1] * 0.35];
  }

  var B = { svg: null, toks: {}, built: false };
  function buildBoard() {
    var svg = $('board');
    drawBoard(svg, false); drawCenter(svg);
    B.svg = svg; B.toks = {}; B.layer = el('g', {}, svg);
    B.built = true;
  }
  function tokenNode(pi, ti, color) {
    var k = pi + '_' + ti;
    if (B.toks[k]) return B.toks[k];
    var g = el('g', { 'class': 'tok' }, B.layer);
    el('circle', { cx: 0, cy: 0, r: 0.52, fill: 'rgba(0,0,0,.35)', transform: 'translate(0.04,0.08)' }, g);
    el('circle', { cx: 0, cy: 0, r: 0.46, fill: '#fff' }, g);
    el('circle', { cx: 0, cy: 0, r: 0.36, fill: 'url(#g' + color + ')' }, g);
    el('circle', { cx: -0.1, cy: -0.12, r: 0.12, fill: 'rgba(255,255,255,.55)' }, g);
    var ring = el('circle', { cx: 0, cy: 0, r: 0.62, 'class': 'ring', display: 'none' }, g);
    g._ring = ring;
    g.addEventListener('click', function () { if (g._movable) { sendNet({ t: 'move', i: ti }); g._movable = false; } });
    B.toks[k] = g;
    return g;
  }

  /* ---------- animation engine for token positions ---------- */
  var anim = {
    disp: null,      // displayed progress per player/token
    queue: [], busy: false, lastSeq: -1, lastCode: null,
    reset: function () { this.disp = null; this.queue = []; this.busy = false; this.lastSeq = -1; B.built = false; B.toks = {}; }
  };

  function posSnapshot(g) { return g.pos.map(function (a) { return a.slice(); }); }

  function drawTokens(g, legal) {
    // group tokens per cell to offset overlaps
    var cells = {};
    g.colors.forEach(function (color, pi) {
      for (var ti = 0; ti < 4; ti++) {
        var p = anim.disp[pi][ti], c = cellCenter(color, p, ti);
        var key = p < 0 ? 'y' + pi + ti : p === 56 ? 'f' + pi + ti : c[0] + ',' + c[1];
        (cells[key] = cells[key] || []).push([pi, ti, c, color]);
      }
    });
    for (var key in cells) {
      var arr = cells[key];
      arr.forEach(function (it, idx) {
        var n = arr.length, c = it[2], dx = 0, dy = 0, sc = 1;
        if (n > 1) { var a = idx * 2 * Math.PI / n; dx = Math.cos(a) * 0.22; dy = Math.sin(a) * 0.22; sc = 0.78; }
        var isNew = !B.toks[it[0] + '_' + it[1]];
        var node = tokenNode(it[0], it[1], it[3]);
        if (isNew) { node.style.transition = 'none'; setTimeout(function () { node.style.transition = ''; }, 60); }
        var sx = (c[0] + dx).toFixed(3), sy = (c[1] + dy).toFixed(3);
        node.style.transform = 'translate(' + sx + 'px,' + sy + 'px) scale(' + sc + ')';
        node.setAttribute('transform', 'translate(' + sx + ',' + sy + ') scale(' + sc + ')');
        var mv = it[0] === g.you && legal && legal.indexOf(it[1]) >= 0;
        node._movable = mv; node.classList.toggle('mv', mv);
        node._ring.setAttribute('display', mv ? 'inline' : 'none');
      });
    }
  }
  // NOTE: SVG transforms are set through the attribute (cross-browser); CSS transition is applied via style below.
  function setPosAttr(node, x, y, sc) { node.setAttribute('transform', 'translate(' + x + ',' + y + ') scale(' + sc + ')'); }

  /* ---------- dice ---------- */
  var PIPS = { 1: [[1,1]], 2: [[0,0],[2,2]], 3: [[0,0],[1,1],[2,2]], 4: [[0,0],[2,0],[0,2],[2,2]], 5: [[0,0],[2,0],[1,1],[0,2],[2,2]], 6: [[0,0],[2,0],[0,1],[2,1],[0,2],[2,2]] };
  function diceSVG(v, color) {
    var c = color == null ? '#7c5cff' : COLORS[color];
    var s = '<svg viewBox="0 0 100 100"><defs><linearGradient id="dg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d9dcf2"/></linearGradient></defs><rect x="6" y="6" width="88" height="88" rx="22" fill="url(#dg)"/><rect x="6" y="6" width="88" height="88" rx="22" fill="none" stroke="' + c + '" stroke-width="5"/>';
    (PIPS[v] || []).forEach(function (p) { s += '<circle cx="' + (28 + p[0] * 22) + '" cy="' + (28 + p[1] * 22) + '" r="8.5" fill="#1b1f3b"/>'; });
    if (!v) s += '<text x="50" y="62" text-anchor="middle" font-size="40" font-weight="900" fill="' + c + '">?</text>';
    return s + '</svg>';
  }
  var diceShown = { seq: -1 }, rollTimer;
  function showDice(v, color, animate) {
    var d = $('dice');
    clearInterval(rollTimer);
    if (animate) {
      d.classList.remove('rolling'); void d.offsetWidth; d.classList.add('rolling'); SFX.roll();
      var n = 0;
      rollTimer = setInterval(function () { n++; d.innerHTML = diceSVG(1 + Math.floor(Math.random() * 6), color); if (n > 6) { clearInterval(rollTimer); d.innerHTML = diceSVG(v, color); d.classList.remove('rolling'); } }, 70);
    } else d.innerHTML = diceSVG(v, color);
  }

  /* ---------- state handling ---------- */
  function onState(s) {
    S.view = s;
    if (s.phase === 'lobby') { anim.reset(); $('result').classList.add('hidden'); if (S.screen !== 'lobby') show('lobby'); renderLobby(); return; }
    if (S.screen !== 'game') { show('game'); anim.reset(); }
    if (!B.built) buildBoard();
    anim.queue.push(s);
    pump();
  }

  function pump() {
    if (anim.busy) return;
    var s = anim.queue.shift();
    if (!s) return;
    anim.busy = true;
    // skip stale intermediate states, keep the newest, but keep animating moves in order
    var g = s.game;
    var first = anim.disp === null;
    var prevSeq = anim.lastSeq;
    if (first) anim.disp = posSnapshot(g);
    S.view = s;
    var last = g.last;
    var isNew = g.seq !== prevSeq;
    anim.lastSeq = g.seq;
    var done = function () { renderView(true); anim.busy = false; pump(); };
    if (first || !isNew) { anim.disp = posSnapshot(g); return done(); }
    if (last && last.type === 'move') {
      // roll value shown without roll animation (already seen), then walk the token
      showDice(last.dice, g.colors[last.who], false);
      var pi = last.who, ti = last.token, from = last.from, to = last.to;
      var steps = [];
      if (from < 0) steps = [0]; else for (var p = from + 1; p <= to; p++) steps.push(p);
      var i = 0;
      renderView(true, true);
      var iv = setInterval(function () {
        if (i < steps.length) { anim.disp[pi][ti] = steps[i++]; drawTokens(withYou(s), []); SFX.step(); }
        else {
          clearInterval(iv);
          last.captured.forEach(function (c) { anim.disp[c.player][c.token] = -1; });
          anim.disp = posSnapshot(g);
          if (last.captured.length) { SFX.cap(); buzz(60); } else if (last.finished) SFX.home();
          drawTokens(withYou(s), s.game.legal);
          setTimeout(done, 160);
        }
      }, 170);
    } else if (last && (last.type === 'rolled' || last.type === 'noMove' || last.type === 'tripleSix')) {
      anim.disp = posSnapshot(g);
      showDice(last.dice, g.colors[last.who], true);
      renderView(true, true);
      setTimeout(function () { done(); }, 620);
    } else { anim.disp = posSnapshot(g); done(); }
  }
  function withYou(s) { var g = s.game; g.you = s.you; return g; }

  /* ---------- rendering ---------- */
  function pname(s, i) { var p = s.players[i]; return p.bot ? (p.name.indexOf('Bot') === 0 ? t('bot') + p.name.slice(3) : p.name) : p.name; }

  function renderView(fromAnim, midAnim) {
    var s = S.view; if (!s) return;
    if (s.phase === 'lobby') return renderLobby();
    if (S.screen === 'lobby') return;
    if (S.screen !== 'game') return;
    var g = s.game;
    $('g-code').textContent = S.mode === 'local' ? t('offline') : s.code;
    // chips
    var ch = $('chips'); ch.innerHTML = '';
    for (var i = 0; i < 4; i++) {
      if (i >= g.colors.length) { var ph = document.createElement('div'); ch.appendChild(ph); continue; }
      var color = g.colors[i], fin = g.pos[i].filter(function (p) { return p === 56; }).length;
      var d = document.createElement('div');
      d.className = 'chip' + (g.turn === i && g.phase !== 'over' ? ' turn' : '') + (s.players[i].online ? '' : ' off') + (i === s.you ? ' you' : '');
      d.style.setProperty('--cc', COLORS[color]);
      d.innerHTML = '<div class="cn"></div><div class="bar"></div><div class="fin"></div>';
      d.children[0].textContent = pname(s, i); d.children[2].textContent = fin + '/4 ' + t('finTxt');
      ch.appendChild(d);
    }
    // board tokens
    if (!anim.disp) anim.disp = posSnapshot(g);
    if (!midAnim) drawTokens(withYou(s), g.phase === 'move' && g.turn === s.you ? g.legal : []);
    // dice + status
    var mine = g.turn === s.you && g.phase !== 'over';
    var canRoll = mine && g.phase === 'roll' && !anim.queue.length;
    var dice = $('dice');
    dice.classList.toggle('can', canRoll);
    if (!fromAnim) showDice(g.dice || 0, g.colors[g.turn], false);
    else if (g.phase === 'roll' && g.dice == null) showDice(0, g.colors[g.turn], false);
    var st = $('status'), last = g.last, msg = '', sub = '';
    if (g.phase === 'over') msg = t('gameOver');
    else if (mine) { msg = g.phase === 'roll' ? t('yourTurnRoll') : t('yourTurnMove'); }
    else msg = t('turnOf') + ' ' + pname(s, g.turn);
    if (last && last.type === 'noMove') sub = pname(s, last.who) + ': ' + t('rolled') + ' ' + last.dice + ', ' + t('noMove');
    else if (last && last.type === 'tripleSix') sub = pname(s, last.who) + ': ' + t('tripleSix');
    else if (last && last.type === 'move') sub = last.captured.length ? t('captured') : last.finished ? t('finished') : (g.phase === 'roll' && g.turn === last.who ? t('extra') : '');
    st.innerHTML = '';
    var m1 = document.createElement('span'); m1.textContent = msg; st.appendChild(m1);
    if (sub) { var sm = document.createElement('small'); sm.textContent = sub; st.appendChild(sm); }
    if (mine && g.phase === 'roll' && !S.lastTurnBeep) { SFX.turn(); buzz(40); }
    S.lastTurnBeep = mine && g.phase === 'roll';
    // result
    if (g.phase === 'over' && !fromAnim) return;
    if (g.phase === 'over') showResult(s);
    else $('result').classList.add('hidden');
  }

  function showResult(s) {
    var g = s.game;
    $('r-title').textContent = (pname(s, g.winners[0])) + ' — ' + t('winner');
    var l = $('r-list'); l.innerHTML = '';
    g.winners.forEach(function (pi, rank) {
      var d = document.createElement('div'); d.className = 'rrow'; d.style.setProperty('--cc', COLORS[g.colors[pi]]);
      d.innerHTML = '<div class="rk"></div><div class="nm"></div>';
      d.children[0].textContent = rank + 1; d.children[1].textContent = pname(s, pi) + (pi === s.you ? ' ' + t('you2') : '');
      l.appendChild(d);
    });
    var isHost = s.host === s.you || S.mode === 'local';
    var ag = $('b-again'); ag.disabled = !isHost; ag.textContent = isHost ? t('again') : t('waitAgain');
    if ($('result').classList.contains('hidden')) { if (g.winners[0] === s.you) SFX.win(); }
    $('result').classList.remove('hidden');
  }

  function renderLobby() {
    var s = S.view; if (!s) return;
    $('l-code').textContent = S.mode === 'local' ? '—' : s.code;
    var l = $('l-players'); l.innerHTML = '';
    s.players.forEach(function (p, i) {
      var d = document.createElement('div'); d.className = 'prow';
      var dot = document.createElement('span'); dot.className = 'dot' + (p.online ? ' on' : '');
      var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = pname(s, i) + (i === s.you ? ' ' + t('you2') : '');
      d.appendChild(dot); d.appendChild(nm);
      if (p.bot) { var tg = document.createElement('span'); tg.className = 'tag'; tg.textContent = t('bot'); d.appendChild(tg); }
      else if (i === s.host) { var tg2 = document.createElement('span'); tg2.className = 'tag'; tg2.textContent = t('host'); d.appendChild(tg2); }
      if (s.host === s.you && i !== s.you) { var k = document.createElement('button'); k.className = 'kick'; k.textContent = '×'; k.onclick = function () { sendNet({ t: 'kick', i: i }); }; d.appendChild(k); }
      l.appendChild(d);
    });
    var isHost = s.host === s.you;
    $('l-host').classList.toggle('hidden', !isHost);
    $('l-wait').classList.toggle('hidden', isHost);
    $('b-start').disabled = s.players.length < 2;
    $('b-addbot').disabled = s.players.length >= 4;
    $('b-share').classList.toggle('hidden', S.mode === 'local');
  }

  /* ---------- hero art ---------- */
  function drawHero() { var h = $('hero'); h.setAttribute('viewBox', '0 0 15 15'); drawBoard(h, true); drawCenter(h); }

  /* ---------- actions ---------- */
  function playerName() {
    var n = ($('name').value || '').trim();
    if (!n) n = lang === 'ar' ? 'لاعب' : 'Player';
    set('name', n); return n;
  }
  // Rewards ticket: set by the rewards app (window.LUDO_TICKET) or passed as ?ticket=... / #ticket=...
  function getTicket() {
    if (window.LUDO_TICKET) return String(window.LUDO_TICKET);
    var m = /[?&#]ticket=([^&#]+)/.exec(location.search + location.hash);
    return m ? decodeURIComponent(m[1]) : '';
  }
  function startOnline(first) {
    var url = serverUrl();
    if (!url) { toast(t('noServer')); $('s-home').querySelector('details').open = true; $('server').focus(); return; }
    set('server', $('server').value.trim());
    S.mode = 'online'; S.session = null;
    if (S.net) S.net.close();
    S.net = new Net(url);
    banner(t('connecting'));
    var base = { name: playerName() };
    var tk = getTicket(); if (tk) base.ticket = tk;
    S.net.send(Object.assign({}, base, first));
    // clear connecting banner once state arrives
    var chk = setInterval(function () { if (S.view || !S.net) { banner(''); clearInterval(chk); } }, 300);
  }
  function startLocal(nbots) {
    S.mode = 'local'; S.session = null;
    var net = new LocalNet(); S.net = net;
    net.send({ t: 'create', name: playerName() });
    for (var i = 0; i < nbots; i++) net.room.handle(net.conn, { t: 'addBot' });
    net.room.handle(net.conn, { t: 'start' });
  }

  function checkServer() {
    var url = serverUrl(), st = $('srvstat'); st.textContent = '';
    if (!url) return;
    st.textContent = t('srvChecking');
    var done = false;
    try {
      var ws = new WebSocket(url);
      var to = setTimeout(function () { if (!done) { done = true; st.textContent = t('srvBad'); try { ws.close(); } catch (e) {} } }, 6000);
      ws.onopen = function () { if (!done) { done = true; clearTimeout(to); st.textContent = t('srvOk'); ws.close(); } };
      ws.onerror = function () { if (!done) { done = true; clearTimeout(to); st.textContent = t('srvBad'); } };
    } catch (e) { st.textContent = t('srvBad'); }
  }

  function init() {
    applySettings();
    $('name').value = get('name', '');
    var def = (window.LUDO_CONFIG && window.LUDO_CONFIG.server) || '';
    if (!def && /^https?:$/.test(location.protocol)) def = location.origin.replace(/^http/, 'ws');
    $('server').value = get('server', '') || def;
    drawHero();
    $('b-create').onclick = function () { startOnline({ t: 'create' }); };
    $('b-join').onclick = function () {
      var c = ($('code').value || '').trim().toUpperCase();
      if (c.length !== 4) return toast(t('enterCode'));
      startOnline({ t: 'join', code: c });
    };
    $('b-local').onclick = function () { show('bots'); };
    $('b-bots-back').onclick = function () { show('home'); };
    document.querySelectorAll('[data-bots]').forEach(function (b) { b.onclick = function () { startLocal(+b.getAttribute('data-bots')); }; });
    $('server').onchange = checkServer;
    $('b-addbot').onclick = function () { sendNet({ t: 'addBot' }); };
    $('b-start').onclick = function () { sendNet({ t: 'start' }); };
    $('b-share').onclick = function () {
      var c = S.view && S.view.code, msg = t('shareMsg') + c;
      if (navigator.share) navigator.share({ text: msg }).catch(function () {});
      else if (navigator.clipboard) { navigator.clipboard.writeText(msg); toast(t('copied')); }
    };
    function leave() { if (S.view && S.view.phase !== 'lobby' && !confirm(t('leaveQ'))) return; sendNet({ t: 'leave' }); if (S.mode === 'online') goHome(); }
    $('b-lobby-leave').onclick = leave; $('b-game-leave').onclick = leave;
    $('dice').onclick = function () { var s = S.view; if (s && s.game && s.game.turn === s.you && s.game.phase === 'roll' && !anim.busy) sendNet({ t: 'roll' }); };
    $('b-again').onclick = function () { sendNet({ t: 'rematch' }); };
    $('b-home').onclick = function () { sendNet({ t: 'leave' }); goHome(); };
    $('code').oninput = function () { this.value = this.value.toUpperCase(); };
    // resume a previous online session after app restart
    try {
      var ss = JSON.parse(get('session', '') || 'null');
      if (ss && ss.code && ss.secret && ss.server) {
        S.mode = 'online'; S.session = { code: ss.code, secret: ss.secret };
        S.net = new Net(ss.server); banner(t('connecting'));
        S.net.open && null;
        var chk = setInterval(function () { if (S.view || !S.net) { banner(''); clearInterval(chk); } }, 300);
      }
    } catch (e) {}
    // timer bar
    setInterval(function () {
      var s = S.view, bar = $('timerbar'); if (!s || s.phase !== 'playing' || !s.turnEnds || S.mode === 'local') { bar.style.width = '0'; return; }
      var skew = Date.now() - s.now, rem = s.turnEnds + skew - Date.now(), tot = 45000;
      bar.style.width = Math.max(0, Math.min(100, rem / tot * 100)) + '%';
    }, 250);
    // android back button
    window.onAndroidBack = function () {
      if (S.screen === 'home') return false;
      if (S.screen === 'bots') { show('home'); return true; }
      leave(); return true;
    };
  }
  window.__ludo = S; S.onState = onState;
  init();
})();
