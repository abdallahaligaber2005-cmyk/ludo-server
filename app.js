(function () {
  'use strict';
  var E = window.LudoEngine, R = window.LudoRoom;
  var $ = function (id) { return document.getElementById(id); };
  var NS = 'http://www.w3.org/2000/svg';
  var SCHEMES = {
    classic: ['#ef4444', '#22c55e', '#facc15', '#3b82f6'],
    pastel: ['#ff8fa3', '#8ee3a9', '#ffe28a', '#8fb8ff'],
    vivid: ['#ff1f4b', '#00d65a', '#ffc400', '#1f6bff'],
    cb: ['#d55e00', '#009e73', '#f0e442', '#0072b2']
  };
  var THEMES = ['classic', 'neon', 'wood', 'ocean', 'candy'];
  var THEME_PV = { classic: ['#f4f5ff', '#1a1f3f'], neon: ['#161a3a', '#00e5ff'], wood: ['#ecd3a4', '#7a4e2d'], ocean: ['#dbf4ff', '#0b4a6b'], candy: ['#ffffff', '#ffc9e2'] };
  var COLORS = SCHEMES.classic.slice(), COLORS_DARK = [];
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function f(c) { return Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))); } return '#' + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1); }
  function setScheme(id) { var a = SCHEMES[id] || SCHEMES.classic; for (var i = 0; i < 4; i++) { COLORS[i] = a[i]; COLORS_DARK[i] = shade(a[i], -0.35); } }
  setScheme('classic');

  /* ---------- i18n ---------- */
  var I = {
    ar: {
      tutTitle1: 'ارمي الزهر', tutTxt1: 'دوس على الزهر وارمي. لازم تجيب ٦ عشان تطلّع قطعة من البيت، والـ٦ بتديك دور تاني.',
      tutTitle2: 'حرّك قطعتك', tutTxt2: 'القطع اللي تقدر تتحرك بتنوّر. دوس على القطعة اللي عايز تحركها.',
      tutTitle3: 'اقفش وانجو', tutTxt3: 'لو وقفت على قطعة خصمك بترجّعها بيتها. النجوم ⭐ أماكن آمنة مفيش فيها قفش.',
      tutTitle4: 'وصّل واكسب', tutTxt4: 'وصّل ٤ قطع للمثلث اللي في النص. العب أونلاين، اكسب XP وتصنيف، وخد هدية كل يوم.',
      tutNext: 'التالي', tutSkip: 'تخطي', tutStart: 'يلا نلعب', howTo: 'طريقة اللعب',
      yourName: 'اسمك', createRoom: 'إنشاء غرفة', join: 'دخول', or: 'أو', playBots: 'العب ضد الكمبيوتر',
      server: 'إعدادات السيرفر', serverHint: 'عنوان سيرفر اللعبة للعب أونلاين مع أصحابك، مثال: wss://اسم-السيرفر.onrender.com أو ws://192.168.1.20:8080',
      howManyBots: 'كام لاعب كمبيوتر؟', lobby: 'غرفة الانتظار', roomCode: 'كود الغرفة', share: 'شارك الكود',
      addBot: 'أضف كمبيوتر', start: 'ابدأ اللعب', waitHost: 'مستني صاحب الغرفة يبدأ اللعبة…',
      host: 'صاحب الغرفة', bot: 'كمبيوتر', you: 'أنت', home: 'الرئيسية', again: 'العب تاني', waitAgain: 'مستني صاحب الغرفة',
      yourTurnRoll: 'دورك، ارمي النرد', yourTurnMove: 'اختار الحجر اللي هتحركه', turnOf: 'دور', waiting: 'بيلعب…',
      rolled: 'طلع', noMove: 'مفيش حركة متاحة', tripleSix: 'ثلاث ستات ورا بعض، الدور ضاع',
      captured: 'أكلت حجر!', finished: 'حجر وصل البيت!', extra: 'دور إضافي',
      connecting: 'بيتصل بالسيرفر…', reconnecting: 'انقطع الاتصال، بحاول أرجع…', connFail: 'مش قادر أوصل للسيرفر. اتأكد من العنوان في إعدادات السيرفر.',
      noServer: 'اكتب عنوان السيرفر الأول (إعدادات السيرفر).', noroom: 'الغرفة مش موجودة', full: 'الغرفة مليانة', started: 'اللعبة بدأت بالفعل', gsAbout: 'لودو — العب مع صحابك أونلاين', playerOnline: 'لاعب أونلاين', searching1: 'بيدوّر دلوقتي', boardTheme: 'شكل اللوحة',
      noresume: 'الغرفة انتهت', need2: 'لازم لاعبين على الأقل', illegal: 'حركة غير مسموحة', kicked: 'تم إخراجك من الغرفة',
      enterCode: 'اكتب كود الغرفة (4 حروف)', winner: 'الفائز', gameOver: 'انتهت اللعبة', place: 'المركز',
      copied: 'اتنسخ الكود', shareMsg: 'تعالى العب لودو معايا! كود الغرفة: ', srvOk: 'السيرفر شغال ✓', srvBad: 'السيرفر مش بيرد', srvChecking: 'بيجرب الاتصال…',
      finTxt: 'وصل', leaveQ: 'تخرج من اللعبة؟ كمبيوتر هيكمل مكانك.', offline: 'بدون إنترنت', you2: '(أنت)',
      profile: 'الحساب', pickAvatar: 'اختار صورتك', uploadPhoto: 'ارفع صورة', avatarHint: 'الصورة بتتصغر تلقائيًا وبتظهر للاعبين في الغرفة.',
      accountTitle: 'حساب اللعب أونلاين', signIn: 'تسجيل الدخول', signUp: 'حساب جديد', signOut: 'تسجيل الخروج',
      accountHint: 'اسم المستخدم من ٣ لـ١٤ حرف أو رقم. كلمة السر ٦ حروف على الأقل. وممكن تلعب كضيف من غير حساب.',
      userPh: 'اسم المستخدم', passPh: 'كلمة السر', guest: 'ضيف', guestSub: 'سجّل أو أنشئ حساب', signedAs: 'مسجّل باسم', tapProfile: 'اضغط لتغيير الصورة',
      settings: 'الإعدادات', theme: 'الثيم', scheme: 'ألوان الأحجار', looks: 'الشكل', on3d: 'ثلاثي الأبعاد', off3d: 'عادي (أخف)', mode: 'الوضع', dark: 'داكن', light: 'فاتح', language: 'اللغة', soundL: 'الصوت', on: 'شغال', off: 'مقفول',
      musicL: 'النشيد الخلفي', musOn: 'شغال', musOff: 'مقفول', musVol: 'مستوى الصوت', musCred: 'أناشيد صوتية (CC0 / ملك عام): سلامٌ سلامٌ - مجموعة منشدين · اليوم كل عيد · أعذ الإسلام · آهات من بورما · ارسم لأمتك المسار - مشاري العرادة',
      chat: 'الدردشة', send: 'إرسال', report: 'إبلاغ', cancel: 'إلغاء', mute: 'كتم', unmute: 'إلغاء الكتم', chatPh: 'اكتب رسالة…', muted: 'تم كتمك مؤقتًا', slow: 'براحة شوية، رسائل كتير', reported: 'تم الإبلاغ، شكرًا', muteDone: 'تم الكتم', unmuteDone: 'تم إلغاء الكتم',
      taken: 'اسم المستخدم محجوز', wrongpass: 'كلمة السر غلط', nouser: 'الحساب غير موجود', badname: 'اسم غير صالح (٣-١٤ حرف/رقم)', badpass: 'كلمة السر قصيرة (٦ حروف على الأقل)', rate: 'محاولات كتير، استنى شوية', badavatar: 'الصورة غير صالحة', loggedIn: 'تم تسجيل الدخول', created: 'تم إنشاء الحساب', waking: 'السيرفر بيصحى، ممكن ياخد حوالي نص دقيقة…', mic: 'مايك', micOn: 'الصوت شغال', micMuted: 'المايك مقفول', micOff: 'إنهاء الصوت', micDenied: 'لازم تسمح بالمايك من الإعدادات', micNone: 'الصوت مش مدعوم على الجهاز ده', voiceJoin: 'دخلت الدردشة الصوتية', voicePlayerMute: 'كتم صوته', voicePlayerUnmute: 'فتح صوته', iosHint: 'علشان تثبت اللعبة: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»', installHint: 'ثبّت اللعبة', hintClose: 'تمام', th_classic: 'كلاسيك', th_neon: 'نيون', th_wood: 'خشب', th_ocean: 'محيط', th_candy: 'حلوى', sc_classic: 'كلاسيك', sc_pastel: 'باستيل', sc_vivid: 'ساطع', sc_cb: 'واضح للألوان'
    },
    en: {
      tutTitle1: 'Roll the dice', tutTxt1: 'Tap the dice to roll. You need a 6 to bring a piece out of base, and a 6 gives you another turn.',
      tutTitle2: 'Move a piece', tutTxt2: 'Pieces that can move glow. Tap the piece you want to move.',
      tutTitle3: 'Capture and stay safe', tutTxt3: 'Land on an opponent piece to send it home. Star squares are safe.',
      tutTitle4: 'Get home and win', tutTxt4: 'Bring all 4 pieces to the center triangle. Play online to earn XP and rating, and claim a daily gift.',
      tutNext: 'Next', tutSkip: 'Skip', tutStart: 'Let\'s play', howTo: 'How to play',
      yourName: 'Your name', createRoom: 'Create room', join: 'Join', or: 'or', playBots: 'Play vs computer',
      server: 'Server settings', serverHint: 'Game server address for online play with friends, e.g. wss://your-name.onrender.com or ws://192.168.1.20:8080',
      howManyBots: 'How many computer players?', lobby: 'Lobby', roomCode: 'Room code', share: 'Share code',
      addBot: 'Add bot', start: 'Start game', waitHost: 'Waiting for the host to start…',
      host: 'Host', bot: 'Bot', you: 'You', home: 'Home', again: 'Play again', waitAgain: 'Waiting for host',
      yourTurnRoll: 'Your turn, roll the dice', yourTurnMove: 'Pick a token to move', turnOf: 'Turn:', waiting: 'is playing…',
      rolled: 'rolled', noMove: 'no move available', tripleSix: 'three sixes in a row, turn lost',
      captured: 'Captured a token!', finished: 'A token got home!', extra: 'Extra turn',
      connecting: 'Connecting…', reconnecting: 'Connection lost, reconnecting…', connFail: 'Cannot reach the server. Check the address in Server settings.',
      noServer: 'Enter the server address first (Server settings).', noroom: 'Room not found', full: 'Room is full', started: 'Game already started', gsAbout: 'Ludo — play online with your friends', playerOnline: 'player online', searching1: 'player searching now', boardTheme: 'Board theme',
      noresume: 'That room has ended', need2: 'Need at least 2 players', illegal: 'Illegal move', kicked: 'You were removed from the room',
      enterCode: 'Enter the 4-letter room code', winner: 'Winner', gameOver: 'Game over', place: 'Place',
      copied: 'Code copied', shareMsg: 'Come play Ludo with me! Room code: ', srvOk: 'Server is up ✓', srvBad: 'Server not responding', srvChecking: 'Testing…',
      finTxt: 'home', leaveQ: 'Leave the game? A bot will take your place.', offline: 'Offline', you2: '(you)',
      profile: 'Account', pickAvatar: 'Pick your picture', uploadPhoto: 'Upload photo', avatarHint: 'Photos are shrunk automatically and shown to players in your room.',
      accountTitle: 'Online play account', signIn: 'Sign in', signUp: 'Create account', signOut: 'Sign out',
      accountHint: 'Username: 3 to 14 letters or digits. Password: 6+ characters. You can also play as a guest.',
      userPh: 'Username', passPh: 'Password', guest: 'Guest', guestSub: 'Sign in or create an account', signedAs: 'Signed in as', tapProfile: 'Tap to change picture',
      settings: 'Settings', theme: 'Theme', scheme: 'Token colors', looks: 'Look', on3d: '3D', off3d: 'Flat (lighter)', mode: 'Mode', dark: 'Dark', light: 'Light', language: 'Language', soundL: 'Sound', on: 'On', off: 'Off',
      musicL: 'Background nasheed', musOn: 'On', musOff: 'Off', musVol: 'Volume', musCred: 'Vocal nasheeds (CC0 / public domain): Salamun Salamun · Alyawm Kaleid · A\'dha al-Islam · Ahaat Min Burma · Ursum Al-Masar - Mishary Al-Arada',
      chat: 'Chat', send: 'Send', report: 'Report', cancel: 'Cancel', mute: 'Mute', unmute: 'Unmute', chatPh: 'Type a message…', muted: 'You are muted for a while', slow: 'Slow down, too many messages', reported: 'Reported, thanks', muteDone: 'Muted', unmuteDone: 'Unmuted',
      taken: 'Username already taken', wrongpass: 'Wrong password', nouser: 'Account not found', badname: 'Invalid name (3-14 letters/digits)', badpass: 'Password too short (min 6)', rate: 'Too many tries, wait a bit', badavatar: 'Invalid image', loggedIn: 'Signed in', created: 'Account created', waking: 'Server is waking up, this can take about 30 seconds…', mic: 'Mic', micOn: 'Voice on', micMuted: 'Mic muted', micOff: 'Leave voice', micDenied: 'Allow the microphone in settings', micNone: 'Voice is not supported on this device', voiceJoin: 'Joined voice chat', voicePlayerMute: 'Muted their voice', voicePlayerUnmute: 'Unmuted their voice', iosHint: 'To install: tap Share, then Add to Home Screen', installHint: 'Install the game', hintClose: 'OK', th_classic: 'Classic', th_neon: 'Neon', th_wood: 'Wood', th_ocean: 'Ocean', th_candy: 'Candy', sc_classic: 'Classic', sc_pastel: 'Pastel', sc_vivid: 'Vivid', sc_cb: 'Colorblind'
    }
  };
  var CN = { ar: ['أحمر', 'أخضر', 'أصفر', 'أزرق'], en: ['Red', 'Green', 'Yellow', 'Blue'] };

  var ls = window.localStorage;
  function get(k, d) { try { var v = ls.getItem('ludo.' + k); return v == null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { ls.setItem('ludo.' + k, v); } catch (e) {} }
  var lang = get('lang', (navigator.language || 'ar').toLowerCase().indexOf('ar') === 0 ? 'ar' : 'en');
  var theme = get('theme', 'dark');
  var board = get('board', 'classic'), scheme = get('scheme', 'classic'), d3 = get('d3', '0') === '1';
  if (THEMES.indexOf(board) < 0) board = 'classic'; if (!SCHEMES[scheme]) scheme = 'classic';
  setScheme(scheme);
  var sound = get('sound', '1') === '1';
  function t(k) { return (I[lang] && I[lang][k]) || k; }

  /* ---------- icons ---------- */
  var ICON = {
    moon: '<svg viewBox="0 0 24 24"><path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>',
    snd: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    chat: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
    micx: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M3 3l18 18"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>'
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
  function noise(dur, freq, q, vol, delay, kind) {
    if (!sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var n = Math.max(1, Math.floor(actx.sampleRate * dur)), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
      var src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), st = actx.currentTime + (delay || 0);
      src.buffer = buf; f.type = kind || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
      g.gain.value = vol || 0.2; src.connect(f); f.connect(g); g.connect(actx.destination); src.start(st);
    } catch (e) {}
  }
  function tone(f0, f1, dur, type, vol, delay) {
    if (!sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain(), st = actx.currentTime + (delay || 0);
      o.type = type || 'sine'; o.frequency.setValueAtTime(f0, st); if (f1) o.frequency.exponentialRampToValueAtTime(f1, st + dur);
      g.gain.setValueAtTime(vol || 0.1, st); g.gain.exponentialRampToValueAtTime(0.0001, st + dur);
      o.connect(g); g.connect(actx.destination); o.start(st); o.stop(st + dur + 0.03);
    } catch (e) {}
  }
  function bell(f, vol, delay, dur) { tone(f, 0, dur || 0.7, 'sine', vol, delay); tone(f * 2.76, 0, (dur || 0.7) * 0.5, 'sine', vol * 0.25, delay); tone(f * 4.1, 0, (dur || 0.7) * 0.3, 'sine', vol * 0.1, delay); }
  var SFX = {
    roll: function () { var t0 = 0; for (var i = 0; i < 9; i++) { noise(0.045, 1400 + Math.random() * 2600, 3, 0.35, t0); tone(180 + Math.random() * 120, 90, 0.05, 'triangle', 0.05, t0); t0 += 0.04 + Math.random() * 0.045 + i * 0.006; } noise(0.09, 500, 1.2, 0.4, t0 + 0.02); tone(120, 60, 0.12, 'sine', 0.12, t0 + 0.02); },
    step: function () { tone(520, 180, 0.05, 'triangle', 0.16); tone(190, 110, 0.09, 'sine', 0.14, 0.005); noise(0.025, 3200, 3, 0.22); },
    cap: function () { noise(0.35, 600, 0.7, 0.4, 0, 'lowpass'); tone(520, 70, 0.4, 'sawtooth', 0.08); tone(130, 40, 0.45, 'sine', 0.2, 0.02); noise(0.12, 4200, 2, 0.15, 0.05); },
    home: function () { [659, 784, 988, 1319].forEach(function (f, i) { bell(f, 0.08, i * 0.07, 0.7); }); },
    tap: function () { tone(620, 300, 0.05, 'triangle', 0.07); noise(0.015, 3500, 3, 0.08); },
    safe: function () { bell(988, 0.06, 0, 0.3); },
    reward: function () { for (var i = 0; i < 6; i++) bell(1200 + i * 180, 0.05, i * 0.05, 0.4); noise(0.4, 7000, 1, 0.06, 0.1, 'highpass'); },
    win: function () { var m = [[523, 0], [659, .12], [784, .24], [1047, .4], [784, .6], [1047, .72], [1319, .88]]; m.forEach(function (n) { bell(n[0], 0.1, n[1], 1); tone(n[0] / 2, 0, 0.5, 'triangle', 0.05, n[1]); }); noise(0.8, 6500, 1, 0.09, 0.85, 'highpass'); },
    turn: function () { bell(880, 0.07, 0, 0.35); bell(1175, 0.06, 0.1, 0.45); }
  };
  function initDiceSpot() {}
  function initReactToggle() { initDiceSpot(); var tg = $('b-react'); if (!tg) return; tg.onclick = function () { $('greacts').classList.toggle('open'); tg.classList.toggle('on'); SFX.turn(); }; }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  /* ---------- applying settings ---------- */
  function applySettings() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.body.classList.toggle('light', theme === 'light');
    document.body.classList.toggle('d3', d3);
    THEMES.forEach(function (x) { document.body.classList.toggle('th-' + x, x === board); });
    var mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = theme === 'light' ? '#eef1ff' : '#0f1222';
    document.querySelectorAll('[data-i]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i')); });
    $('b-again').textContent = t('again');
    ['tools-home', 'tools-lobby', 'tools-game'].forEach(buildTools);
    $('name').placeholder = t('yourName');
    ['b-bots-back', 'b-lobby-leave', 'b-game-leave'].forEach(function (id, i) { $(id).innerHTML = i === 0 ? ICON.back : ICON.close; });
    if ($('b-bots-back')) $('b-bots-back').innerHTML = '<span style="display:inline-block;transform:scaleX(' + (lang === 'ar' ? -1 : 1) + ')">' + ICON.back + '</span>';
    $('p-user').placeholder = t('userPh'); $('p-pass').placeholder = t('passPh'); $('cin').placeholder = t('chatPh');
    ['b-prof-back', 'b-set-back', 'b-fr-back', 'b-lb-back', 'b-on-back'].forEach(function (id) { $(id).innerHTML = '<span style="display:inline-block;transform:scaleX(' + (lang === 'ar' ? -1 : 1) + ')">' + ICON.back + '</span>'; });
    $('b-chat-close').innerHTML = ICON.close;
    buildSettings(); renderAcct(); buildReacts();
    if ($('vtag')) $('vtag').textContent = 'v' + APPV + ' · ' + BUILDT;
    if (pawnsFor !== scheme) buildDefs();
    if (S.view) { B.built = false; renderView(); }
    if (!S.view) drawHero(); // theme/scheme changes repaint the home preview board immediately
  }
  function buildTools(id) {
    var el = $(id); if (!el) return;
    el.innerHTML = '';
    function mk(html, fn, label) { var b = document.createElement('button'); b.className = 'tbtn'; b.innerHTML = html; b.setAttribute('aria-label', label); b.onclick = fn; el.appendChild(b); return b; }
    mk('<span style="font-size:13px;font-weight:800">' + (lang === 'ar' ? 'EN' : 'ع') + '</span>', function () { lang = lang === 'ar' ? 'en' : 'ar'; set('lang', lang); applySettings(); }, 'language');
    mk(theme === 'dark' ? ICON.sun : ICON.moon, function () { theme = theme === 'dark' ? 'light' : 'dark'; set('theme', theme); applySettings(); }, 'theme');
    mk(sound ? ICON.snd : ICON.mute, function () { sound = !sound; set('sound', sound ? '1' : '0'); applySettings(); }, 'sound');
    if (id === 'tools-home') mk('<span style="font-size:17px;font-weight:900">?</span>', function () { openTut(); }, 'howto');
    if (id === 'tools-home') mk(ICON.gear, function () { show('settings'); }, 'settings');
    if (id === 'tools-game' || id === 'tools-lobby') mk(ICON.gear, openGSettings, 'settings');
    if (id === 'tools-lobby' || id === 'tools-game') { var cb = mk(ICON.chat, openChat, 'chat'); cb.id = 'chatbtn-' + id; cb.classList.toggle('hidden', S.mode !== 'online'); var mb = mk(ICON.mic, micTap, 'mic'); mb.className += ' micbtn'; var hb = mk(ICON.close, micHang, 'hangup'); hb.className += ' hangbtn hidden'; mb.classList.toggle('hidden', S.mode !== 'online'); var bd = document.createElement('span'); bd.className = 'badge hidden'; cb.appendChild(bd); }
  }

  /* ---------- in-game quick settings ---------- */
  function openGSettings() {
    var sh = $('gsheet'); if (!sh) return;
    sh.classList.remove('hidden');
    var seg2 = function (id, cur, fn) { document.querySelectorAll('#' + id + ' button').forEach(function (b) { b.classList.toggle('sel', b.getAttribute('data-v') === cur); b.onclick = function () { fn(b.getAttribute('data-v')); }; }); };
    seg2('gs-snd', sound ? '1' : '0', function (v) { sound = v === '1'; set('sound', v); applySettings(); openGSettings(); });
    seg2('gs-lang', lang, function (v) { lang = v; set('lang', v); applySettings(); openGSettings(); });
    var nm = $('gs-name'), ac = acct();
    nm.value = ac ? ac.user : playerName(); nm.readOnly = !!ac;
    nm.onchange = function () { var v = nm.value.trim().slice(0, 14); if (v) { set('name', v); if ($('name')) $('name').value = v; } };
    var th = $('gs-themes');
    if (th) {
      th.innerHTML = '';
      THEMES.forEach(function (id) {
        var b = document.createElement('button'); b.className = 'sw' + (id === board ? ' sel' : '');
        var pv = THEME_PV[id];
        b.innerHTML = '<div class="pv" style="background:' + pv[1] + '"><i style="background:' + pv[0] + '"></i><i style="background:' + pv[0] + '"></i><i style="background:' + pv[0] + '"></i><i style="background:' + pv[0] + '"></i></div><span>' + t('th_' + id) + '</span>';
        b.onclick = function () { board = id; set('board', id); th.querySelectorAll('button').forEach(function (x) { x.classList.toggle('sel', x === b); }); applySettings(); };
        th.appendChild(b);
      });
    }
    var av = $('gs-av'); av.innerHTML = '';
    EMO.slice(0, 12).forEach(function (e) { var b = document.createElement('button'); b.textContent = e; if (myAvatar() === 'e:' + e) b.className = 'sel'; b.onclick = function () { setAvatar('e:' + e); openGSettings(); }; av.appendChild(b); });
    $('gs-about').textContent = t('gsAbout') + ' · v' + APPV;
    $('b-gs-close').textContent = t('cancel');
    $('b-gs-close').onclick = function () { sh.classList.add('hidden'); };
    $('gs-title').textContent = t('settings');
    var l1 = $('gs-l1'); if (l1) l1.textContent = t('soundL');
    var l2 = $('gs-l2'); if (l2) l2.textContent = t('language');
    var l3 = $('gs-l3'); if (l3) l3.textContent = t('yourName');
    var l4 = $('gs-l4'); if (l4) l4.textContent = t('pickAvatar');
    var l5 = $('gs-l5'); if (l5) l5.textContent = t('boardTheme');
    var b0 = document.querySelector('#gs-snd [data-v="1"]'); if (b0) b0.textContent = t('on');
    var b1 = document.querySelector('#gs-snd [data-v="0"]'); if (b1) b1.textContent = t('off');
  }

  /* ---------- screens ---------- */
  var screens = ['home', 'bots', 'lobby', 'game', 'profile', 'settings', 'friends', 'lb', 'auth', 'online', 'ranked', 'friendly'];
  function show(n) { screens.forEach(function (s) { $('s-' + s).classList.toggle('hidden', s !== n); }); S.screen = n; if (n === 'home' && typeof fetchLive === 'function') fetchLive(); var ph = $('pwahint'); if (ph) ph.classList.toggle('ing', n !== 'home'); if (n === 'lobby' || n === 'game') updateChatBtns(); if (n === 'profile') { renderProfile(); renderStats(); if (acct()) Soc.send({ t: 'me' }); } }

  /* ---------- state ---------- */
  var S = { screen: 'home', view: null, net: null, mode: null, session: null, avs: {}, chat: [], unread: 0 };
  var pawnsFor = null;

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
      var timeout = setTimeout(function () { try { ws.close(); } catch (e) {} }, 45000);
      ws.onopen = function () {
        clearTimeout(timeout);
        var was = self.tries; self.tries = 0; banner('');
        var q = self.queue; self.queue = []; q.forEach(function (m) { self.send(m); });
        if (S.session && S.session.code && S.session.secret && !q.length) self.send({ t: 'resume', code: S.session.code, secret: S.session.secret });
        else if (was > 0 && self.resend && !(S.session && S.session.code)) self.send(self.resend); // dropped while searching: search again
      };
      ws.onmessage = function (ev) { var m; try { m = JSON.parse(ev.data); } catch (e) { return; } try { onMsg(m); } catch (e) {} };
      ws.onclose = function () { clearTimeout(timeout); if (!self.closed) self.fail(); };
      ws.onerror = function () {};
    };
    this.fail = function () {
      self.tries++;
      if (self.resend && !(S.session && S.session.code)) { // searching for a match: keep trying, never silently stop
        if (self.tries > 45) { self.closed = true; banner(''); queueUi(false); toast(t('connFail')); S.net = null; return; }
        banner(t('reconnecting')); setTimeout(self.open, Math.min(1000 * self.tries, 4000)); return;
      }
      if (!S.session) { // room create/join not connected yet: a sleeping free server can take ~60s to wake - keep retrying with a clear banner instead of dying after one retry
        if (self.queue.length) {
          if (self.tries > 14) { self.closed = true; banner(''); queueUi(false); toast(t('connFail')); S.net = null; return; }
          banner(t('waking'));
          setTimeout(self.open, Math.min(1000 * self.tries, 5000));
          return;
        }
        if (self.tries >= 1) { self.closed = true; banner(''); toast(t('connFail')); S.net = null; return; }
      }
      banner(t('reconnecting'));
      if (self.tries > 40) { self.closed = true; S.net = null; S.session = null; set('session', ''); banner(''); toast(t('connFail')); goHome(); return; }
      setTimeout(self.open, Math.min(1000 * self.tries, 5000));
    };
    this.send = function (m) {
      if (self.ws && self.ws.readyState === 1) self.ws.send(JSON.stringify(m));
      else self.queue.push(m);
    };
    this.close = function () { self.closed = true; try { self.ws.close(); } catch (e) {} };
    this.open();
  }

  function LocalNet() {
    var self = this;
    this.room = new R.Room('LOCAL', { turnMs: 3600000, botMs: 750 });
    this.conn = { send: function (o) { setTimeout(function () { try { onMsg(o); } catch (e) {} }, 0); } };
    this.send = function (m) {
      if (m.t === 'create') { var r = self.room.join(self.conn, m.name, null, { av: myAvatar() }); self.conn.send({ t: 'joined', code: 'LOCAL', secret: r.player.secret }); self.room.broadcast(); return; }
      if (m.t === 'leave') { self.close(); S.session = null; goHome(); return; }
      try { self.room.handle(self.conn, m); } catch (e) {}
    };
    this.close = function () { self.room.destroy(); };
  }

  function sendNet(m) { if (S.net) S.net.send(m); }

  function onMsg(m) {
    if (m.t === 'qstat') { banner(''); setQStat(m); return; }
    if (m.t === 'qcancelled') { queueUi(false); if (S.net) { S.net.resend = null; S.net.close(); } S.net = null; toast(t('otherDevice')); return; }
    if (m.t === 'joined') {
      if (S.net) S.net.resend = null;
      S.session = { code: m.code, secret: m.secret };
      if (S.invAfterJoin) { Soc.send({ t: 'invite', u: S.invAfterJoin, code: m.code }); S.invAfterJoin = null; }
      if (m.ice && m.ice.length) V.ice = m.ice;
      if (V.on) { for (var pk in V.peers) closePeer(pk); sendNet({ t: 'vjoin' }); }
      if (S.mode === 'online') set('session', JSON.stringify({ code: m.code, secret: m.secret, server: S.net && S.net.url }));
      return;
    }
    if (m.t === 'matched') { queueUi(true, true); return; }
    if (m.t === 'qmres') return;
    if (m.t === 'state') { if (m.s && m.s.phase === 'playing' && S.lastRes) { S.lastRes = null; var rp = $('r-prog'); if (rp) rp.classList.add('hidden'); } queueUi(false); onState(m.s); return; }
    if (m.t === 'rtc') { onRtc(m); return; }
    if (m.t === 'avs') { for (var k in m.m) S.avs[k] = m.m[k]; if (S.view) { renderView(true, true); if (S.screen === 'lobby') renderLobby(); } return; }
    if (m.t === 'chathist') { S.chat = m.list || []; renderChat(); return; }
    if (m.t === 'chat') { S.chat.push(m.m); if (S.chat.length > 60) S.chat.shift(); onChatMsg(m.m); return; }
    if (m.t === 'react') { onReact(m); return; }
    if (m.t === 'info') { toast(t(m.code)); return; }
    if (m.t === 'error') {
      if (m.code === 'noresume') { S.session = null; set('session', ''); toast(t('noresume')); goHome(); return; }
      queueUi(false); toast(t(m.code) || m.code);
      if (m.code === 'muted' || m.code === 'slow') return;
      if (!S.session) { if (S.net) S.net.close(); S.net = null; }
      return;
    }
    if (m.t === 'kicked' || m.t === 'left') { if (m.t === 'kicked') toast(t('kicked')); goHome(); }
  }

  function goHome() {
    stopVoice(false);
    if (S.net) S.net.close();
    S.net = null; S.session = null; S.view = null; S.mode = null; set('session', ''); S.chat = []; S.unread = 0; closeChat();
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


  /* paper grain, inked outlines and a jewel in the centre: pure SVG, no images */
  function boardPaint(svg) {
    var ns = 'http://www.w3.org/2000/svg';
    var defs = svg.querySelector('defs');
    var f = document.createElementNS(ns, 'filter'); f.setAttribute('id', 'paper'); f.setAttribute('x', '0'); f.setAttribute('y', '0'); f.setAttribute('width', '100%'); f.setAttribute('height', '100%');
    f.innerHTML = '<feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .25  0 0 0 0 .15  0 0 0 0 .05  0 0 0 .5 0"/>';
    defs.appendChild(f);
    var g = el('g', { 'pointer-events': 'none' }, svg);
    el('rect', { x: 0, y: 0, width: 15, height: 15, filter: 'url(#paper)', opacity: .5 }, g);
    // ink the track: thin dark lines between cells give the hand-printed look
    var ring = el('rect', { x: 0.06, y: 0.06, width: 14.88, height: 14.88, rx: 0.5, fill: 'none', stroke: '#3a2412', 'stroke-width': 0.12 }, g);
    // jewel
    var jg = el('radialGradient', { id: 'jewel', cx: '.38', cy: '.3', r: '.8' }, defs);
    el('stop', { offset: '0', 'stop-color': '#ffffff' }, jg); el('stop', { offset: '.35', 'stop-color': '#ffe08a' }, jg); el('stop', { offset: '1', 'stop-color': '#c98a1a' }, jg);
    el('circle', { cx: 7.5, cy: 7.62, r: 0.82, fill: 'rgba(0,0,0,.35)' }, g);
    el('circle', { cx: 7.5, cy: 7.5, r: 0.8, fill: 'url(#jewel)', stroke: '#3a2412', 'stroke-width': 0.1 }, g);
    el('circle', { cx: 7.25, cy: 7.25, r: 0.2, fill: 'rgba(255,255,255,.85)' }, g);
  }
  function drawBoard(svg, small) {
    svg.innerHTML = '';
    var defs = el('defs', {}, svg);
    COLORS.forEach(function (c, i) {
      var g = el('linearGradient', { id: 'g' + i + (small ? 's' : ''), x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
      el('stop', { offset: '0', 'stop-color': c }, g); el('stop', { offset: '1', 'stop-color': COLORS_DARK[i] }, g);
    });
    var gl = el('linearGradient', { id: 'gloss' + (small ? 's' : ''), x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': '.38' }, gl); el('stop', { offset: '1', 'stop-color': '#fff', 'stop-opacity': '0' }, gl);
    // quadrants
    YARD.forEach(function (y, i) {
      el('rect', { x: y[0] + 0.15, y: y[1] + 0.15, width: 5.7, height: 5.7, rx: 0.9, fill: 'url(#g' + i + (small ? 's' : '') + ')' }, svg);
      el('rect', { x: y[0] + 0.15, y: y[1] + 0.15, width: 5.7, height: 2.6, rx: 0.9, fill: 'url(#gloss' + (small ? 's' : '') + ')' }, svg);
      el('rect', { x: y[0] + 1, y: y[1] + 1.06, width: 4, height: 4, rx: 0.8, fill: 'rgba(0,0,0,.16)' }, svg);
      el('rect', { x: y[0] + 1, y: y[1] + 1, width: 4, height: 4, rx: 0.8, fill: 'rgba(255,255,255,.93)' }, svg);
      if (!small) YSLOT.forEach(function (s) { el('circle', { cx: y[0] + s[0], cy: y[1] + s[1], r: 0.62, fill: COLORS[i], opacity: 0.22 }, svg); });
    });
    // track cells
    var cellFill = 'var(--cell)', stroke = 'var(--cellline)';
    PATH.forEach(function (p, i) {
      var startOf = i % 13 === 0 ? i / 13 : -1;
      if (!small) el('rect', { x: p[1] + 0.04, y: p[0] + 0.1, width: 0.92, height: 0.92, rx: 0.16, fill: 'rgba(0,0,0,.18)' }, svg);
      el('rect', { x: p[1] + 0.04, y: p[0] + 0.04, width: 0.92, height: 0.92, rx: 0.16, fill: startOf >= 0 ? COLORS[startOf] : cellFill, stroke: stroke, 'stroke-width': 0.04 }, svg);
      if (i % 13 === 8 && !small) star(svg, p[1] + 0.5, p[0] + 0.5, 0.36, '#9aa0c8');
      if (startOf >= 0 && !small) star(svg, p[1] + 0.5, p[0] + 0.5, 0.3, 'rgba(255,255,255,.85)');
    });
    COL.forEach(function (cells, i) {
      cells.forEach(function (p) { if (!small) el('rect', { x: p[1] + 0.04, y: p[0] + 0.1, width: 0.92, height: 0.92, rx: 0.16, fill: 'rgba(0,0,0,.2)' }, svg); el('rect', { x: p[1] + 0.04, y: p[0] + 0.04, width: 0.92, height: 0.92, rx: 0.16, fill: COLORS[i], opacity: 0.88 }, svg); });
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
    if (pawnsFor !== scheme) buildDefs();
    drawBoard(svg, false); drawCenter(svg); boardPaint(svg);
    B.svg = svg; B.toks = {}; B.layer = $('toks'); B.layer.innerHTML = '';
    B.built = true;
  }
  var PAWN_SVG = function (c) {
    var ink = '#3a2412';
    return '<svg viewBox="0 0 40 64"><ellipse cx="20" cy="59" rx="15" ry="4.6" fill="rgba(30,15,5,.4)"/>' +
      '<path d="M6.5 57.5c.5-3 3-4.6 6-5l15 0c3 .4 5.500 2 6 5-1 2.600-6 3.800-13.500 3.800S7.500 60.100 6.500 57.500z" fill="url(#pb' + c + ')" stroke="' + ink + '" stroke-width="1.800"/>' +
      '<path d="M10 53C11.500 44 16 38 16.500 30h7c.5 8 5 14 6.500 23z" fill="url(#pg' + c + ')" stroke="' + ink + '" stroke-width="1.800" stroke-linejoin="round"/>' +
      '<ellipse cx="20" cy="30" rx="9" ry="3.200" fill="url(#pc' + c + ')" stroke="' + ink + '" stroke-width="1.600"/>' +
      '<circle cx="20" cy="19.500" r="11.500" fill="url(#ph' + c + ')" stroke="' + ink + '" stroke-width="1.900"/>' +
      '<ellipse cx="15.800" cy="15" rx="4" ry="2.600" fill="rgba(255,255,255,.75)" transform="rotate(-32 15.800 15)"/>' +
      '<path d="M12 22c2 4.500 12 4.500 16 0" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="1.600" stroke-linecap="round"/></svg>';
  };
  function buildDefs() {
    var h = '';
    for (var i = 0; i < 4; i++) {
      var c = COLORS[i], d = COLORS_DARK[i], l = shade(c, 0.45);
      h += '<linearGradient id="pg' + i + '" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="' + d + '"/><stop offset=".38" stop-color="' + l + '"/><stop offset="1" stop-color="' + d + '"/></linearGradient>' +
        '<radialGradient id="ph' + i + '" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="' + shade(c, 0.6) + '"/><stop offset=".45" stop-color="' + c + '"/><stop offset="1" stop-color="' + shade(c, -0.45) + '"/></radialGradient>' +
        '<linearGradient id="pc' + i + '" x1="0" x2="1"><stop offset="0" stop-color="' + d + '"/><stop offset=".5" stop-color="' + shade(c, 0.3) + '"/><stop offset="1" stop-color="' + d + '"/></linearGradient>' +
        '<linearGradient id="pb' + i + '" x1="0" x2="1"><stop offset="0" stop-color="' + shade(c, -0.55) + '"/><stop offset=".5" stop-color="' + d + '"/><stop offset="1" stop-color="' + shade(c, -0.55) + '"/></linearGradient>';
    }
    $('pdefs').innerHTML = h; pawnsFor = scheme;
  }
  function tokenNode(pi, ti, color) {
    var k = pi + '_' + ti;
    if (B.toks[k]) return B.toks[k];
    var g = document.createElement('div'); g.className = 'tok';
    g.innerHTML = '<div class="pawn">' + PAWN_SVG(color) + '</div>';
    B.layer.appendChild(g);
    B.toks[k] = g;
    return g;
  }

  /* ---------- animation engine for token positions ---------- */
  var anim = {
    disp: null,      // displayed progress per player/token
    queue: [], busy: false, busySince: 0, lastSeq: -1, lastCode: null, gen: 0,
    reset: function () { this.gen++; this.disp = null; this.queue = []; this.busy = false; this.busySince = 0; this.lastSeq = -1; B.built = false; B.toks = {}; }
  };

  var STEP_MS = 300; // one square per step: the piece slides flat along the board, no hop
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
        var nx = (c[0] - 0.5 + dx).toFixed(3), ny = (c[1] - 0.5 + dy).toFixed(3);
        if (node._x !== nx || node._y !== ny) { node._x = nx; node._y = ny; node.style.setProperty('--x', nx); node.style.setProperty('--y', ny); node.style.zIndex = Math.round(c[1] * 10) + 1;  }
        node.firstChild.style.setProperty('--s', sc);
        var mv = it[0] === g.you && legal && legal.indexOf(it[1]) >= 0;
        node._movable = mv; node.classList.toggle('mv', mv);
      });
    }
  }
  // NOTE: SVG transforms are set through the attribute (cross-browser); CSS transition is applied via style below.
  function setPosAttr(node, x, y, sc) { node.setAttribute('transform', 'translate(' + x + ',' + y + ') scale(' + sc + ')'); }


  /* confetti: canvas, no libraries; paper squares and strips falling flat-colour */
  function confetti() {
    var cv = document.getElementById('confetti'); if (!cv) { cv = document.createElement('canvas'); cv.id = 'confetti'; document.body.appendChild(cv); }
    var w = cv.width = innerWidth, h = cv.height = innerHeight, c = cv.getContext('2d'), cols = ['#e5483b', '#3aa655', '#3b7bd8', '#f2b632', '#fff3dc'];
    var P = []; for (var i = 0; i < 80; i++) P.push({ x: Math.random() * w, y: -20 - Math.random() * h * 0.6, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3.5, r: Math.random() * 6, vr: (Math.random() - .5) * .3, s: 6 + Math.random() * 7, c: cols[i % 5] });
    var t0 = Date.now(); cv.style.display = 'block';
    (function f() { c.clearRect(0, 0, w, h); var alive = 0; P.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.r += p.vr; if (p.y < h + 20) alive++; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore(); });
      if (alive && Date.now() - t0 < 4000) requestAnimationFrame(f); else { c.clearRect(0, 0, w, h); cv.style.display = 'none'; } })();
  }


  /* flat board effects: rings and bursts drawn on the plane, never lifting pieces */
  function fx(c, color, kind) {
    var n = document.createElement('div'); n.className = 'fx ' + kind; n.style.setProperty('--x', c[0] - 0.5); n.style.setProperty('--y', c[1] - 0.5); n.style.setProperty('--fc', color);
    if (kind === 'burst') for (var i = 0; i < 8; i++) { var d = document.createElement('i'); d.style.setProperty('--a', (i * 45) + 'deg'); n.appendChild(d); }
    B.layer.appendChild(n); setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 800);
  }

  /* ---------- dice ---------- */
  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  var FACE = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
  var cubeN = { x: 0, y: 0 }, cubeBuilt = false;
  function buildCube() {
    var c = $('cube'); c.innerHTML = '';
    for (var f = 1; f <= 6; f++) { var d = document.createElement('div'); d.className = 'f f' + f; for (var i = 0; i < 9; i++) { var cell = document.createElement('div'); cell.style.display = 'grid'; if (PIPS[f].indexOf(i) >= 0) cell.innerHTML = '<i></i>'; d.appendChild(cell); } c.appendChild(d); }
    cubeBuilt = true;
  }
  var diceShown = { seq: -1 }, rollTimer;
  function showDice(v, color, animate) {
    var d = $('dice'), c = $('cube');
    if (!cubeBuilt) buildCube();
    d.style.setProperty('--dc', color == null ? '#7c5cff' : COLORS[color]);
    v = v || 1;
    var f = FACE[v];
    if (animate) {
      cubeN.x += 360 * (1 + Math.floor(Math.random() * 2)); cubeN.y += 360 * (1 + Math.floor(Math.random() * 2));
      c.style.transition = 'transform .85s cubic-bezier(.15,.75,.25,1)';
      SFX.roll();
    } else { c.style.transition = 'none'; }
    c.style.transform = 'rotateX(' + (f[0] + cubeN.x) + 'deg) rotateY(' + (f[1] + cubeN.y) + 'deg)';
  }


  /* ---------- voice chat (WebRTC mesh, signaling over the room socket) ---------- */
  var V = { on: false, muted: false, stream: null, peers: {}, pm: {}, ice: [{ urls: 'stun:stun.l.google.com:19302' }], busy: false };
  function gum(c) {
    var md = navigator.mediaDevices;
    if (md && md.getUserMedia) return md.getUserMedia(c);
    var g = navigator.getUserMedia || navigator.webkitGetUserMedia || navigator.mozGetUserMedia;
    if (!g) return Promise.reject(new Error('nosupport'));
    return new Promise(function (ok, no) { g.call(navigator, c, ok, no); });
  }
  function voiceSupported() { return !!(window.RTCPeerConnection || window.webkitRTCPeerConnection) && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia || navigator.getUserMedia || navigator.webkitGetUserMedia); }
  function micTap() {
    if (S.mode !== 'online') return;
    if (!V.on) return joinVoice();
    V.muted = !V.muted; setMic(); toast(t(V.muted ? 'micMuted' : 'micOn'));
  }
  function micHang() { stopVoice(true); toast(t('micOff')); }
  function setMic() {
    if (V.stream) V.stream.getAudioTracks().forEach(function (tr) { tr.enabled = !V.muted; });
    updateMic();
  }
  function updateMic() {
    document.querySelectorAll('.micbtn').forEach(function (b) {
      b.classList.toggle('hidden', S.mode !== 'online');
      b.classList.toggle('von', V.on && !V.muted); b.classList.toggle('vmut', V.on && V.muted);
      b.innerHTML = (V.on && V.muted ? ICON.micx : ICON.mic);
      var h = b.parentNode && b.parentNode.querySelector('.hangbtn');
    });
    document.querySelectorAll('.hangbtn').forEach(function (b) { b.classList.toggle('hidden', !V.on); });
  }
  function joinVoice() {
    if (V.busy) return;
    if (!voiceSupported()) return toast(t('micNone'));
    V.busy = true;
    gum({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }).then(function (st) {
      V.busy = false;
      if (S.mode !== 'online' || !S.net) { st.getTracks().forEach(function (x) { x.stop(); }); return; }
      V.stream = st; V.on = true; V.muted = false; setMic();
      sendNet({ t: 'vjoin' }); toast(t('voiceJoin'));
    }, function (e) { V.busy = false; toast(t(e && e.message === 'nosupport' ? 'micNone' : 'micDenied')); });
  }
  function stopVoice(notify) {
    for (var k in V.peers) closePeer(k);
    if (V.stream) V.stream.getTracks().forEach(function (x) { x.stop(); });
    V.stream = null; V.on = false; V.muted = false;
    if (notify) sendNet({ t: 'vleave' });
    updateMic();
  }
  function closePeer(i) {
    var p = V.peers[i]; if (!p) return;
    try { p.pc.close(); } catch (e) {}
    if (p.audio) { try { p.audio.pause(); p.audio.srcObject = null; } catch (e) {} if (p.audio.parentNode) p.audio.parentNode.removeChild(p.audio); }
    delete V.peers[i];
  }
  function rtcSend(to, d) { sendNet({ t: 'rtc', to: +to, d: d }); }
  function mkPeer(i) {
    var RPC = window.RTCPeerConnection || window.webkitRTCPeerConnection;
    var pc = new RPC({ iceServers: V.ice }), p = { pc: pc, q: [], audio: null, have: false };
    V.peers[i] = p;
    V.stream.getTracks().forEach(function (tr) { pc.addTrack(tr, V.stream); });
    pc.onicecandidate = function (e) { if (e.candidate) rtcSend(i, { cand: e.candidate }); };
    pc.ontrack = function (e) {
      var a = p.audio || document.createElement('audio');
      a.autoplay = true; a.setAttribute('playsinline', ''); a.srcObject = e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]);
      a.muted = !!V.pm[i]; p.audio = a; if (!a.parentNode) document.body.appendChild(a);
      var pr = a.play(); if (pr && pr.catch) pr.catch(function () { document.addEventListener('click', function f() { document.removeEventListener('click', f); try { a.play(); } catch (e) {} }); });
    };
    pc.oniceconnectionstatechange = function () {
      if (pc.iceConnectionState === 'failed' && V.peers[i] === p) { try { if (pc.restartIce) pc.restartIce(); } catch (e) {} }
    };
    return p;
  }
  function offerTo(i) {
    var p = mkPeer(i);
    p.pc.createOffer().then(function (o) { return p.pc.setLocalDescription(o); }).then(function () { rtcSend(i, { sdp: p.pc.localDescription }); }, function () { closePeer(i); });
  }
  function onRtc(m) {
    if (!V.on || !V.stream) return;
    var i = m.from, d = m.d || {}, p = V.peers[i];
    if (d.sdp && d.sdp.type === 'offer') {
      if (p) closePeer(i);
      p = mkPeer(i);
      p.pc.setRemoteDescription(new RTCSessionDescription(d.sdp)).then(function () { p.have = true; flushQ(p); return p.pc.createAnswer(); })
        .then(function (a) { return p.pc.setLocalDescription(a); }).then(function () { rtcSend(i, { sdp: p.pc.localDescription }); }, function () { closePeer(i); });
    } else if (d.sdp && d.sdp.type === 'answer' && p) {
      p.pc.setRemoteDescription(new RTCSessionDescription(d.sdp)).then(function () { p.have = true; flushQ(p); }, function () {});
    } else if (d.cand && p) {
      if (p.have) { try { p.pc.addIceCandidate(new RTCIceCandidate(d.cand)); } catch (e) {} } else p.q.push(d.cand);
    }
  }
  function flushQ(p) { p.q.splice(0).forEach(function (c) { try { p.pc.addIceCandidate(new RTCIceCandidate(c)); } catch (e) {} }); }
  // lower seat index makes the offer, so two players never offer at once
  function syncVoice(s) {
    if (!V.on) return;
    s.players.forEach(function (pl, i) {
      if (i === s.you) return;
      if (!pl.v && V.peers[i]) closePeer(i);
      else if (pl.v && !V.peers[i] && s.you < i) offerTo(i);
    });
  }
  function togglePlayerMute(i) {
    V.pm[i] = !V.pm[i];
    var p = V.peers[i]; if (p && p.audio) p.audio.muted = V.pm[i];
    toast(t(V.pm[i] ? 'voicePlayerMute' : 'voicePlayerUnmute')); if (S.view) renderView(true, true);
  }

  /* ---------- tap to move: nearest movable pawn wins (works even when 3D hit-testing or overlays get in the way) ---------- */
  var lastMoveSent = '';
  function tapMove(ev) {
    var s = S.view; if (!s || s.phase !== 'playing' || S.screen !== 'game') return;
    var g = s.game; if (g.turn !== s.you || g.phase !== 'move' || anim.busy) return;
    if (ev.target && ev.target.closest && ev.target.closest('#chatpanel, #msheet, #result, .sheet, .tools, .chips, #greacts, #dice')) return;
    var x = ev.clientX, y = ev.clientY, bw = $('bw').getBoundingClientRect();
    var inBoard = x >= bw.left - 20 && x <= bw.right + 20 && y >= bw.top - 40 && y <= bw.bottom + 60;
    var best = null, bd = 1e9;
    for (var k in B.toks) {
      var n = B.toks[k]; if (!n._movable) continue;
      var r = n.firstChild.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.55;
      var dd = Math.sqrt((cx - x) * (cx - x) + (cy - y) * (cy - y));
      if (dd < bd) { bd = dd; best = k; }
    }
    if (!best || !(bd < 70 || inBoard)) return;
    var key = g.seq + ':' + best; if (key === lastMoveSent) return; lastMoveSent = key;
    var ti = +best.split('_')[1];
    sendNet({ t: 'move', i: ti }); buzz(15);
    for (var q in B.toks) B.toks[q]._movable = false;
  }
  document.addEventListener('click', tapMove, true);

  /* ---------- state handling ---------- */
  function onState(s) {
    S.view = s; syncVoice(s);
    if (s.phase === 'lobby') { anim.reset(); $('result').classList.add('hidden'); if (S.screen !== 'lobby') show('lobby'); renderLobby(); setLobbyInfo(s); return; }
    if (S.screen !== 'game') { show('game'); anim.reset(); }
    if (!B.built) buildBoard();
    anim.queue.push(s);
    pump();
  }

  function pump() {
    if (anim.busy) return;
    var s = anim.queue.shift();
    if (!s) return;
    // far behind (slow phone / background tab): jump straight to the newest server state
    if (anim.queue.length >= 3) { s = anim.queue[anim.queue.length - 1]; anim.queue.length = 0; anim.disp = null; }
    anim.busy = true; anim.busySince = Date.now();
    try {
    var gen = anim.gen, finished = false, iv = null, wd = null;
    var g = s.game;
    var first = anim.disp === null;
    var prevSeq = anim.lastSeq;
    if (first) anim.disp = posSnapshot(g);
    S.view = s;
    var last = g.last;
    var isNew = g.seq !== prevSeq;
    anim.lastSeq = g.seq;
    // every path ends in done(): it runs once, even if a timer throws or the screen was reset meanwhile
    var done = function () {
      if (finished || gen !== anim.gen) return;
      finished = true; clearInterval(iv); clearTimeout(wd);
      anim.disp = posSnapshot(g);
      try { renderView(true); } catch (e) {}
      anim.busy = false; pump();
    };
    var steps = [];
    if (last && last.type === 'move') { if (last.from < 0) steps = [0]; else for (var p = last.from + 1; p <= last.to; p++) steps.push(p); }
    wd = setTimeout(done, steps.length * STEP_MS + 2500); // watchdog: the board can never stay locked
    try {
      if (first || !isNew) { anim.disp = posSnapshot(g); return done(); }
      if (last && last.type === 'move') {
        showDice(last.dice, g.colors[last.who], false);
        var pi = last.who, ti = last.token, i = 0;
        renderView(true, true);
        iv = setInterval(function () {
          if (gen !== anim.gen || !anim.disp) { clearInterval(iv); return; }
          if (i < steps.length) { anim.disp[pi][ti] = steps[i++]; drawTokens(withYou(s), []); SFX.step(); return; }
          clearInterval(iv);
          last.captured.forEach(function (c) { anim.disp[c.player][c.token] = -1; var cn = B.toks[c.player + '_' + c.token]; if (cn) { cn.classList.add('capd'); setTimeout(function () { cn.classList.remove('capd'); }, 600); } });
          anim.disp = posSnapshot(g);
          try { var tc = g.colors[pi], cc = cellCenter(tc, last.to, ti), idx = (13 * tc + last.to) % 52;
            if (last.captured.length) fx(cc, '#e5483b', 'burst'); else if (last.finished || last.to >= 56) fx(cc, '#f2b632', 'burst'); else if (last.to <= 50 && (idx % 13 === 8 || idx % 13 === 0)) fx(cc, '#fff3dc', 'ring'); } catch (e2) {}
          if (last.captured.length) { SFX.cap(); buzz(60); if (S.mode === 'local' && S.net && S.net.room) botReact(S.net.room, 'cap'); } else if (last.finished) SFX.home();
          drawTokens(withYou(s), s.game.legal);
          setTimeout(done, 180);
        }, STEP_MS);
      } else if (last && (last.type === 'rolled' || last.type === 'noMove' || last.type === 'tripleSix')) {
        anim.disp = posSnapshot(g);
        showDice(last.dice, g.colors[last.who], true);
        renderView(true, true);
        setTimeout(done, last.type === 'rolled' ? 700 : 900);
      } else { anim.disp = posSnapshot(g); done(); }
    } catch (e) { done(); }
    } catch (e2) { anim.busy = false; anim.disp = null; } // a broken state must never wedge the board
  }
  // safety net: whatever happens (a dropped frame, an exception, a lost message), the board unlocks itself
  setInterval(function () {
    if (S.screen !== 'game' || !S.view || !S.view.game) return;
    try {
      if (anim.busy && Date.now() - (anim.busySince || 0) > 4000) { anim.busy = false; anim.disp = null; }
      if (!anim.busy && anim.queue.length) pump();
      if (!anim.busy && !anim.queue.length && S.view.game.phase === 'move' && S.view.game.turn === S.view.you) renderView(true);
    } catch (e) {}
  }, 1500);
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
      if (i >= g.colors.length) continue;
      var color = g.colors[i], fin = g.pos[i].filter(function (p) { return p === 56; }).length;
      var d = document.createElement('div');
      d.className = 'chip' + (g.turn === i && g.phase !== 'over' ? ' turn' : '') + (s.players[i].online ? '' : ' off') + (i === s.you ? ' you' : '');
      d.style.setProperty('--cc', COLORS[color]);
      d.innerHTML = '<div class="top2"><span class="cn"></span></div><div class="bar"></div><div class="fin"></div>';
      d.children[0].insertBefore(avNode(s.players[i].av, pname(s, i), 'av'), d.children[0].firstChild);
      d.children[0].lastChild.textContent = pname(s, i); d.children[2].innerHTML = [0,1,2,3].map(function (k) { return '<i' + (k < fin ? ' class="on"' : '') + '></i>'; }).join('');
      d.setAttribute('data-p', i); d.setAttribute('data-c', color);
      if (g.teams) {
        var tg = document.createElement('span'); tg.className = 'ttag';
        tg.textContent = (i % 2 === 0) ? t('teamA') : t('teamB');
        if (i !== s.you && i % 2 === s.you % 2) { d.classList.add('mate'); tg.textContent += ' 🤝'; }
        d.children[0].appendChild(tg);
      }
      if (s.players[i].v) { var vo = document.createElement('span'); vo.className = 'vo' + (V.pm[i] ? ' pm' : ''); vo.innerHTML = V.pm[i] ? ICON.micx : ICON.mic; d.appendChild(vo); if (i !== s.you) { d.classList.add('vtap'); d.onclick = (function (k) { return function () { togglePlayerMute(k); }; })(i); } }
      ch.appendChild(d);
    }
    // board tokens
    if (!anim.disp) anim.disp = posSnapshot(g);
    if (!midAnim) drawTokens(withYou(s), g.phase === 'move' && g.turn === s.you ? g.legal : []);
    // dice + status
    var mine = g.turn === s.you && g.phase !== 'over';
    var canRoll = mine && g.phase === 'roll' && !anim.queue.length;
    var dice = $('dice');
    dice.classList.toggle('can', canRoll); $('s-game').setAttribute('data-side', (g.colors[g.turn] === 0 || g.colors[g.turn] === 3) ? 'l' : 'r'); dice.setAttribute('data-c', g.colors[g.turn]);
    if (!fromAnim) showDice(g.dice || 0, g.colors[g.turn], false);
    else if (g.phase === 'roll' && g.dice == null) showDice(0, g.colors[g.turn], false);
    else $('dice').style.setProperty('--dc', COLORS[g.colors[g.turn]]);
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
    var teamWin = g.teams && (g.winners[0] % 2) === (s.you % 2);
    $('r-title').textContent = g.teams ? (teamWin ? t('teamWin') : t('teamLose')) : (pname(s, g.winners[0])) + ' — ' + t('winner');
    var l = $('r-list'); l.innerHTML = '';
    g.winners.forEach(function (pi, rank) {
      var d = document.createElement('div'); d.className = 'rrow'; d.style.setProperty('--cc', COLORS[g.colors[pi]]);
      if (g.teams) { var tg2 = document.createElement('span'); tg2.className = 'ttag'; tg2.textContent = (pi % 2 === 0 ? t('teamA') : t('teamB')); d.appendChild(tg2); }
      d.innerHTML = '<div class="rk"></div><div class="nm"></div>';
      d.children[0].textContent = rank + 1; d.children[1].textContent = pname(s, pi) + (pi === s.you ? ' ' + t('you2') : '');
      l.appendChild(d);
    });
    var isHost = s.host === s.you || S.mode === 'local';
    var ag = $('b-again'); ag.disabled = !isHost; ag.textContent = isHost ? t('again') : t('waitAgain');
    if ($('result').classList.contains('hidden')) { if (g.winners[0] === s.you) { SFX.win(); confetti(); } }
    $('result').classList.remove('hidden');
  }

  function renderLobby() {
    var s = S.view; if (!s) return;
    $('l-code').textContent = S.mode === 'local' ? '—' : s.code;
    var l = $('l-players'); l.innerHTML = '';
    s.players.forEach(function (p, i) {
      var d = document.createElement('div'); d.className = 'prow';
      d.appendChild(avNode(p.av, p.name, 'av'));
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
    $('b-addbot').classList.toggle('hidden', S.mode === 'online');
    $('b-share').classList.toggle('hidden', S.mode === 'local');
    $('b-invite').classList.toggle('hidden', S.mode !== 'online' || !acct());
  }

  /* ---------- hero art ---------- */
  function drawHero() { var h = $('hero'); if (!h) return; h.innerHTML = ''; h.setAttribute('viewBox', '0 0 15 15'); drawBoard(h, true); drawCenter(h); }

  /* ---------- actions ---------- */
  function playerName() {
    var ac = acct(); if (ac) return ac.user;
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
    banner(t('connecting')); setTimeout(function () { if (S.net && (!S.net.ws || S.net.ws.readyState !== 1) && !S.view && !S.session) banner(t('waking')); }, 4000); // only when the socket really has not opened: a live queue must never show a waking banner
    var base = { name: playerName() };
    var tk = getTicket(); if (tk) base.ticket = tk;
    var ac = acct(); if (ac && ac.token) base.token = ac.token;
    var av = myAvatar(); if (av) base.av = av;
    var firstMsg = Object.assign({}, base, first); if (first && first.t === 'qm') S.net.resend = firstMsg;
    S.net.send(firstMsg);
    // clear connecting banner as soon as the socket is open (a live queue must never look stuck)
    var chk = setInterval(function () { if (!S.net) { clearInterval(chk); return; } var open = S.net.ws && S.net.ws.readyState === 1; if (S.view || open) { banner(''); clearInterval(chk); } }, 300);
  }
  function startLocal(nbots) {
    S.mode = 'local'; S.session = null;
    var net = new LocalNet(); S.net = net;
    net.send({ t: 'create', name: playerName() });
    for (var i = 0; i < nbots; i++) net.room.handle(net.conn, { t: 'addBot' });
    net.room.handle(net.conn, { t: 'start' });
    updateChatBtns();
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

  /* ---------- v1.9.3: reconnect resync + hidden debug panel (background music removed entirely: only short WebAudio sound effects remain) ---------- */
  var APPV = '1.9.6';
  var BUILDT = 'b196';
  var DBG = { errs: [] };
  function dbgLog(x) { DBG.errs.push(String(x).slice(0, 300)); if (DBG.errs.length > 8) DBG.errs.shift(); }
  window.addEventListener('error', function (e) { dbgLog((e.message || 'err') + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno); });
  window.addEventListener('unhandledrejection', function (e) { dbgLog('promise: ' + ((e.reason && e.reason.message) || e.reason)); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    // back from background: ask for a fresh state so a suspended page or a missed message can never leave a dead board
    if (S.session && S.session.code && S.session.code !== 'LOCAL' && S.net && S.net.ws && S.net.ws.readyState === 1) { try { S.net.send({ t: 'sync' }); } catch (e) {} }
  });
  (function () {
    var tmr = null;
    function paint(p) { p.textContent = 'v' + APPV + ' · ' + (S.net && S.net.ws && S.net.ws.readyState === 1 ? 'connected' : 'no-connection') + (S.session && S.session.code ? ' · room ' + S.session.code : '') + '\n' + (DBG.errs.join('\n') || 'no errors'); }
    function mk() {
      var p = $('dbgpanel');
      if (p) { p.remove(); return; }
      p = document.createElement('pre'); p.id = 'dbgpanel';
      p.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#111;color:#7fff9a;font-size:11px;padding:10px;border-radius:10px;max-height:45vh;overflow:auto;direction:ltr;text-align:left;white-space:pre-wrap';
      paint(p); p.onclick = function () { p.remove(); };
      document.body.appendChild(p);
    }
    document.addEventListener('pointerdown', function (e) { var lg = e.target && e.target.closest && e.target.closest('.logo'); if (!lg) return; tmr = setTimeout(mk, 900); }, true);
    document.addEventListener('pointerup', function () { clearTimeout(tmr); }, true);
    document.addEventListener('pointercancel', function () { clearTimeout(tmr); }, true);
  })();

  /* ---------- profile / accounts ---------- */
  var EMO = ['🦁', '🐯', '🦊', '🐼', '🐸', '🦄', '🐙', '🦅', '🐲', '👑', '🚀', '⚡', '🔥', '🎯', '🧠', '😎', '🤠', '👻'];
  function acct() { try { return JSON.parse(get('acct', '') || 'null'); } catch (e) { return null; } }
  function setAcct(a) { set('acct', a ? JSON.stringify(a) : ''); }
  function myAvatar() { return get('av', ''); }

  /* ---------- illustrated animal avatars (inline SVG, drawn in code) ---------- */
  var ANIMALS = {
    fox:    { f: '#e8731f', m: '#fff3dc', bg: '#ffd9a8', ear: 'tri', ei: '#3a2412', nose: '#2b1a0e' },
    cat:    { f: '#9aa3b2', m: '#e9edf3', bg: '#cfe0f5', ear: 'tri', ei: '#f1a9b5', nose: '#d9778a', stripes: 1 },
    dog:    { f: '#c8925a', m: '#f5dfbf', bg: '#e8f0c8', ear: 'drop', ei: '#7a4e2d', nose: '#2b1a0e' },
    panda:  { f: '#ffffff', m: '#ffffff', bg: '#cfe9d6', ear: 'round', ei: '#2b2b2b', nose: '#2b2b2b', patch: '#2b2b2b' },
    bear:   { f: '#8a5a37', m: '#d9b48a', bg: '#f3dcc0', ear: 'round', ei: '#5b3a1e', nose: '#2b1a0e' },
    rabbit: { f: '#f2ecea', m: '#ffffff', bg: '#f9d3dd', ear: 'long', ei: '#f1a9b5', nose: '#e58a9c' },
    lion:   { f: '#f0b23a', m: '#fbe3a8', bg: '#fbe9c6', ear: 'round', ei: '#c98a1a', nose: '#5b3a1e', mane: '#a8641c' },
    tiger:  { f: '#f08a2a', m: '#fff3dc', bg: '#fde0b8', ear: 'round', ei: '#fff3dc', nose: '#2b1a0e', stripes: 1 },
    frog:   { f: '#58b84a', m: '#c9ec9e', bg: '#d7f0d0', ear: 'eyes', ei: '#fff', nose: '#2f7a2a' },
    owl:    { f: '#8b6b4a', m: '#e6d3b3', bg: '#d8d8f0', ear: 'tuft', ei: '#fff', nose: '#f2b632' },
    penguin:{ f: '#2f3b52', m: '#ffffff', bg: '#d6ecf7', ear: 'none', ei: '#fff', nose: '#f2a62a' },
    koala:  { f: '#a7acb6', m: '#d8dbe2', bg: '#e3ead8', ear: 'biground', ei: '#e6d7d7', nose: '#2b2b2b' }
  };
  var ANIMAL_IDS = Object.keys(ANIMALS);
  function animalSvg(id) {
    var a = ANIMALS[id]; if (!a) return '';
    var o = '#3a2412', h = '<svg viewBox="0 0 100 100" class="avsvg"><rect width="100" height="100" fill="' + a.bg + '"/>';
    if (a.mane) h += '<circle cx="50" cy="54" r="40" fill="' + a.mane + '" stroke="' + o + '" stroke-width="3"/>';
    var ears = { tri: [[20, 38, 24, 8, 46, 24], [80, 38, 76, 8, 54, 24]], drop: [[14, 24, 6, 62, 30, 46], [86, 24, 94, 62, 70, 46]], round: null, long: [[30, 34, 30, -6, 44, 30], [70, 34, 70, -6, 56, 30]], tuft: [[24, 36, 20, 8, 42, 26], [76, 36, 80, 8, 58, 26]] };
    var e = a.ear;
    if (e === 'round' || e === 'biground') { var r = e === 'biground' ? 15 : 11; [[24, 26], [76, 26]].forEach(function (p) { h += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" fill="' + (a.patch || a.f) + '" stroke="' + o + '" stroke-width="3"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (r * .5) + '" fill="' + a.ei + '"/>'; }); }
    else if (ears[e]) ears[e].forEach(function (t) { h += '<polygon points="' + t[0] + ',' + t[1] + ' ' + t[2] + ',' + t[3] + ' ' + t[4] + ',' + t[5] + '" fill="' + a.f + '" stroke="' + o + '" stroke-width="3" stroke-linejoin="round"/><polygon points="' + ((t[0] + t[2] + t[4]) / 3 + 0) + ',' + ((t[1] + t[3] + t[5]) / 3 + 3) + ' ' + ((t[0] * 2 + t[2]) / 3) + ',' + ((t[1] * 2 + t[3]) / 3) + ' ' + ((t[4] * 2 + t[2]) / 3) + ',' + ((t[5] * 2 + t[3]) / 3) + '" fill="' + a.ei + '" opacity=".8"/>'; });
    if (e === 'eyes') [[32, 30], [68, 30]].forEach(function (p) { h += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="13" fill="' + a.f + '" stroke="' + o + '" stroke-width="3"/>'; });
    h += '<ellipse cx="50" cy="58" rx="34" ry="31" fill="' + a.f + '" stroke="' + o + '" stroke-width="3.5"/>';
    if (a.stripes) h += '<path d="M50 28v10M38 30l3 9M62 30l-3 9M17 52l9 2M83 52l-9 2" stroke="' + o + '" stroke-width="3" stroke-linecap="round" opacity=".55"/>';
    if (id === 'penguin') h += '<ellipse cx="50" cy="64" rx="22" ry="24" fill="#fff"/>';
    else if (id === 'owl') h += '<ellipse cx="34" cy="50" rx="12" ry="13" fill="' + a.m + '"/><ellipse cx="66" cy="50" rx="12" ry="13" fill="' + a.m + '"/>';
    else if (id === 'panda') h += '<ellipse cx="34" cy="52" rx="9" ry="12" fill="' + a.patch + '" transform="rotate(20 34 52)"/><ellipse cx="66" cy="52" rx="9" ry="12" fill="' + a.patch + '" transform="rotate(-20 66 52)"/>';
    else h += '<ellipse cx="50" cy="68" rx="19" ry="14" fill="' + a.m + '"/>';
    var eyeCol = id === 'frog' ? '#fff' : '#fff';
    var ey = e === 'eyes' ? 30 : 52, ex = e === 'eyes' ? 32 : 35;
    h += '<circle cx="' + ex + '" cy="' + ey + '" r="6.5" fill="' + eyeCol + '" stroke="' + o + '" stroke-width="2"/><circle cx="' + (100 - ex) + '" cy="' + ey + '" r="6.5" fill="' + eyeCol + '" stroke="' + o + '" stroke-width="2"/><circle cx="' + (ex + 1) + '" cy="' + (ey + 1) + '" r="3.2" fill="#1d120a"/><circle cx="' + (99 - ex) + '" cy="' + (ey + 1) + '" r="3.2" fill="#1d120a"/><circle cx="' + (ex + 2) + '" cy="' + ey + '" r="1.1" fill="#fff"/><circle cx="' + (100 - ex + 1) + '" cy="' + ey + '" r="1.1" fill="#fff"/>';
    if (id === 'owl' || id === 'penguin') h += '<polygon points="44,62 56,62 50,72" fill="' + a.nose + '" stroke="' + o + '" stroke-width="2" stroke-linejoin="round"/>';
    else { h += '<ellipse cx="50" cy="63" rx="6" ry="4.4" fill="' + a.nose + '"/><path d="M50 67v4M42 73c4 4 12 4 16 0" fill="none" stroke="' + o + '" stroke-width="2.4" stroke-linecap="round"/>'; }
    return h + '</svg>';
  }
  function avNode(id, name, cls, direct) {
    var d = document.createElement('div'); d.className = cls || 'av';
    var a = direct || (id && S.avs[id]) || '';
    if (a.indexOf('data:image') === 0) { var im = document.createElement('img'); im.src = a; im.alt = ''; d.appendChild(im); }
    else if (a.indexOf('a:') === 0 && ANIMALS[a.slice(2)]) { d.innerHTML = animalSvg(a.slice(2)); d.classList.add('ill'); }
    else if (a.indexOf('e:') === 0) d.textContent = a.slice(2);
    else d.textContent = (name || '?').trim().charAt(0).toUpperCase();
    return d;
  }
  function renderAcct() {
    var ac = acct(), b = $('acctav'); if (!b) return;
    var n = avNode(null, ac ? ac.user : t('guest'), 'av', myAvatar()); b.replaceWith(n); n.id = 'acctav';
    $('acctname').textContent = ac ? ac.user : t('guest');
    if (!Soc.me || !ac) $('acctsub').textContent = ac ? t('tapProfile') : t('guestSub');
    renderHomeCard();
    var nm = $('name'); nm.readOnly = !!ac; if (ac) nm.value = ac.user;
  }
  function renderProfile() {
    var ac = acct(), p = $('p-av'); var n = avNode(null, ac ? ac.user : t('guest'), 'av big', myAvatar()); p.replaceWith(n); n.id = 'p-av';
    var pr = $('p-presets'); pr.innerHTML = '';
    ANIMAL_IDS.forEach(function (k) { var b = document.createElement('button'); b.innerHTML = animalSvg(k); b.className = 'ill' + (myAvatar() === 'a:' + k ? ' sel' : ''); b.onclick = function () { setAvatar('a:' + k); }; pr.appendChild(b); });
    EMO.forEach(function (e) { var b = document.createElement('button'); b.textContent = e; if (myAvatar() === 'e:' + e) b.className = 'sel'; b.onclick = function () { setAvatar('e:' + e); }; pr.appendChild(b); });
    $('p-form').classList.toggle('hidden', !!ac); $('p-in').classList.toggle('hidden', !ac);
    if (ac) $('p-who').textContent = t('signedAs') + ': ' + ac.user;
  }
  function setAvatar(a) {
    set('av', a); renderProfile(); renderAcct();
    var ac = acct(); if (ac && ac.token) rpc({ t: 'setavatar', token: ac.token, av: a }).catch(function () {});
  }
  function resizeImage(file, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var im = new Image();
      im.onload = function () {
        var c = document.createElement('canvas'), sz = 96; c.width = c.height = sz;
        var x = c.getContext('2d'), m = Math.min(im.width, im.height);
        x.drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, sz, sz);
        var q = 0.8, out = c.toDataURL('image/jpeg', q);
        while (out.length > 12000 && q > 0.3) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
        cb(out.length <= 15000 ? out : null);
      };
      im.onerror = function () { cb(null); };
      im.src = fr.result;
    };
    fr.onerror = function () { cb(null); };
    fr.readAsDataURL(file);
  }
  function rpc(msg) {
    return new Promise(function (resolve, reject) {
      var url = serverUrl(); if (!url) return reject(new Error('noServer'));
      var done = false, ws;
      try { ws = new WebSocket(url); } catch (e) { return reject(e); }
      var to = setTimeout(function () { if (!done) { done = true; try { ws.close(); } catch (e) {} reject(new Error('timeout')); } }, 40000);
      ws.onopen = function () { ws.send(JSON.stringify(msg)); };
      ws.onmessage = function (ev) { var m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (m.t === 'auth' && !done) { done = true; clearTimeout(to); try { ws.close(); } catch (e) {} resolve(m); } };
      ws.onerror = function () { if (!done) { done = true; clearTimeout(to); reject(new Error('conn')); } };
      ws.onclose = function () { if (!done) { done = true; clearTimeout(to); reject(new Error('conn')); } };
    });
  }
  // ---- Google sign-in: GIS button on the web, system browser + ludo://auth deep link inside the APK
  var GG = { id: '', loaded: false };
  function googleDone(cred) {
    toast(t('connecting'));
    rpc({ t: 'google', credential: cred }).then(function (r) {
      if (!r.ok) return toast(t(r.err) || r.err);
      setAcct({ user: r.user, token: r.token });
      if (r.av) set('av', r.av);
      afterLogin('google');
    }).catch(function () { toast(t('connFail')); });
  }
  window.onGoogleCred = function (c) { googleDone(c); };
  function httpBase() { var u = serverUrl(); return u ? u.replace(/^ws/i, 'http') : ''; }
  function initGoogle() {
    var box = $('g-box'); if (!box || !httpBase()) return;
    fetch(httpBase() + '/gconfig').then(function (r) { return r.json(); }).then(function (j) {
      GG.id = j.id || ''; if (!GG.id) return;
      box.classList.remove('hidden'); $('g-box2').classList.remove('hidden');
      if (location.protocol === 'file:') {
        ['g-btn', 'g-btn2'].forEach(function (bid, k) { $(bid).innerHTML = '<button class="btn gbtn" id="b-google' + k + '"><b>G</b> ' + t('googleBtn') + '</button>'; $('b-google' + k).onclick = function () { location.href = httpBase() + '/gauth'; }; });
      } else {
        var go = function () {
          if (!window.google || !google.accounts) return setTimeout(go, 300);
          google.accounts.id.initialize({ client_id: GG.id, callback: function (r) { googleDone(r.credential); } });
          ['g-btn', 'g-btn2'].forEach(function (bid) { google.accounts.id.renderButton($(bid), { theme: 'filled_black', size: 'large', shape: 'rectangular', text: 'continue_with', width: 280 }); });
        };
        if (!GG.loaded) { GG.loaded = true; var sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; document.head.appendChild(sc); }
        go();
      }
    }).catch(function () {});
  }
  if (window.__gcred) { var gc = window.__gcred; window.__gcred = null; setTimeout(function () { googleDone(gc); }, 500); }
  function doAuth(op) {
    var u = ($('p-user').value || '').trim(), p = $('p-pass').value || '';
    if (!u || !p) return;
    var btn = $(op === 'login' ? 'b-login' : 'b-register'); btn.disabled = true;
    toast(t('connecting')); setTimeout(function () { if (btn.disabled) banner(t('waking')); }, 4000);
    rpc({ t: op, user: u, pass: p, av: myAvatar() }).then(function (r) {
      btn.disabled = false; banner('');
      if (!r.ok) return toast(t(r.err) || r.err);
      setAcct({ user: r.user, token: r.token });
      if (r.av && !myAvatar()) set('av', r.av);
      else if (r.av && op === 'login') set('av', r.av);
      toast(t(op === 'login' ? 'loggedIn' : 'created')); renderAcct(); renderProfile(); Soc.start();
    }).catch(function () { btn.disabled = false; banner(''); toast(t('connFail')); });
  }
  // after a server redeploy the account file may be gone: quietly re-create it from the saved credentials
  function healAccount() {
    var ac = acct(); if (!ac || !ac.pass || !serverUrl()) { if (ac && ac.pass) { delete ac.pass; setAcct(ac); } return; }
    rpc({ t: 'login', user: ac.user, pass: ac.pass }).then(function (r) {
      if (r.ok) { ac.token = r.token; setAcct(ac); Soc.start(); }
      else if (r.err === 'nouser') return rpc({ t: 'register', user: ac.user, pass: ac.pass, av: myAvatar() }).then(function (r2) { if (r2.ok) { ac.token = r2.token; setAcct(ac); Soc.start(); } });
    }).catch(function () {});
  }

  /* ---------- settings screen ---------- */
  function buildSettings() {
    var g = $('set-themes'); if (!g) return; g.innerHTML = '';
    THEMES.forEach(function (id) {
      var b = document.createElement('button'); b.className = 'sw' + (id === board ? ' sel' : '');
      var pv = THEME_PV[id];
      b.innerHTML = '<div class="pv" style="background:' + pv[1] + '"><i style="background:' + pv[0] + '"></i><i style="background:' + pv[0] + '"></i><i style="background:' + pv[0] + '"></i><i style="background:' + pv[0] + '"></i></div><span>' + t('th_' + id) + '</span>';
      b.onclick = function () { board = id; set('board', id); g.querySelectorAll('button').forEach(function (x) { x.classList.toggle('sel', x === b); }); applySettings(); };
      g.appendChild(b);
    });
    var sc = $('set-schemes'); sc.innerHTML = '';
    Object.keys(SCHEMES).forEach(function (id) {
      var b = document.createElement('button'); b.className = 'sw' + (id === scheme ? ' sel' : '');
      b.innerHTML = '<div class="pv" style="background:var(--card)">' + SCHEMES[id].map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</div><span>' + t('sc_' + id) + '</span>';
      b.onclick = function () { scheme = id; set('scheme', id); setScheme(id); sc.querySelectorAll('button').forEach(function (x) { x.classList.toggle('sel', x === b); }); applySettings(); };
      sc.appendChild(b);
    });
    function seg(id, cur, fn) { document.querySelectorAll('#' + id + ' button').forEach(function (b) { b.classList.toggle('sel', b.getAttribute('data-v') === cur); b.onclick = function () { fn(b.getAttribute('data-v')); }; }); }
    seg('set-3d', d3 ? '1' : '0', function (v) { d3 = v === '1'; set('d3', v); applySettings(); });
    seg('set-mode', theme, function (v) { theme = v; set('theme', v); applySettings(); });
    seg('set-lang', lang, function (v) { lang = v; set('lang', v); applySettings(); });
    seg('set-snd', sound ? '1' : '0', function (v) { sound = v === '1'; set('sound', v); applySettings(); });
  }

  /* ---------- chat + reactions ---------- */
  var EMOJI = ['👍', '😂', '😮', '😡', '👏', '🔥', '❤️', '😭'];
  function muted() { try { return JSON.parse(get('muted', '[]')); } catch (e) { return []; } }
  function isMuted(name) { return muted().indexOf(name) >= 0; }
  function buildReacts() {
    ['creacts', 'greacts'].forEach(function (id) {
      var el = $(id); if (!el) return; el.innerHTML = '';
      EMOJI.forEach(function (e, i) { var b = document.createElement('button'); b.textContent = e; b.onclick = function () { sendNet({ t: 'react', e: i }); }; el.appendChild(b); });
    });
    var ph = $('cphr'); if (ph) { ph.innerHTML = '';
      (I[lang].phrList || []).forEach(function (txt) {
        var b = document.createElement('button'); b.className = 'phr'; b.textContent = txt;
        b.onclick = function () { sendNet({ t: 'chat', text: txt }); };
        ph.appendChild(b);
      });
    }
  }
  function chatOpen() { return !$('chat').classList.contains('hidden'); }
  function openChat() { S.unread = 0; updateChatBtns(); $('chat').classList.remove('hidden'); renderChat(); }
  function closeChat() { var c = $('chat'); if (c) c.classList.add('hidden'); }
  function updateChatBtns() {
    updateMic();
    ['tools-lobby', 'tools-game'].forEach(function (id) {
      var b = $('chatbtn-' + id); if (!b) return;
      b.classList.toggle('hidden', S.mode !== 'online');
      var bd = b.querySelector('.badge'); if (bd) { bd.textContent = S.unread > 9 ? '9+' : S.unread; bd.classList.toggle('hidden', !S.unread); }
    });
    $('greacts').classList.toggle('hidden', !S.view);
  }
  function renderChat() {
    var l = $('cmsgs'); if (!l) return; l.innerHTML = '';
    var s = S.view;
    S.chat.forEach(function (m) {
      if (isMuted(m.name)) return;
      var me = s && m.i === s.you;
      var row = document.createElement('div'); row.className = 'cm' + (me ? ' me' : '');
      var p = s && s.players[m.i];
      if (p) row.style.setProperty('--cc', p.color != null ? COLORS[p.color] : 'var(--accent)');
      row.appendChild(avNode(p && p.av, m.name, 'av sm'));
      var box = document.createElement('div');
      var who = document.createElement('div'); who.className = 'who'; who.textContent = m.name;
      var bub = document.createElement('div'); bub.className = 'bub'; bub.textContent = m.text;
      if (!me) box.appendChild(who); box.appendChild(bub); row.appendChild(box);
      if (!me) { var mo = document.createElement('button'); mo.className = 'more'; mo.textContent = '⋯'; mo.onclick = function () { openMsgSheet(m); }; row.appendChild(mo); }
      l.appendChild(row);
    });
    l.scrollTop = l.scrollHeight;
  }
  function onChatMsg(m) {
    if (isMuted(m.name)) return;
    if (chatOpen()) renderChat(); else { S.unread++; updateChatBtns(); beep(880, 0.07, 'sine', 0.05); }
  }
  var sheetMsg = null;
  function openMsgSheet(m) {
    sheetMsg = m; $('ms-name').textContent = m.name;
    $('ms-mute').textContent = isMuted(m.name) ? t('unmute') : t('mute');
    $('msheet').classList.remove('hidden');
  }
  function onReact(m) {
    var s = S.view; if (!s || !s.players[m.i]) return;
    if (isMuted(s.players[m.i].name)) return;
    var chip = document.querySelector('#chips .chip[data-p="' + m.i + '"]');
    if (chip) { var f = document.createElement('span'); f.className = 'floaty'; f.textContent = EMOJI[m.e] || '👍'; chip.appendChild(f); setTimeout(function () { f.remove(); }, 1900); }
    beep(990, 0.05, 'triangle', 0.04);
  }
  function botReact(room, kind) {
    var bots = []; room.players.forEach(function (p, i) { if (p.bot) bots.push(i); });
    if (!bots.length || Math.random() > 0.45) return;
    var i = bots[Math.floor(Math.random() * bots.length)];
    var e = kind === 'cap' ? [3, 1, 7][Math.floor(Math.random() * 3)] : [0, 4, 5][Math.floor(Math.random() * 3)];
    setTimeout(function () { onReact({ i: i, e: e }); }, 500 + Math.random() * 900);
  }


  /* ================= v1.5: social, ranking, daily reward, quick match ================= */
  var AR5 = {
    googleBtn: 'سجّل بحساب جوجل', google: 'تعذّر الدخول بجوجل', 
    playOnline: 'العب أونلاين', playOnlineSub: 'ماتش سريع مع لاعبين حقيقيين', playFriends: 'العب مع صحابك', playFriendsSub: 'اعمل غرفة وابعت الكود',
    playBotsSub: 'من غير نت', playersOnline: 'لاعب أونلاين', roomsLive: 'غرفة شغّالة', friendsOnline: 'صحابك أونلاين', friendsHero: 'العب مع صحابك وادعيهم', lbHero: 'مين الأقوى؟ الأبطال هنا', friends: 'الأصدقاء', leaderboard: 'الترتيب', dailyTitle: 'هدية اليوم', claim: 'استلم', searching: 'بندوّر على لاعبين…',
    searchingSub: 'بنستنا لاعبين حقيقيين، مفيش كمبيوتر', matchedMsg: 'لقينا لاعبين! الماتش هيبدأ', guestRank: 'سجّل دخول عشان تدخل الترتيب',
    myCode: 'كودك للأصدقاء', copy: 'انسخ', add: 'إضافة', addHint: 'اكتب اسم المستخدم أو كود الصديق', requests: 'طلبات الصداقة', noFriends: 'لسه مفيش أصدقاء. ضيف حد بالاسم أو الكود.',
    invitesYou: 'بيدعوك للعب', accept: 'قبول', decline: 'رفض', inviteFriends: 'ادعُ صديق', invite: 'ادعُ', online: 'متصل', offline: 'غير متصل', remove: 'حذف', block: 'حظر', unblock: 'إلغاء الحظر',
    stats: 'الإحصائيات', achievements: 'الإنجازات', wins: 'فوز', games: 'لعبة', rating: 'تصنيف', level: 'مستوى', streak: 'أيام متتالية', lbEmpty: 'لسه مفيش لاعبين في الترتيب. العب ماتش أونلاين!',
    yourRank: 'ترتيبك', requestSent: 'اتبعت طلب الصداقة', friendAdded: 'بقيتوا أصدقاء', inviteSent: 'اتبعت الدعوة', copiedCode: 'اتنسخ الكود', signInFirst: 'سجّل دخول الأول',
    f_nouser: 'مفيش لاعب بالاسم ده', f_self: 'ده حسابك', f_blocked: 'مش ممكن', f_already: 'أصدقاء بالفعل', f_limit: 'وصلت للحد الأقصى', f_rate: 'براحة شوية، حاول بعد دقيقة', f_notfriend: 'مش صديق', f_noroom: 'الغرفة مش متاحة', f_offline: 'الصديق أوف لاين', f_badtoken: 'سجّل دخول تاني', f_claimed: 'استلمت هدية النهارده',
    tier_bronze: 'برونز', tier_silver: 'فضة', tier_gold: 'ذهب', tier_platinum: 'بلاتين', tier_diamond: 'دايموند', tier_master: 'ماستر',
    rankedPlay: 'العب تصنيفي', rankedSub: 'ماتشات مصنّفة ضد لاعبين حقيقيين', rankedModes: 'اختار المود', m1v1: 'واحد ضد واحد', m1v1Sub: 'ماتش سريع 1v1', m2v2: 'فريقين 2 ضد 2', m2v2Sub: 'انت وشريكك ضد فريق', mFfa: '٤ لاعبين', mFfaSub: 'كل واحد لنفسه', mAny: 'ماتش عشوائي', mAnySub: 'مع أي حد مستني، بيبدأ بسرعة', startsIn: 'هيبدأ خلال',
    friendlyPlay: 'العب مع أصحابك', friendlySub: 'غرفة خاصة بكود', friendlyHero: 'اعمل غرفة وابعت الكود، أو ادخل بكود صاحبك', createRoomHint: 'هتعمل غرفة خاصة وتاخد كود تبعته لصحابك', joinFriends: 'ادخل بكود أو ادعُ صديق',
    nextTier: 'نقطة للمستوى الجاي', maxTier: 'أعلى مستوى! 👑', teamA: 'فريق ١', teamB: 'فريق ٢', teamWin: 'فريقك كسب! 🏆', teamLose: 'فريقك خسر', rankedGames: 'ماتش تصنيفي', signInRanked: 'سجّل دخول عشان ماتشاتك تتحسب في الترتيب',
    ach_firstWin: 'أول فوز', ach_wins10: '١٠ انتصارات', ach_games25: '٢٥ ماتش', ach_streak3: '٣ أيام متتالية', ach_streak7: 'أسبوع متواصل', ach_friend1: 'أول صديق', ach_gold: 'وصلت للذهب',
      phrList: ['برافو! 👏', 'حظ أوفر المرة الجاية 🍀', 'ههههه 😂', 'يلا بينا 🎲', 'ما شاء الله 🔥', 'مبروك 🏆', 'لا دي حرامية 😅', 'دورك بقى ⏳'],
    gotXp: 'مكسب', ratingNow: 'التصنيف', unranked: 'ماتش ودّي (من غير تصنيف)', achUnlocked: 'إنجاز جديد'
  };
  var EN5 = {
    googleBtn: 'Continue with Google', google: 'Google sign-in failed', 
    playOnline: 'Play online', playOnlineSub: 'Quick match with real players', playFriends: 'Play with friends', playFriendsSub: 'Make a room, share the code',
    playBotsSub: 'Works offline', playersOnline: 'players online', roomsLive: 'rooms live', friendsOnline: 'friends online', friendsHero: 'Play together, invite anytime', lbHero: 'Who is the best? Champions live here', friends: 'Friends', leaderboard: 'Ranking', dailyTitle: 'Daily gift', claim: 'Claim', searching: 'Finding players…',
    searchingSub: 'Real players only, no bots', matchedMsg: 'Players found! Match starting', guestRank: 'Sign in to join the ranking',
    myCode: 'Your friend code', copy: 'Copy', add: 'Add', addHint: 'Enter a username or a friend code', requests: 'Friend requests', noFriends: 'No friends yet. Add someone by name or code.',
    invitesYou: 'invites you to play', accept: 'Accept', decline: 'Decline', inviteFriends: 'Invite a friend', invite: 'Invite', online: 'Online', offline: 'Offline', remove: 'Remove', block: 'Block', unblock: 'Unblock',
    stats: 'Stats', achievements: 'Achievements', wins: 'Wins', games: 'Games', rating: 'Rating', level: 'Level', streak: 'Day streak', lbEmpty: 'Nobody is ranked yet. Play an online match!',
    yourRank: 'Your rank', requestSent: 'Friend request sent', friendAdded: 'You are friends now', inviteSent: 'Invite sent', copiedCode: 'Code copied', signInFirst: 'Sign in first',
    f_nouser: 'No player with that name', f_self: 'That is you', f_blocked: 'Not possible', f_already: 'Already friends', f_limit: 'Limit reached', f_rate: 'Slow down, try again in a minute', f_notfriend: 'Not a friend', f_noroom: 'Room not available', f_offline: 'Friend is offline', f_badtoken: 'Please sign in again', f_claimed: 'Already claimed today',
    tier_bronze: 'Bronze', tier_silver: 'Silver', tier_gold: 'Gold', tier_platinum: 'Platinum', tier_diamond: 'Diamond', tier_master: 'Master',
    rankedPlay: 'Ranked', rankedSub: 'Rated matches vs real players', rankedModes: 'Pick a mode', m1v1: '1 vs 1', m1v1Sub: 'Quick duel', m2v2: '2 vs 2 teams', m2v2Sub: 'You and a partner vs a team', mFfa: '4 players', mFfaSub: 'Free-for-all', mAny: 'Random match', mAnySub: 'Pairs whoever is waiting, starts fast', startsIn: 'starting in',
    friendlyPlay: 'Play with friends', friendlySub: 'Private room with a code', friendlyHero: 'Create a room and share the code, or join with a code', createRoomHint: 'Creates a private room and gives you a code to share', joinFriends: 'Join with a code or invite a friend',
    nextTier: 'points to the next tier', maxTier: 'Top tier! 👑', teamA: 'Team 1', teamB: 'Team 2', teamWin: 'Your team wins! 🏆', teamLose: 'Your team lost', rankedGames: 'ranked matches', signInRanked: 'Sign in so your matches count in the ranking',
    ach_firstWin: 'First win', ach_wins10: '10 wins', ach_games25: '25 matches', ach_streak3: '3 day streak', ach_streak7: '7 day streak', ach_friend1: 'First friend', ach_gold: 'Reached Gold',
      phrList: ['Nice! 👏', 'Good luck 🍀', '😂😂', "Let's go 🎲", 'Well played 🔥', 'GG 🏆', 'So close 😅', 'Your turn ⏳'],
    gotXp: 'Earned', ratingNow: 'Rating', unranked: 'Friendly match (unranked)', achUnlocked: 'Achievement unlocked'
  };
  Object.keys(AR5).forEach(function (k) { I.ar[k] = AR5[k]; }); Object.keys(EN5).forEach(function (k) { I.en[k] = EN5[k]; });
  var TIER_ICON = { bronze: '🥉', silver: '🥈', gold: '🥇', platinum: '💠', diamond: '💎', master: '👑' };
  var ACH_ICON = { firstWin: '🏆', wins10: '🔟', games25: '🎲', streak3: '🔥', streak7: '🌟', friend1: '🤝', gold: '🥇' };

  var Soc = {
    ws: null, tries: 0, timer: null, me: null, friends: [], inReq: [], outReq: [], blocked: [], stopped: true,
    start: function () {
      var ac = acct(); if (!ac || !ac.token || !serverUrl()) return;
      if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) return;
      this.stopped = false; var self = this, ws;
      try { ws = new WebSocket(serverUrl()); } catch (e) { return; }
      this.ws = ws;
      ws.onopen = function () { self.tries = 0; self.send({ t: 'hello' }); };
      ws.onmessage = function (ev) { var m; try { m = JSON.parse(ev.data); } catch (e) { return; } self.onMsg(m); };
      ws.onclose = function () { if (self.ws === ws) self.ws = null; if (!self.stopped) { self.tries++; clearTimeout(self.timer); self.timer = setTimeout(function () { self.start(); }, Math.min(3000 * self.tries, 60000)); } };
      ws.onerror = function () {};
    },
    stop: function () { this.stopped = true; clearTimeout(this.timer); try { if (this.ws) this.ws.close(); } catch (e) {} this.ws = null; this.me = null; this.friends = []; this.inReq = []; renderHomeCard(); },
    send: function (m) { var ac = acct(); if (!ac || !ac.token || !this.ws || this.ws.readyState !== 1) return false; m.token = ac.token; this.ws.send(JSON.stringify(m)); return true; },
    onMsg: function (m) {
      if (m.t === 'me') { this.me = m.p; this.friends = m.friends || []; this.inReq = m.inReq || []; this.outReq = m.outReq || []; this.blocked = m.blocked || []; renderHomeCard(); if (S.screen === 'friends') renderFriends(); if (S.screen === 'profile') renderStats(); return; }
      if (m.t === 'presence') { for (var i = 0; i < this.friends.length; i++) if (this.friends[i].u === m.u) this.friends[i].on = m.on; if (S.screen === 'friends') renderFriends(); return; }
      if (m.t === 'invite') { showInvite(m); return; }
      if (m.t === 'ach') { SFX.win(); toast('🏅 ' + t('achUnlocked') + ': ' + t('ach_' + m.id) + ' +' + m.xp + ' XP'); return; }
      if (m.t === 'gameres') { S.lastRes = m; renderProgress(); return; }
      if (m.t === 'faddres') { if (m.ok) toast(t('requestSent')); else toast(t('f_' + m.err) || m.err); return; }
      if (m.t === 'faccres') { if (m.ok) { toast(t('friendAdded')); SFX.home(); } return; }
      if (m.t === 'inviteres') { toast(m.ok ? t('inviteSent') : (t('f_' + m.err) || m.err)); return; }
      if (m.t === 'dailyres') { if (m.ok) { SFX.reward(); floatGift(); toast('🎁 +' + m.gain + ' XP · 🔥 ' + m.streak); } else toast(t('f_' + m.err) || m.err); return; }
      if (m.t === 'lbres') { renderLb(m); return; }
      if (m.t === 'hellores' && m.err === 'badtoken') { sessionExpired(); return; }
    }
  };

  function renderHomeCard() {
    var p = Soc.me, ac = acct();
    var rb = $('rankbadge'), xb = $('xpbar'), db = $('b-daily');
    if ($('rk-myrank')) $('rk-myrank').textContent = p ? p.rating : '·';
    paintRankChips();
    if (S.screen === 'ranked') renderRanked();
    if (S.screen === 'friendly') renderFriendlyList();
    if (!rb) return;
    if (!ac || !p) { rb.classList.add('hidden'); xb.classList.add('hidden'); db.classList.add('hidden'); $('acctsub').textContent = ac ? t('tapProfile') : t('guestSub'); updateBadge(); return; }
    rb.classList.remove('hidden'); xb.classList.remove('hidden');
    rb.innerHTML = '<span class="ri">' + TIER_ICON[p.tier] + '</span><b>' + p.rating + '</b>';
    rb.className = 'rank t-' + p.tier;
    var span = Math.max(1, p.lvlTo - p.lvlFrom), pct = Math.max(0, Math.min(100, (p.xp - p.lvlFrom) / span * 100));
    $('xpfill').style.width = pct + '%';
    $('acctsub').textContent = t('level') + ' ' + p.level + ' · ' + t('tier_' + p.tier);
    db.classList.toggle('hidden', !p.dailyReady);
    $('dailySub').textContent = '🔥 ' + (p.streak || 0) + ' ' + t('streak');
    updateBadge();
  }
  function updateBadge() { var b = $('frbadge'); if (!b) return; var n = Soc.inReq.length; b.textContent = n; b.classList.toggle('hidden', !n); }
  function floatGift() { var e = document.createElement('div'); e.className = 'floaty'; e.textContent = '🎁'; e.style.top = '30%'; $('app').appendChild(e); setTimeout(function () { e.remove(); }, 1900); }
  function showInvite(m) {
    var pop = $('invpop'); S.inv = m; var n = avNode(null, m.from, 'av', m.av || ''); n.id = 'inv-av'; $('inv-av').replaceWith(n);
    $('inv-name').textContent = m.from; pop.classList.remove('hidden'); SFX.home(); buzz(40);
    clearTimeout(S.invT); S.invT = setTimeout(function () { pop.classList.add('hidden'); }, 25000);
  }
  function friendRow(f, mode) {
    var d = document.createElement('div'); d.className = 'prow fr'; d.style.setProperty('--k', S.rowK = (S.rowK || 0) + 1);
    var a = avNode(null, f.u, 'av', f.av || ''); d.appendChild(a);
    var nm = document.createElement('div'); nm.className = 'nm'; nm.innerHTML = '<b></b><small></small>'; nm.children[0].textContent = f.u;
    nm.children[1].textContent = TIER_ICON[f.tier] + ' ' + f.rating + ' · ' + t('level') + ' ' + f.level; d.appendChild(nm);
    if (mode === 'friend') {
      var dot = document.createElement('i'); dot.className = 'dot' + (f.on ? ' on' : ''); dot.title = f.on ? t('online') : t('offline'); d.appendChild(dot);
      if (S.invCode && f.on) { var b = document.createElement('button'); b.className = 'btn small primary'; b.textContent = t('invite'); b.onclick = function () { Soc.send({ t: 'invite', u: f.u, code: S.invCode }); b.disabled = true; setTimeout(function () { b.disabled = false; }, 4000); }; d.appendChild(b); }
      var mb = document.createElement('button'); mb.className = 'kick'; mb.textContent = '⋯'; mb.onclick = function () { friendMenu(f); }; d.appendChild(mb);
    } else {
      var y = document.createElement('button'); y.className = 'btn small primary'; y.textContent = t('accept'); y.onclick = function () { Soc.send({ t: 'facc', u: f.u }); }; d.appendChild(y);
      var n2 = document.createElement('button'); n2.className = 'kick'; n2.textContent = '✕'; n2.onclick = function () { Soc.send({ t: 'fdec', u: f.u }); }; d.appendChild(n2);
    }
    return d;
  }
  function friendMenu(f) {
    var c = prompt(f.u + '\n1 = ' + t('remove') + '\n2 = ' + t('block'), '');
    if (c === '1') Soc.send({ t: 'frem', u: f.u }); else if (c === '2') Soc.send({ t: 'fblock', u: f.u });
  }
  function renderFriends() {
    $('fr-mycode').textContent = (Soc.me && Soc.me.code) || '------'; paintLive();
    var r = $('fr-reqs'); r.innerHTML = ''; Soc.inReq.forEach(function (f) { r.appendChild(friendRow(f, 'req')); });
    $('fr-reqcard').classList.toggle('hidden', !Soc.inReq.length);
    var l = $('fr-list'); l.innerHTML = '';
    S.rowK = 0; var fs = Soc.friends.slice().sort(function (a, b) { return (b.on ? 1 : 0) - (a.on ? 1 : 0) || a.u.localeCompare(b.u); });
    fs.forEach(function (f) { l.appendChild(friendRow(f, 'friend')); });
    $('fr-empty').classList.toggle('hidden', !!fs.length);
    $('fr-title').textContent = t('friends') + ' (' + fs.filter(function (f) { return f.on; }).length + '/' + fs.length + ' ' + t('online') + ')';
  }
  function openFriends(invCode) {
    if (!acct()) { toast(t('signInFirst')); show('profile'); return; }
    S.invCode = invCode || null; S.friendsBack = invCode ? 'lobby' : 'home';
    Soc.start(); Soc.send({ t: 'me' }); show('friends'); renderFriends();
  }
  function renderLb(m) {
    var kind = m.kind || S.lbKind || 'global';
    var l = $('lb-list'); l.innerHTML = '';
    var pod = $('podium'); pod.innerHTML = '';
    var rows0 = m.rows || [];
    if (rows0.length >= 3) {
      [1, 0, 2].forEach(function (ix) {
        var r = rows0[ix], c = document.createElement('div'); c.className = 'pc c' + (ix + 1); c.style.setProperty('--k', ix === 0 ? 2 : ix === 1 ? 1 : 3);
        if (ix === 0) { var cr = document.createElement('div'); cr.className = 'crown'; cr.textContent = '👑'; c.appendChild(cr); }
        c.appendChild(avNode(null, r.u, 'av', r.av || ''));
        var pn = document.createElement('div'); pn.className = 'pn'; pn.textContent = r.u; c.appendChild(pn);
        var pb = document.createElement('div'); pb.className = 'pb'; pb.innerHTML = '<span>' + (ix + 1) + '</span><small></small>'; pb.lastChild.textContent = kind === 'global' ? r.rating : r.wins + ' ' + t('winsShort'); c.appendChild(pb);
        c.onclick = function () { openPP(r.u); }; pod.appendChild(c);
      });
    }
    pod.classList.toggle('hidden', rows0.length < 3);
    (m.rows || []).forEach(function (r) {
      if (rows0.length >= 3 && r.n <= 3) return;
      var d = document.createElement('div'); d.className = 'prow lbrow' + (r.n <= 3 ? ' top' + r.n : ''); d.style.setProperty('--k', r.n);
      var rk = document.createElement('div'); rk.className = 'rk'; rk.textContent = r.n <= 3 ? ['🥇', '🥈', '🥉'][r.n - 1] : r.n; d.appendChild(rk);
      d.appendChild(avNode(null, r.u, 'av', r.av || ''));
      var nm = document.createElement('div'); nm.className = 'nm'; nm.innerHTML = '<b></b><small></small>'; nm.children[0].textContent = r.u;
      nm.children[1].textContent = TIER_ICON[r.tier] + ' ' + r.wins + t('winsShort') + ' ' + r.losses + t('lossShort') + ' · ' + r.games + ' ' + t('matches') + (r.streak > 1 ? ' · 🔥' + r.streak : ''); d.appendChild(nm);
      var sc = document.createElement('b'); sc.className = 'score'; sc.textContent = kind === 'global' ? r.rating : r.wins + ' ' + t('winsShort'); d.appendChild(sc);
      d.onclick = function () { openPP(r.u); };
      l.appendChild(d);
    });
    $('lb-empty').classList.toggle('hidden', !!(m.rows && m.rows.length));
    $('lb-me').textContent = m.me ? t('yourRank') + ': #' + m.me : (acct() ? '' : t('guestRank'));
  }
  /* ---------- v1.9: ranked lobby + friendly rooms ---------- */
  var TIERS_L = [[1800, 'master'], [1600, 'diamond'], [1400, 'platinum'], [1200, 'gold'], [1000, 'silver'], [0, 'bronze']];
  function startQueue(mode) {
    queueUi(true);
    var mkey = mode === '2v2' ? 'm2v2' : mode === 'ffa4' ? 'mFfa' : mode === 'any' ? 'mAny' : 'm1v1';
    $('qm-title').textContent = t(mkey);
    $('qm-sub').textContent = t('searching') + ' · ' + (acct() ? t('searchingSub') : t('searchingSub') + '\n' + t('guestRank'));
    S.lastRes = null; startOnline({ t: 'qm', mode: mode });
  }
  function openRanked() {
    Soc.start(); Soc.send({ t: 'me' });
    show('ranked'); renderRanked();
  }
  function renderRanked() {
    var p = Soc.me, ac = acct();
    var guest = $('rk-guest');
    if (!ac || !p) {
      $('rk-tiername').textContent = t('rankedPlay');
      $('rk-tiericon').textContent = '🏅';
      $('rk-rating').textContent = '—';
      $('rk-next').textContent = ' ';
      $('rk-fill').style.width = '0';
      $('rk-stats').innerHTML = '';
      guest.textContent = t('signInRanked');
      return;
    }
    guest.textContent = '';
    $('rk-tiername').textContent = t('tier_' + p.tier);
    $('rk-tiericon').textContent = TIER_ICON[p.tier] || '🏅';
    $('rk-rating').textContent = p.rating;
    var next = null;
    for (var i = 0; i < TIERS_L.length; i++) if (p.rating < TIERS_L[i][0]) next = TIERS_L[i];
    if (next) {
      var ni = TIERS_L.indexOf(next), base = TIERS_L[ni + 1] ? TIERS_L[ni + 1][0] : 0;
      $('rk-fill').style.width = Math.max(0, Math.min(100, (p.rating - base) / (next[0] - base) * 100)) + '%';
      $('rk-next').textContent = (next[0] - p.rating) + ' ' + t('nextTier') + ' ' + (TIER_ICON[next[1]] || '') + ' ' + t('tier_' + next[1]);
    } else { $('rk-fill').style.width = '100%'; $('rk-next').textContent = t('maxTier'); }
    var st = $('rk-stats'); st.innerHTML = '';
    [[p.rgames || 0, 'rankedGames'], [p.wins || 0, 'wins'], [(p.winPct || 0) + '%', 'winPct']].forEach(function (x) {
      var d = document.createElement('div'); d.innerHTML = '<b></b><small></small>';
      d.firstChild.textContent = x[0]; d.lastChild.textContent = t(x[1]); st.appendChild(d);
    });
  }
  function paintRankChips() {
    var p = Soc.me, c = $('rc-on'); if (!c) return;
    if (!p) { c.classList.add('hidden'); return; }
    c.classList.remove('hidden');
    c.innerHTML = (TIER_ICON[p.tier] || '🏅') + ' <b>' + p.rating + '</b>';
  }
  function openFriendly() {
    Soc.start(); if (acct()) Soc.send({ t: 'me' });
    show('friendly'); renderFriendlyList();
  }
  function renderFriendlyList() {
    var l = $('fr2-list'); if (!l) return; l.innerHTML = '';
    var ac = acct();
    if (!ac) { $('fr2-empty').textContent = t('signInFirst'); $('fr2-empty').classList.remove('hidden'); return; }
    var fs = Soc.friends.slice().sort(function (a, b) { return (b.on ? 1 : 0) - (a.on ? 1 : 0) || a.u.localeCompare(b.u); });
    $('fr2-empty').textContent = t('noFriends');
    $('fr2-empty').classList.toggle('hidden', !!fs.length);
    fs.forEach(function (f) {
      var d = document.createElement('div'); d.className = 'prow fr';
      d.appendChild(avNode(null, f.u, 'av', f.av || ''));
      var nm = document.createElement('div'); nm.className = 'nm'; nm.innerHTML = '<b></b><small></small>';
      nm.children[0].textContent = f.u;
      nm.children[1].textContent = TIER_ICON[f.tier] + ' ' + f.rating + ' · ' + (f.on ? t('online') : t('offline')); d.appendChild(nm);
      var b = document.createElement('button'); b.className = 'btn small primary'; b.textContent = t('invite');
      b.onclick = function () { S.invAfterJoin = f.u; S.lastRes = null; startOnline({ t: 'create' }); };
      d.appendChild(b);
      l.appendChild(d);
    });
  }
  function openLb(kind) {
    kind = kind || S.lbKind || 'global'; S.lbKind = kind;
    show('lb'); renderLb({ rows: [], kind: kind });
    document.querySelectorAll('#lb-tabs button').forEach(function (b) { b.classList.toggle('sel', b.getAttribute('data-k') === kind); b.onclick = function () { openLb(b.getAttribute('data-k')); }; });
    rpc2({ t: 'lb', kind: kind }, 'lbres').then(function (m) { if (S.lbKind === kind) renderLb(m); }).catch(function () { toast(t('connFail')); });
  }
  // one-shot request on its own socket (works for guests too)
  function rpc2(msg, resType) {
    return new Promise(function (resolve, reject) {
      var url = serverUrl(); if (!url) return reject(new Error('noServer'));
      var ac = acct(); if (ac && ac.token) msg.token = ac.token;
      var done = false, ws; try { ws = new WebSocket(url); } catch (e) { return reject(e); }
      var to = setTimeout(function () { if (!done) { done = true; try { ws.close(); } catch (e) {} reject(new Error('timeout')); } }, 40000);
      ws.onopen = function () { ws.send(JSON.stringify(msg)); };
      ws.onmessage = function (ev) { var m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (m.t === resType && !done) { done = true; clearTimeout(to); try { ws.close(); } catch (e) {} resolve(m); } };
      ws.onerror = function () { if (!done) { done = true; clearTimeout(to); reject(new Error('conn')); } };
    });
  }
  function fmtDate(ts) { try { return new Date(ts).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return ''; } }
  function histRow(h) {
    var d = document.createElement('div'); d.className = 'prow hrow ' + (h.won ? 'won' : 'lost');
    d.innerHTML = '<div class="nm"><b></b><small></small></div><b class="score"></b>';
    d.children[0].children[0].textContent = (h.won ? t('hWin') : t('hLoss')) + (h.opp && h.opp.length ? ' · ' + h.opp.join('، ') : '');
    d.children[0].children[1].textContent = fmtDate(h.ts) + ' · ' + (h.ranked ? t('ranked') : t('unranked'));
    d.children[1].textContent = h.ranked && h.dr != null ? (h.dr > 0 ? '+' : '') + h.dr : '';
    return d;
  }
  function statCells(p) {
    return [[TIER_ICON[p.tier] + ' ' + p.rating, t('rating')], [p.level, t('level')], [p.games, t('games')], [p.wins, t('wins')], [p.losses, t('losses')], [p.winPct + '%', t('winPct')], ['🔥 ' + (p.winStreak || 0), t('winStreakL')], [p.bestWinStreak || 0, t('bestWin')]];
  }
  function fillStats(el, p) {
    el.innerHTML = '';
    statCells(p).forEach(function (x) { var d = document.createElement('div'); d.className = 'stat'; d.innerHTML = '<b></b><small></small>'; d.children[0].textContent = x[0]; d.children[1].textContent = x[1]; el.appendChild(d); });
  }
  function renderStats() {
    var p = Soc.me, c = $('p-stats'); if (!c) return;
    c.classList.toggle('hidden', !p || !acct()); if (!p) return;
    fillStats($('p-statgrid'), p);
    $('p-since').textContent = (p.created ? t('since') + ' ' + fmtDate(p.created) : '') + (p.email ? ' · ' + p.email : '') + (p.google ? ' · Google' : '');
    $('p-histl').textContent = t('history'); var hl = $('p-hist'); hl.innerHTML = '';
    (p.hist || []).slice(0, 10).forEach(function (h) { hl.appendChild(histRow(h)); });
    if (!(p.hist || []).length) { var e = document.createElement('div'); e.className = 'hint'; e.textContent = t('noHistory'); hl.appendChild(e); }
    var a = $('p-achs'); a.innerHTML = '';
    Object.keys(ACH_ICON).forEach(function (id) {
      var d = document.createElement('div'); d.className = 'ach' + (p.ach && p.ach[id] ? ' got' : ''); d.innerHTML = '<span></span><small></small>'; d.children[0].textContent = ACH_ICON[id]; d.children[1].textContent = t('ach_' + id); a.appendChild(d);
    });
  }
  function openPP(name) {
    if (!acct()) { toast(t('signInFirst')); return; }
    $('pp').classList.remove('hidden'); $('pp-head').textContent = name; $('pp-stats').innerHTML = ''; $('pp-hist').innerHTML = '';
    rpc2({ t: 'prof', u: name }, 'profres').then(function (m) {
      if (!m.p) { $('pp').classList.add('hidden'); return toast(t('connFail')); }
      var p = m.p, hd = $('pp-head'); hd.innerHTML = '';
      hd.appendChild(avNode(null, p.user, 'av big', p.av || ''));
      var n = document.createElement('div'); n.className = 'ppname'; n.textContent = p.user + (p.on ? ' 🟢' : ''); hd.appendChild(n);
      var sm = document.createElement('div'); sm.className = 'hint'; sm.textContent = (p.created ? t('since') + ' ' + fmtDate(p.created) : ''); hd.appendChild(sm);
      fillStats($('pp-stats'), Object.assign({ streak: 0 }, p));
      (p.hist || []).forEach(function (h) { $('pp-hist').appendChild(histRow(h)); });
    }).catch(function () { $('pp').classList.add('hidden'); toast(t('connFail')); });
  }
  function renderProgress() {
    var el = $('r-prog'), r = S.lastRes; if (!el || !r) return;
    var me = Soc.me, txt = '+' + (r.won ? 35 : 10) + ' XP';
    txt += r.ranked ? ' · ' + t('ratingNow') + ' ' + r.rating : ' · ' + t('unranked');
    el.textContent = txt; el.classList.remove('hidden');
  }
  function queueUi(on, matched) {
    var q = $('qm'); q.classList.toggle('hidden', !on);
    if (on) { $('qm-sub').textContent = matched ? t('matchedMsg') : (acct() ? t('searchingSub') : t('searchingSub') + '\n' + t('guestRank')); $('qm-title').textContent = matched ? '✅' : t('searching'); if (matched || !S.qstat) $('qm-stat').textContent = ''; }
    else S.qstat = null;
  }
  function initSocial() {
    $('b-online').onclick = function () { openOnline(); };
    $('b-qm-cancel').onclick = function () { queueUi(false); if (S.net) S.net.resend = null; sendNet({ t: 'qcancel' }); if (S.net) S.net.close(); S.net = null; banner(''); };
    if ($('b-fp')) $('b-fp').onclick = function () { $('fpsheet').classList.remove('hidden'); };
    $('b-fp-close').onclick = function () { $('fpsheet').classList.add('hidden'); };
    $('b-friends').onclick = function () { openFriends(null); };
    $('b-lb').onclick = function () { openLb(); };
    $('b-fr-back').onclick = function () { S.invCode = null; show(S.friendsBack || 'home'); };
    $('b-lb-back').onclick = function () { show('home'); };
    $('b-daily').onclick = function () { Soc.send({ t: 'daily' }); };
    $('b-fr-add').onclick = function () { var v = ($('fr-add').value || '').trim(); if (!v) return; if (!Soc.send({ t: 'fadd', to: v })) toast(t('connFail')); else $('fr-add').value = ''; };
    $('b-fr-copy').onclick = function () { var c = Soc.me && Soc.me.code; if (!c) return; var msg = c; if (navigator.clipboard) navigator.clipboard.writeText(msg); toast(t('copiedCode')); };
    $('b-invite').onclick = function () { openFriends(S.view && S.view.code); };
    $('b-inv-yes').onclick = function () {
      $('invpop').classList.add('hidden'); var m = S.inv; if (!m) return;
      if (S.screen === 'lobby' || S.screen === 'game') { if (!confirm(t('leaveQ'))) return; try { sendNet({ t: 'leave' }); } catch (e) {} goHome(); }
      $('fpsheet').classList.add('hidden'); S.lastRes = null; startOnline({ t: 'join', code: m.code });
    };
    $('b-inv-no').onclick = function () { $('invpop').classList.add('hidden'); };
    // invite links: ?room=CODE opens the game straight into that room
    try {
      var q = new URLSearchParams(location.search), rc = (q.get('room') || '').toUpperCase();
      if (/^[A-Z0-9]{4}$/.test(rc)) setTimeout(function () { if (S.screen === 'home') startOnline({ t: 'join', code: rc }); }, 400);
    } catch (e) {}
    renderHomeCard();
    if (acct()) { Soc.start(); }
    // keep presence fresh when the app returns to the foreground
    document.addEventListener('visibilitychange', function () { if (!document.hidden && acct()) { Soc.start(); Soc.send({ t: 'me' }); } });
  }


  /* ---------- first-run tutorial ---------- */
  var TUT_ART = ['🎲', '👆', '💥', '🏆'], tutI = 0;
  function renderTut() {
    var n = tutI + 1, last = tutI === 3;
    $('tut-art').textContent = TUT_ART[tutI]; $('tut-title').textContent = t('tutTitle' + n); $('tut-text').textContent = t('tutTxt' + n);
    var d = $('tut-dots'); d.innerHTML = ''; for (var i = 0; i < 4; i++) { var x = document.createElement('i'); if (i === tutI) x.className = 'on'; d.appendChild(x); }
    $('b-tut-next').textContent = last ? t('tutStart') : t('tutNext'); $('b-tut-skip').textContent = t('tutSkip'); $('b-tut-skip').classList.toggle('hidden', last);
  }
  function openTut() { tutI = 0; renderTut(); $('tut').classList.remove('hidden'); }
  function closeTut() { $('tut').classList.add('hidden'); set('tut', '1'); }
  function initTut() {
    $('b-tut-next').onclick = function () { if (tutI >= 3) return closeTut(); tutI++; renderTut(); var a = $('tut-art'); a.classList.remove('tutpop'); void a.offsetWidth; a.classList.add('tutpop'); };
    $('b-tut-skip').onclick = closeTut;
    if (get('tut', '0') !== '1') setTimeout(openTut, 700);
  }

  function init() {
    applySettings();
    // compat: old WebViews without aspect-ratio / 3D get a JS-sized board and the flat look
    try {
      var noAR = !(window.CSS && CSS.supports && CSS.supports('aspect-ratio', '1'));
      var no3d = !(window.CSS && CSS.supports && (CSS.supports('transform-style', 'preserve-3d') || CSS.supports('-webkit-transform-style', 'preserve-3d')));
      if (no3d) { d3 = false; document.body.classList.add('no3d'); }
      if (noAR) {
        document.body.classList.add('noar');
        var fixAR = function () { var bw = $('bw'); if (!bw) return; var w = bw.clientWidth; if (w) { bw.style.height = w + 'px'; $('toks').style.setProperty('--tw', ((w - 16) / 15) + 'px'); } };
        window.addEventListener('resize', fixAR); setInterval(fixAR, 700); fixAR();
      }
    } catch (e) {}
    // PWA: service worker + install hints
    try {
      if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
        navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (r) { try { r.update(); } catch (e) {} }).catch(function () {});
        navigator.serviceWorker.addEventListener('controllerchange', function () {
          if (sessionStorage.getItem('swreload')) return;
          sessionStorage.setItem('swreload', '1'); location.reload();
        });
      }
      var hs = $('b-home-settings'); if (hs) hs.onclick = function () { show('settings'); };
      var standalone = (window.navigator.standalone === true) || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
      var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      var hint = $('pwahint');
      if (hint && /^https?:$/.test(location.protocol) && !standalone && get('hint', '') !== '1' && !/Android.*wv\)|; wv\)/.test(navigator.userAgent)) {
        var showHint = function (msg, withBtn) {
          hint.innerHTML = ''; var sp = document.createElement('span'); sp.textContent = msg; hint.appendChild(sp);
          var b = document.createElement('button'); b.textContent = withBtn ? t('installHint') : t('hintClose'); hint.appendChild(b);
          var c = document.createElement('button'); c.textContent = '×'; c.className = 'x'; hint.appendChild(c);
          c.onclick = function () { hint.classList.add('hidden'); set('hint', '1'); };
          b.onclick = function () { if (withBtn && window.__deferred) { window.__deferred.prompt(); } hint.classList.add('hidden'); set('hint', '1'); };
          hint.classList.remove('hidden');
        };
        if (ios) setTimeout(function () { showHint(t('iosHint'), false); }, 1500);
        window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.__deferred = e; showHint(t('installHint'), true); });
      }
    } catch (e) {}

    $('name').value = get('name', '');
    var def = (window.LUDO_CONFIG && window.LUDO_CONFIG.server) || '';
    if (!def && /^https?:$/.test(location.protocol)) def = location.origin.replace(/^http/, 'ws');
    $('server').value = get('server', '') || def;
    try { var su = serverUrl(); if (su && window.fetch) fetch(su.replace(/^ws/, 'http') + '/health', { mode: 'no-cors' }).catch(function () {}); } catch (e) {}
    setTimeout(healAccount, 1500);
    $('acctbar').onclick = function () { show('profile'); };
    $('b-prof-back').onclick = function () { show('home'); renderAcct(); };
    $('b-set-back').onclick = function () { show('home'); };
    $('b-upload').onclick = function () { $('p-file').click(); };
    $('p-file').onchange = function () { var f = this.files && this.files[0]; this.value = ''; if (!f) return; resizeImage(f, function (d) { if (!d) return toast(t('badavatar')); setAvatar(d); }); };
    $('b-login').onclick = function () { doAuth('login'); };
    initGoogle(); $('server').addEventListener('change', initGoogle);
    $('b-register').onclick = function () { doAuth('register'); };
    $('b-logout').onclick = function () { Soc.stop(); setAcct(null); set('guest', ''); $('name').value = get('name', ''); renderAcct(); renderProfile(); showAuth(); };
    $('b-chat-close').onclick = closeChat;
    $('b-csend').onclick = function () { var v = $('cin').value.trim(); if (!v) return; sendNet({ t: 'chat', text: v }); $('cin').value = ''; };
    $('cin').onkeydown = function (e) { if (e.key === 'Enter') $('b-csend').onclick(); };
    $('ms-cancel').onclick = function () { $('msheet').classList.add('hidden'); };
    $('ms-mute').onclick = function () { var m = muted(), n = sheetMsg.name, k = m.indexOf(n); if (k >= 0) m.splice(k, 1); else m.push(n); set('muted', JSON.stringify(m)); $('msheet').classList.add('hidden'); toast(t(k >= 0 ? 'unmuteDone' : 'muteDone')); renderChat(); };
    $('ms-report').onclick = function () { sendNet({ t: 'report', i: sheetMsg.i }); $('msheet').classList.add('hidden'); };
    drawHero(); initTut();
    $('b-create').onclick = function () { $('fpsheet').classList.add('hidden'); startOnline({ t: 'create' }); };
    $('b-join').onclick = function () {
      var c = ($('code').value || '').trim().toUpperCase();
      if (c.length !== 4) return toast(t('enterCode'));
      $('fpsheet').classList.add('hidden'); startOnline({ t: 'join', code: c });
    };
    $('b-local').onclick = function () { show('bots'); };
    $('b-bots-back').onclick = function () { show('home'); };
    document.querySelectorAll('[data-bots]').forEach(function (b) { b.onclick = function () { startLocal(+b.getAttribute('data-bots')); }; });
    $('server').onchange = checkServer;
    $('b-addbot').onclick = function () { sendNet({ t: 'addBot' }); };
    $('b-start').onclick = function () { sendNet({ t: 'start' }); };
    $('b-share').onclick = function () {
      var c = S.view && S.view.code, msg = t('shareMsg') + c; try { var base = serverUrl().replace(/^ws/i, 'http'); if (/^https?:/.test(base)) msg += '\n' + base + '/?room=' + c; } catch (e) {}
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
      var s = S.view, bar = $('timerbar'); if (!s || s.phase !== 'playing' || !s.turnEnds || S.mode === 'local') { bar.style.transform = 'scaleX(0)'; return; }
      var skew = Date.now() - s.now, rem = s.turnEnds + skew - Date.now(), tot = 45000;
      bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, rem / tot)) + ')';
    }, 250);
    initSocial();
    // android back button
    window.onAndroidBack = function () {
      if (!$('msheet').classList.contains('hidden')) { $('msheet').classList.add('hidden'); return true; }
      if (chatOpen()) { closeChat(); return true; }
      if (!$('fpsheet').classList.contains('hidden')) { $('fpsheet').classList.add('hidden'); return true; }
      if (!$('qm').classList.contains('hidden')) { $('b-qm-cancel').onclick(); return true; }
      if (S.screen === 'friends') { $('b-fr-back').onclick(); return true; }
      if (S.screen === 'lb' || S.screen === 'online' || S.screen === 'ranked' || S.screen === 'friendly') { show('home'); return true; }
      if (S.screen === 'auth') return false;
      if (!$('pp').classList.contains('hidden')) { $('pp').classList.add('hidden'); return true; }
      if (S.screen === 'home') return false;
      if (S.screen === 'bots' || S.screen === 'profile' || S.screen === 'settings') { show('home'); renderAcct(); return true; }
      leave(); return true;
    };
  }
  window.__ludo = S; S.onState = onState; S.Soc = Soc; S.dbg = { renderLb: function (m) { renderLb(m); }, renderFriends: renderFriends, show: show, openRanked: openRanked, openFriendly: openFriendly, renderHomeCard: renderHomeCard, startQueue: startQueue };

  /* ---------- v1.6: boot, auth, online hub ---------- */
  function addI18n(o) { for (var l in o) for (var k in o[l]) I[l][k] = o[l][k]; }
  addI18n({
    ar: {
      created: 'تم إنشاء الحساب', bootLoad: 'جاري تحميل اللعبة…', bootServer: 'بنتصل بالسيرفر…', bootWake: 'السيرفر بيصحى، ممكن ياخد لحد دقيقة…', bootAccount: 'بنتأكد من حسابك…', bootReady: 'جاهز',
      bootFail: 'مش قادرين نوصل للسيرفر', retry: 'حاول تاني', offlineGo: 'كمّل أوفلاين', authTag: 'سجّل دخولك عشان تحفظ تقدمك وتلعب أونلاين', guestPlay: 'العب كضيف',
      userOrEmail: 'اسم المستخدم أو الإيميل', emailPh: 'الإيميل', passPh6: 'كلمة السر (٦ حروف على الأقل)', createGo: 'إنشاء حساب', loginGo: 'تسجيل الدخول',
      badname: 'الاسم من ٣ لـ١٤ حرف أو رقم أو _', badpass: 'كلمة السر ٦ حروف على الأقل', bademail: 'الإيميل مش صحيح', taken: 'الاسم ده مستخدم', emailtaken: 'الإيميل ده متسجل قبل كده',
      nouser: 'الحساب مش موجود', wrongpass: 'كلمة السر غلط', rate: 'محاولات كتير، استنى شوية', full: 'السيرفر مليان', google: 'تسجيل جوجل فشل، جرّب تاني', conn: 'مفيش اتصال بالسيرفر',
      sessionOut: 'انتهت الجلسة، سجّل دخول تاني', online: 'أونلاين', onlineSub: 'ماتش سريع أو غرفة مع صحابك', quickMatch: 'ماتش عشوائي', quickMatchSub: 'ندوّر لك على لاعبين حقيقيين', privateRoom: 'غرفة خاصة', nobots: 'الغرفة دي للاعبين حقيقيين بس',
      inviteSub: 'ابعت دعوة لصحابك', connOk: 'متصل بالسيرفر', connWait: 'بنتصل بالسيرفر…', connBad: 'السيرفر مش متاح', otherDevice: 'بدأت بحث من جهاز تاني', searchingN: 'لاعبين بيدوّروا دلوقتي',
      lbGlobal: 'العام', lbWeekly: 'الأسبوع', lbMonthly: 'الشهر', winsShort: 'ف', lossShort: 'خ', matches: 'ماتش', losses: 'خسارة', winPct: 'نسبة الفوز', winStreakL: 'سلسلة فوز', bestWin: 'أفضل سلسلة', since: 'انضم في', history: 'آخر الماتشات',
      noHistory: 'لسه مفيش ماتشات أونلاين', hWin: 'فوز', hLoss: 'خسارة', ranked: 'ترتيب', matchRanked: 'ماتش تصنيف: النتيجة بتأثر على ترتيبك', matchFriendly: 'ماتش ودّي: من غير تصنيف', roomPrivate: 'غرفة خاصة', signInFirst: 'سجّل دخول الأول'
    },
    en: {
      created: 'Account created', bootLoad: 'Loading game…', bootServer: 'Connecting to the server…', bootWake: 'The server is waking up, this can take up to a minute…', bootAccount: 'Checking your account…', bootReady: 'Ready',
      bootFail: 'Cannot reach the server', retry: 'Try again', offlineGo: 'Continue offline', authTag: 'Sign in to save your progress and play online', guestPlay: 'Play as guest',
      userOrEmail: 'Username or email', emailPh: 'Email', passPh6: 'Password (6+ characters)', createGo: 'Create account', loginGo: 'Sign in',
      badname: 'Name must be 3-14 letters, numbers or _', badpass: 'Password must be at least 6 characters', bademail: 'Enter a valid email', taken: 'That username is taken', emailtaken: 'That email is already registered',
      nouser: 'Account not found', wrongpass: 'Wrong password', rate: 'Too many tries, wait a moment', full: 'Server is full', google: 'Google sign-in failed, try again', conn: 'Cannot reach the server',
      sessionOut: 'Session expired, please sign in again', online: 'Online', onlineSub: 'Quick match or a room with friends', quickMatch: 'Random match', quickMatchSub: 'We find real players for you', privateRoom: 'Private room', nobots: 'This room is for real players only',
      inviteSub: 'Send an invite to your friends', connOk: 'Connected to server', connWait: 'Connecting to server…', connBad: 'Server unavailable', otherDevice: 'You started a search on another device', searchingN: 'players searching now',
      lbGlobal: 'All time', lbWeekly: 'Weekly', lbMonthly: 'Monthly', winsShort: 'W', lossShort: 'L', matches: 'matches', losses: 'Losses', winPct: 'Win rate', winStreakL: 'Win streak', bestWin: 'Best streak', since: 'Joined', history: 'Recent matches',
      noHistory: 'No online matches yet', hWin: 'Win', hLoss: 'Loss', ranked: 'Ranked', matchRanked: 'Ranked match: the result changes your rating', matchFriendly: 'Friendly match: no rating change', roomPrivate: 'Private room', signInFirst: 'Sign in first'
    }
  });
  // old key names reused by existing code
  I.ar.playOnline = 'العب أونلاين'; I.en.playOnline = 'Play online';

  var BOOT = { run: 0 };
  function bootSet(msg, pct, sub) { $('boot-msg').textContent = msg; $('boot-bar').style.width = pct + '%'; $('boot-sub').textContent = sub || ''; }
  function bootHide() { $('boot').classList.add('gone'); setTimeout(function () { $('boot').classList.add('hidden'); }, 300); }
  function probeSession(url, token, cb) { // asks the server who this token belongs to
    var done = false, ws;
    function end(r) { if (done) return; done = true; clearTimeout(to); try { ws.close(); } catch (e) {} cb(r); }
    try { ws = new WebSocket(url); } catch (e) { return cb('error'); }
    var to = setTimeout(function () { end('error'); }, 12000);
    ws.onopen = function () { ws.send(JSON.stringify({ t: 'me', token: token })); };
    ws.onmessage = function (ev) { var m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (m.t === 'me') end({ ok: m }); else if (m.t === 'meres') end('bad'); };
    ws.onerror = function () { end('error'); }; ws.onclose = function () { end('error'); };
  }
  function bootRun() {
    var run = ++BOOT.run; $('boot').classList.remove('hidden', 'gone'); $('boot-actions').classList.add('hidden');
    bootSet(t('bootLoad'), 10);
    var url = serverUrl(), t0 = Date.now(), ac = acct();
    if (!url) return bootEnd(false);
    function attempt() {
      if (run !== BOOT.run) return;
      var el = Math.round((Date.now() - t0) / 1000);
      bootSet(el > 7 ? t('bootWake') : t('bootServer'), Math.min(70, 20 + el), el > 7 ? el + 's' : '');
      var done = false, ws;
      function fail() { if (done) return; done = true; clearTimeout(to); try { ws.close(); } catch (e) {} if (run !== BOOT.run) return; if (Date.now() - t0 > 80000) return bootFail(); setTimeout(attempt, 2500); }
      try { ws = new WebSocket(url); } catch (e) { return fail(); }
      var to = setTimeout(fail, 9000);
      ws.onopen = function () {
        if (done) return; done = true; clearTimeout(to); try { ws.close(); } catch (e) {}
        if (run !== BOOT.run) return;
        if (!ac || !ac.token) return bootSet(t('bootReady'), 100), setTimeout(function () { bootEnd(true); }, 150);
        bootSet(t('bootAccount'), 80);
        probeSession(url, ac.token, function (r) {
          if (run !== BOOT.run) return;
          if (r === 'bad') { setAcct(null); renderAcct(); S.bootMsg = t('sessionOut'); return bootEnd(true); }
          if (r === 'error') return bootFail();
          Soc.me = r.ok.p; Soc.friends = r.ok.friends || []; Soc.inReq = r.ok.inReq || []; Soc.outReq = r.ok.outReq || [];
          bootSet(t('bootReady'), 100); setTimeout(function () { bootEnd(true); }, 150);
        });
      };
      ws.onerror = fail; ws.onclose = fail;
    }
    attempt();
  }
  function bootFail() {
    bootSet(t('bootFail'), 100, ''); $('boot-bar').classList.add('err'); $('boot-actions').classList.remove('hidden');
    $('b-boot-retry').textContent = t('retry'); $('b-boot-offline').textContent = t('offlineGo');
  }
  function bootEnd(online) {
    $('boot-bar').classList.remove('err');
    var ac = acct();
    renderAcct(); renderHomeCard();
    if (ac || (!online && S.offlineChosen)) show('home'); else if (!online) { show('home'); } else showAuth();
    if (ac && online) Soc.start();
    bootHide();
  }
  function showAuth(msg) {
    show('auth'); authTab(S.authMode || 'register'); authErr(msg || S.bootMsg || ''); S.bootMsg = '';
  }
  function sessionExpired() { Soc.stop(); setAcct(null); renderAcct(); showAuth(t('sessionOut')); }
  function authErr(m) { $('a-err').textContent = m || ''; }
  function authTab(v) {
    S.authMode = v;
    document.querySelectorAll('#auth-tabs button').forEach(function (b) { b.classList.toggle('sel', b.getAttribute('data-v') === v); b.onclick = function () { authTab(b.getAttribute('data-v')); }; });
    $('a-email').classList.toggle('hidden', v !== 'register');
    $('a-user').placeholder = v === 'login' ? t('userOrEmail') : t('userPh'); $('a-email').placeholder = t('emailPh'); $('a-pass').placeholder = v === 'register' ? t('passPh6') : t('passPh');
    $('b-auth-go').textContent = v === 'register' ? t('createGo') : t('loginGo');
    $('a-pass').setAttribute('autocomplete', v === 'register' ? 'new-password' : 'current-password');
    authErr('');
  }
  function afterLogin(how) {
    set('guest', ''); renderAcct(); renderProfile(); Soc.start(); show('home'); toast(t(how === 'register' ? 'created' : 'loggedIn'));
  }
  function submitAuth() {
    var mode = S.authMode || 'register', u = $('a-user').value.trim(), em = $('a-email').value.trim(), p = $('a-pass').value;
    if (mode === 'register') {
      if (!/^[A-Za-z0-9_\u0621-\u064A]{3,14}$/.test(u)) return authErr(t('badname'));
      if (!/^[A-Za-z0-9._%+\-]{1,64}@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/.test(em)) return authErr(t('bademail'));
      if (p.length < 6) return authErr(t('badpass'));
    } else if (!u || !p) return authErr(t(!u ? 'userOrEmail' : 'passPh'));
    authErr(''); var btn = $('b-auth-go'); btn.disabled = true;
    var slow = setTimeout(function () { authErr(t('bootWake')); }, 5000);
    rpc({ t: mode, user: u, email: em, pass: p, av: myAvatar() }).then(function (r) {
      clearTimeout(slow); btn.disabled = false;
      if (!r.ok) return authErr(t(r.err) || r.err);
      setAcct({ user: r.user, token: r.token });
      if (r.av) set('av', r.av);
      $('a-pass').value = '';
      afterLogin(mode);
    }).catch(function () { clearTimeout(slow); btn.disabled = false; authErr(t('conn')); });
  }


  /* ---------- v1.8: live lobby numbers, orbiting avatars, podium ---------- */
  var LIVE = { n: null, r: null };
  function fetchLive() {
    try {
      var u = serverUrl(); if (!u || !window.fetch || document.hidden) return;
      fetch(u.replace(/^ws/, 'http') + '/health', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        if (typeof j.online !== 'number') return; LIVE.n = j.online; LIVE.r = j.rooms || 0; paintLive();
      }).catch(function () {});
    } catch (e) {}
  }
  function paintLive() {
    var hideN = LIVE.n == null || LIVE.n <= 0;
    var n = hideN ? '' : String(LIVE.n);
    ['livecnt', 'on-live-n'].forEach(function (id) { if ($(id)) $(id).textContent = n; });
    var lv = document.querySelector('#b-online .live'); if (lv) lv.classList.toggle('hidden', hideN); // no number, no label: nothing fake
    var em = document.querySelector('#b-online .live em'); if (em) em.textContent = t(LIVE.n === 1 ? 'playerOnline' : 'playersOnline');
    var core = document.querySelector('.radar2 .core'); if (core) core.style.opacity = hideN ? '0.35' : '';
    var hideR = LIVE.r == null || LIVE.r <= 0;
    if ($('on-rooms')) { $('on-rooms').textContent = hideR ? '' : String(LIVE.r); var rp = $('on-rooms').parentElement; if (rp) rp.style.visibility = hideR ? 'hidden' : ''; }
    if ($('on-friends-on')) $('on-friends-on').textContent = Soc.friends.filter(function (f) { return f.on; }).length;
  }
  function buildOrbit() {
    // no decorative avatars: only real, connected people may look like players
    var o = $('orbit'); if (o) { o.innerHTML = ''; o.style.display = 'none'; }
  }
  function paintOnlineFriends() {
    var r = $('on-fr-av'); if (!r) return; r.innerHTML = '';
    Soc.friends.slice(0, 4).forEach(function (f) { r.appendChild(avNode(null, f.u, 'av', f.av || '')); });
    paintLive();
  }
  setInterval(function () { if (S.screen === 'home' || S.screen === 'online') fetchLive(); }, 20000);
  function openOnline() { buildOrbit(); fetchLive(); paintOnlineFriends();
    show('online'); updateConn();
  }
  function updateConn() {
    var el = $('on-conn'); if (!el) return; var url = serverUrl();
    el.className = 'conn wait'; $('on-conn-t').textContent = t('connWait');
    if (!url) { el.className = 'conn bad'; $('on-conn-t').textContent = t('connBad'); return; }
    var done = false, ws; var to = setTimeout(function () { if (!done) { done = true; el.className = 'conn bad'; $('on-conn-t').textContent = t('connBad'); try { ws.close(); } catch (e) {} } }, 8000);
    try { ws = new WebSocket(url); } catch (e) { return; }
    ws.onopen = function () { if (done) return; done = true; clearTimeout(to); el.className = 'conn ok'; $('on-conn-t').textContent = t('connOk'); ws.close(); };
    ws.onerror = function () { if (done) return; done = true; clearTimeout(to); el.className = 'conn bad'; $('on-conn-t').textContent = t('connBad'); };
  }
  function setQStat(m) {
    S.qstat = m;
    var txt = m.n + ' ' + t(m.n === 1 ? 'searching1' : 'searchingN') + (m.waited ? ' · ' + m.waited + 's' : '');
    if (m.names && m.names.length) txt += '\n' + m.names.join(' · ');
    if (m.startsIn != null) txt += '\n' + t('startsIn') + ' ' + m.startsIn + 's';
    $('qm-stat').textContent = txt;
  }
  function setLobbyInfo(s) {
    var el = $('l-info'); if (!el) return;
    if (S.mode === 'local') { el.textContent = ''; return; }
    var mk = s.matchMode === '2v2' ? 'm2v2' : s.matchMode === 'ffa4' ? 'mFfa' : s.matchMode === '1v1' ? 'm1v1' : null;
    el.textContent = (mk ? t(mk) + ' · ' : '') + (s.ranked ? t('matchRanked') : t('roomPrivate') + ' · ' + t('matchFriendly'));
  }
  function initV16() {
    $('b-qm-1v1').onclick = function () { startQueue('1v1'); };
    $('b-qm-2v2').onclick = function () { startQueue('2v2'); };
    $('b-qm-ffa').onclick = function () { startQueue('ffa4'); };
    if ($('b-qm-any')) $('b-qm-any').onclick = function () { startQueue('any'); };
    $('b-ranked').onclick = function () { openRanked(); };
    $('b-rk-back').onclick = function () { show('home'); };
    $('b-rk-1v1').onclick = function () { startQueue('1v1'); };
    $('b-rk-2v2').onclick = function () { startQueue('2v2'); };
    $('b-rk-ffa').onclick = function () { startQueue('ffa4'); };
    $('b-friendly').onclick = function () { openFriendly(); };
    $('b-fr2-back').onclick = function () { show('home'); };
    $('b-fr2-create').onclick = function () { S.lastRes = null; startOnline({ t: 'create' }); };
    $('b-fr2-join').onclick = function () { var c = ($('fr2-code').value || '').trim().toUpperCase(); if (c.length !== 4) return toast(t('noroom')); S.lastRes = null; startOnline({ t: 'join', code: c }); };
    $('fr2-code').oninput = function () { this.value = this.value.toUpperCase(); };
    $('b-on-back').onclick = function () { show('home'); };
    $('b-on-create').onclick = function () { S.lastRes = null; startOnline({ t: 'create' }); };
    $('b-on-join').onclick = function () { var c = ($('on-code').value || '').trim().toUpperCase(); if (c.length !== 4) return toast(t('noroom')); S.lastRes = null; startOnline({ t: 'join', code: c }); };
    $('b-on-friends').onclick = function () { openFriends(); };
    $('b-pp-close').onclick = function () { $('pp').classList.add('hidden'); };
    $('b-auth-go').onclick = submitAuth;
    $('a-pass').onkeydown = function (e) { if (e.key === 'Enter') submitAuth(); };
    $('b-auth-guest').onclick = function () { set('guest', '1'); show('home'); renderAcct(); };
    $('b-boot-retry').onclick = bootRun;
    $('b-boot-offline').onclick = function () { bootEnd(false); };
    bootRun();
  }
  init();
  initV16(); initReactToggle();
  document.addEventListener('click', function (e) { var t0 = e.target && e.target.closest && e.target.closest('.mode,.btn,.seg button,.icon'); if (t0 && !t0.disabled) { SFX.tap(); buzz(8); } }, true);
})();
