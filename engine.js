/* Ludo rules engine. Pure functions, no I/O. Works in Node and in the browser. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LudoEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Progress of a token: -1 yard, 0..50 main track (relative to own start),
  // 51..55 home column, 56 finished.
  var TRACK = 52, FINISH = 56, HOME = -1;

  // Which colours (0 red, 1 green, 2 yellow, 3 blue) play for N players.
  function colorsFor(n) {
    if (n <= 2) return [0, 2];
    if (n === 3) return [0, 1, 2];
    return [0, 1, 2, 3];
  }

  function absCell(color, p) { return (13 * color + p) % TRACK; }
  function isSafeAbs(a) { var m = a % 13; return m === 0 || m === 8; }

  function newGame(n) {
    var colors = colorsFor(n);
    var pos = [];
    for (var i = 0; i < colors.length; i++) pos.push([HOME, HOME, HOME, HOME]);
    return {
      colors: colors,
      pos: pos,
      turn: 0,
      dice: null,        // last rolled value
      phase: 'roll',     // roll | move | over
      sixes: 0,          // consecutive sixes this turn
      winners: [],       // player indexes, in finishing order
      seq: 0,            // increments on every action (for client animation)
      last: null         // description of last action
    };
  }

  function legalMoves(g) {
    if (g.phase !== 'move' || g.dice == null) return [];
    var out = [], d = g.dice, t = g.pos[g.turn];
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LudoEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Progress of a token: -1 yard, 0..50 main track (relative to own start),
  // 51..55 home column, 56 finished.
  var TRACK = 52, FINISH = 56, HOME = -1;

  // Which colours (0 red, 1 green, 2 yellow, 3 blue) play for N players.
  function colorsFor(n) {
    if (n <= 2) return [0, 2];
    if (n === 3) return [0, 1, 2];
    return [0, 1, 2, 3];
  }

  function absCell(color, p) { return (13 * color + p) % TRACK; }
  function isSafeAbs(a) { var m = a % 13; return m === 0 || m === 8; }

  function newGame(n, opts) {
    opts = opts || {};
    var colors = colorsFor(n);
    var pos = [];
    for (var i = 0; i < colors.length; i++) pos.push([HOME, HOME, HOME, HOME]);
    return {
      colors: colors,
      pos: pos,
      teams: !!opts.teams && colors.length === 4,   // 2v2: players 0+2 vs 1+3
      turn: 0,
      dice: null,        // last rolled value
      phase: 'roll',     // roll | move | over
      sixes: 0,          // consecutive sixes this turn
      winners: [],       // player indexes, in finishing order
      seq: 0,            // increments on every action (for client animation)
      last: null         // description of last action
    };
  }

  function legalMoves(g) {
    if (g.phase !== 'move' || g.dice == null) return [];
    var out = [], d = g.dice, t = g.pos[g.turn];
    for (var i = 0; i < 4; i++) {
      var p = t[i];
      if (p === HOME) { if (d === 6) out.push(i); }
      else if (p < FINISH && p + d <= FINISH) out.push(i);
    }
    return out;
  }

  function nextTurn(g) {
    var n = g.colors.length;
    g.sixes = 0;
    for (var k = 1; k <= n; k++) {
      var c = (g.turn + k) % n;
      if (g.winners.indexOf(c) < 0) { g.turn = c; break; }
    }
    g.phase = 'roll';
  }

  // value optional (for tests); rnd() -> [0,1)
  function roll(g, rnd, value) {
    if (g.phase !== 'roll') return null;
    var d = value || (1 + Math.floor((rnd || Math.random)() * 6));
    var who = g.turn;
    g.dice = d; g.seq++;
    if (d === 6) g.sixes++;
    if (g.sixes >= 3) { // third six in a row: turn is lost
      g.last = { type: 'tripleSix', who: who, dice: d };
      nextTurn(g);
      return g.last;
    }
    g.phase = 'move';
    if (legalMoves(g).length === 0) {
      g.last = { type: 'noMove', who: who, dice: d };
      nextTurn(g);
      return g.last;
    }
    g.last = { type: 'rolled', who: who, dice: d };
    return g.last;
  }

  function move(g, tokenIdx) {
    if (g.phase !== 'move') return null;
    if (legalMoves(g).indexOf(tokenIdx) < 0) return null;
    var who = g.turn, color = g.colors[who], t = g.pos[who], d = g.dice;
    var from = t[tokenIdx];
    var to = from === HOME ? 0 : from + d;
    t[tokenIdx] = to;
    g.seq++;
    var captured = [];
    if (to >= 0 && to <= 50) {
      var a = absCell(color, to);
      if (!isSafeAbs(a)) {
        for (var q = 0; q < g.colors.length; q++) {
          if (q === who) continue;
          if (g.teams && teamOf(g, q) === teamOf(g, who)) continue; // no friendly fire
          for (var j = 0; j < 4; j++) {
            var pp = g.pos[q][j];
            if (pp >= 0 && pp <= 50 && absCell(g.colors[q], pp) === a) {
              g.pos[q][j] = HOME;
              captured.push({ player: q, token: j });
            }
          }
        }
      }
    }
    var finished = to === FINISH;
    var won = false;
    if (t.every(function (p) { return p === FINISH; })) {
      g.winners.push(who); won = true;
    }
    g.last = { type: 'move', who: who, token: tokenIdx, from: from, to: to, dice: d, captured: captured, finished: finished, won: won };
    var gameOver;
    if (g.teams) {
      // team mode: the game ends as soon as one team has BOTH members finished;
      // that team's members come first in the winners list
      gameOver = false;
      for (var tm = 0; tm < 2; tm++) {
        var members = [tm, tm + 2];
        if (g.winners.indexOf(members[0]) >= 0 && g.winners.indexOf(members[1]) >= 0) {
          var wlist = g.winners.filter(function (p) { return teamOf(g, p) === tm; });
          for (var r2 = 0; r2 < g.colors.length; r2++) if (teamOf(g, r2) !== tm && g.winners.indexOf(r2) < 0) g.winners.push(r2);
          g.winners = wlist.concat(g.winners.filter(function (p) { return teamOf(g, p) !== tm; }));
          gameOver = true;
          break;
        }
      }
    } else {
      gameOver = g.winners.length >= g.colors.length - 1;
      if (gameOver) for (var r = 0; r < g.colors.length; r++) if (g.winners.indexOf(r) < 0) g.winners.push(r);
    }
    if (gameOver) { g.phase = 'over'; return g.last; }
    var extra = (d === 6 || captured.length > 0 || finished) && !won;
    if (extra) { g.phase = 'roll'; g.sixes = d === 6 ? g.sixes : 0; }
    else nextTurn(g);
    return g.last;
  }

  // Simple bot: capture > finish > leave yard > safe squares > advance furthest.
  function botChoose(g) {
    var moves = legalMoves(g);
    if (!moves.length) return null;
    var who = g.turn, color = g.colors[who], best = moves[0], bestScore = -1e9;
    moves.forEach(function (i) {
      var from = g.pos[who][i], to = from === HOME ? 0 : from + g.dice, s = 0;
      if (to <= 50) {
        var a = absCell(color, to), safe = isSafeAbs(a), cap = false;
        for (var q = 0; q < g.colors.length; q++) {
          if (q === who) continue;
          if (g.teams && teamOf(g, q) === teamOf(g, who)) continue;
          for (var j = 0; j < 4; j++) {
            var pp = g.pos[q][j];
            if (pp >= 0 && pp <= 50 && absCell(g.colors[q], pp) === a && !safe) cap = true;
          }
        }
        if (cap) s += 100;
        if (safe) s += 15;
      }
      if (to === FINISH) s += 90;
      if (to > 50) s += 25;
      if (from === HOME) s += 60;
      s += to * 0.3 + Math.random() * 2;
      if (s > bestScore) { bestScore = s; best = i; }
    });
    return best;
  }

  // in team mode, team = player index % 2 (players 0+2 vs 1+3)
  function teamOf(g, p) { return g.teams ? p % 2 : p; }

  function rankOf(g, player) { return g.winners.indexOf(player) + 1; }

  return {
    TRACK: TRACK, FINISH: FINISH, HOME: HOME,
    colorsFor: colorsFor, absCell: absCell, isSafeAbs: isSafeAbs, teamOf: teamOf,
    newGame: newGame, legalMoves: legalMoves, roll: roll, move: move,
    botChoose: botChoose, rankOf: rankOf
  };
});
