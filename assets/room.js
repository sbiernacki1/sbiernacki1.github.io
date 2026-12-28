/* room.js
   A Better Version, in one room: all one hundred works hung at once on red walls drawn to scale, the way they
   would hang in a museum, behind an entrance wall with the title. Its own experience, with nothing of the site
   around it but one way back to the series page.

   Hang: By kind (the films, then the varnished stills, then the condensed films and the latent film), By model
   (each model's films, condensed film, and varnished stills together, the latent film apart), or In pairs (each
   film beside its varnished still, a model to a wall with its condensed film, the latent film apart). The models
   go unnamed; screen readers hear them as the first, second, and third model, in token order. Chance sets the
   order once a visit, one order a model, so each film and its varnished still hold the same place in their
   groups. A link ending in #by-model or #in-pairs opens on that hanging.
   See: Everything (the whole room at once), One wall (a wall at a time, the next a swipe, an arrow key, or a turn
   of the wheel away), or Up close (the walls at full height, to walk along). A screen too narrow for the long
   walls gets shorter ones, a group to a wall, and opens on One wall.

   The room's words are the X thread that introduced the series: its first post on the entrance wall, and when
   you walk the room (One wall, Up close), each later post on the wall just before the works it describes
   (By kind), ending on its last line, alone. Everything is an overview, too far away to read them.

   One clock for every film. A film is 296 frames at 24 a second; the condensed films and the latent film are 64
   times that long. Each film shows the moment the visitor's clock gives it, so the films all start over together
   and the latent film changes color each time they do. The wall right around the latent film glows with its
   color, as light from a screen does; the rest of the room stays as it is.

   Swiping comes first: while the walls move, no long film starts, loads, or jumps, and nothing is measured but
   the scroll position. When they stop, the film on screen starts in step, and then the long films beside it
   get ready.

   The 48 films play from one film that holds them all (room-films.mp4, made by tools/room_media.py), each drawn
   into its place. Only what is on screen plays. With reduced motion, the films show their 150-step frames and the
   long films their stills. A work opens up close in the room, in step with the clock, and In pairs it opens with
   its pair.

   Every wall is composed in its middle. Lettering stands one gutter (12 cm) above the works it names, and the
   lettering and the works together sit halfway between the top of the wall and the floor, so there is as much
   wall above the capitals as below the works; all the works on a wall share one middle line. The entrance wall
   and the thread's walls hold their words in the middle the same way. Walking (One wall, Up close), a line under
   the walls says which wall you're at, of how many, with a step either way.

   Labels: On, or Off for the works alone, which then sit in the middle by themselves. Off takes away the lettering that names the works on the walls; the
   entrance wall and the thread stay, and screen readers still hear each group's name. Nothing is stored and
   nothing is sent. */
(function () {
  "use strict";
  var room = document.querySelector(".room");
  if (!room) return;
  var D;
  try { D = JSON.parse(room.querySelector(".room-data").textContent); } catch (x) { return; }
  var html = document.documentElement, body = document.body;
  var view = room.querySelector(".room-view"), walls = room.querySelector(".room-walls");
  var hangB = [].slice.call(document.querySelectorAll("[data-hang]"));
  var seeB = [].slice.call(document.querySelectorAll("[data-see]"));
  var labelB = [].slice.call(document.querySelectorAll("[data-labels]"));
  var near = document.querySelector(".room-near"), nearBody = near.querySelector(".near-body");
  var M = D.media, A = D.atlas, K = D.kinds, T = D.texts;
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var LEN = D.frames / D.fps, LONG = LEN * D.turns;

  /* sizes in centimeters, as if hung: a film and its varnished still are the same size */
  var WK = { w: 64, h: 64 * 2 / 3, gap: 12 }, BIG = { w: 192, h: 128 }, LAT = { w: 330, h: 220 };
  var WALL = { h: 290, floor: 26, side: 44, mid: 60, gap: 10, col: 14 }, H = WALL.h + WALL.floor;
  var GW = 4 * WK.w + 3 * WK.gap, GH = 4 * WK.h + 3 * WK.gap;
  var PAIR = { w: 2 * WK.w + 8, col: 30 };                        // a film and its varnished still, 8 cm apart
  var PW = 4 * PAIR.w + 3 * PAIR.col, PW2 = 2 * PAIR.w + PAIR.col;  // sixteen pairs, or eight on a short wall
  var ENTRY = 420, TEXT = 280;                                    // the entrance wall, and a wall of text
  function top(h) { return (WALL.h - h) / 2; }   // the top of something in the middle of the wall; room.css lowers the works by half their lettering

  /* chance: one order a model, for its films and its varnished stills alike */
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  var MODELS = D.models, NAMES = ["first model", "second model", "third model"];
  var ORDER = [];
  for (var m0 = 0; m0 < MODELS; m0++) {
    var a0 = [];
    for (var k0 = 1; k0 <= D.per; k0++) a0.push(m0 * D.per + k0);
    ORDER.push(shuffle(a0));
  }
  var COUNT = { film: MODELS * D.per, print: MODELS * D.per, condensed: MODELS };
  var SLUG = { film: "better-", print: "varnished-", condensed: "condensed-" };
  var TOKEN = { film: 52, print: 4, condensed: 1 };              // a work's token is its number plus this; the latent film is 1
  var BOTH = K.film + " and " + K.print;

  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function at(e, x, y, w, h) {
    e.style.setProperty("--x", x.toFixed(2));
    e.style.setProperty("--y", y.toFixed(2));
    if (w != null) { e.style.setProperty("--iw", w.toFixed(2)); e.style.setProperty("--ih", (h || 0).toFixed(2)); }
    return e;
  }
  function videoEl(cls) {
    var v = el("video", cls);
    ["muted", "loop", "playsinline"].forEach(function (k) { v.setAttribute(k, ""); });
    v.muted = true; v.loop = true; v.playsInline = true;
    v.setAttribute("aria-hidden", "true");
    v.setAttribute("tabindex", "-1");
    return v;
  }

  /* ---------- the stills and the films ---------- */
  var stills = { film: new Image(), print: new Image() };
  var film = null, live = false, cells = [], longs = {}, solos = [], borrowed = null;
  function from(n) {                                // where work n sits in the room's copies
    var i = n - 1;
    return [(i % A.cols) * A.cell[0] + A.pad, Math.floor(i / A.cols) * A.cell[1] + A.pad];
  }
  function paint(c, src) {
    var g = c.g || (c.g = c.cv.getContext("2d")), p = from(c.n);
    try {
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = "high";
      g.drawImage(src, p[0], p[1], A.tile[0], A.tile[1], 0, 0, c.cv.width, c.cv.height);
    } catch (x) { /* not ready: the cell waits for the next frame */ }
  }
  function still(c) { var im = stills[c.kind]; if (im.complete && im.naturalWidth) paint(c, im); }
  function moving() { return live && film && film.readyState >= 2; }
  function frame() {                                // a new frame of the films: draw it wherever a film is on screen
    if (!moving()) return;
    for (var i = 0; i < cells.length; i++) if (cells[i].kind === "film" && cells[i].seen) paint(cells[i], film);
  }
  function redraw() {
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      if (c.kind === "film" && moving()) paint(c, film); else still(c);
    }
  }
  stills.film.onload = stills.print.onload = redraw;
  stills.film.src = M + A.stills;
  stills.print.src = M + A.varnished;

  if (!calm) {
    film = videoEl("room-film");
    film.preload = "auto";
    film.src = M + A.film;
    room.appendChild(film);           // kept in the page, tiny and clear, so every browser keeps it going
    film.addEventListener("playing", function () { live = true; frame(); });
    film.addEventListener("loadedmetadata", function () { sync(film, LEN); });
    film.addEventListener("seeked", learned);
    (function loop() {
      if (film.requestVideoFrameCallback) film.requestVideoFrameCallback(function () { frame(); loop(); });
      else {
        var last = -1;
        (function tick() {
          if (film.currentTime !== last) { last = film.currentTime; frame(); }
          window.requestAnimationFrame(tick);
        })();
      }
    })();
  }

  /* the long films (the condensed films and the latent film), kept across hangings so they never load twice */
  function long(kind, n) {
    var key = kind + n;
    if (longs[key]) return longs[key];
    var src = kind === "condensed" ? D.condensed[n - 1] : D.latent, m;
    if (calm) {
      m = el("img");
      m.alt = "";
      m.decoding = "async";
      m.setAttribute("aria-hidden", "true");
      m.src = M + src.still;
    } else {
      m = videoEl();
      m.preload = kind === "latent" ? "auto" : "none";
      m.poster = M + src.poster;
      m.setAttribute("data-src", M + src.video);
      m.addEventListener("loadedmetadata", function () { if (!m.paused) sync(m, LONG); });
      m.addEventListener("seeked", learned);
    }
    longs[key] = m;
    return m;
  }

  /* ---------- one clock ---------- */
  function want(d) { return (Date.now() / 1000) % d; }
  function sync(v, d) {
    if (v.readyState < 1 || v.seeking) return;
    var aim = want(d), off = v.currentTime - aim;
    off = ((off + d / 2) % d + d) % d - d / 2;          // how far ahead of the clock it is, the short way round
    if (Math.abs(off) > 0.3) {
      if (swiping && d === LONG) return;                 // a long film jumps once the walls stop moving
      /* far off: jump, aimed ahead by as long as this film's last jump took */
      v.playbackRate = 1;
      v._jump = window.performance.now();
      try { v.currentTime = (aim + (v._lead || 0.15)) % d; } catch (x) {}
    } else if (Math.abs(off) < 0.02) {
      if (v.playbackRate !== 1) v.playbackRate = 1;
    } else {
      /* close: brought to the clock gently, a little slower or faster for a moment */
      v.playbackRate = off > 0 ? (off > 0.1 ? 0.92 : 0.97) : (off < -0.1 ? 1.08 : 1.03);
    }
  }
  function learned() {
    if (this._jump) {
      this._lead = Math.min(3, Math.max(0.05, (window.performance.now() - this._jump) / 1000 + 0.05));
      this._jump = 0;
    }
  }
  function start(v, d) {
    if (!v.getAttribute("src") && v.getAttribute("data-src")) v.src = v.getAttribute("data-src");
    sync(v, d);
    if (v.paused) {
      var p = v.play();
      if (p && p.catch) p.catch(function () { /* it can't play here: its still stays */ });
    }
  }

  /* ---------- the glow around the latent film: its color at this moment ----------
     The latent film holds one flat color a turn, 64 turns of one film's length. Its colors are in the room's data
     (D.lit, read from the film; D.litStill for its still), so the glow follows the film's own time, or the clock
     while it loads, without reading the film's pixels. Only the glow is restyled, once a turn. */
  var lat = long("latent", 1), glowK = -2;
  function light() {
    var k = -1, c = D.litStill;
    if (!calm) {
      var t = lat.readyState >= 2 && !lat.paused && !lat.seeking ? lat.currentTime : want(LONG);
      k = Math.floor(t / LEN) % D.lit.length;
      c = D.lit[k];
    }
    if (k === glowK) return;
    glowK = k;
    var gs = room.querySelectorAll(".room-glow");
    for (var i = 0; i < gs.length; i++) gs[i].style.setProperty("--lit", c);
  }
  if (!calm) window.setInterval(function () { if (!document.hidden && lat._seen) light(); }, 100);

  window.setInterval(function () {
    if (document.hidden) return;
    if (film && !film.paused) sync(film, LEN);
    solos.forEach(function (v) { if (!v.paused) sync(v, LEN); });
    for (var k in longs) { var v = longs[k]; if (v.tagName === "VIDEO" && !v.paused) sync(v, LONG); }
  }, 250);

  /* ---------- only what is on screen plays ---------- */
  function wake() {
    if (calm) return;
    var shown = !document.hidden, open = !near.hidden, any = false;
    if (!open) for (var i = 0; i < cells.length; i++) if (cells[i].kind === "film" && cells[i].seen) { any = true; break; }
    if (any && shown) start(film, LEN); else if (!film.paused) film.pause();
    for (var k in longs) {
      var v = longs[k];
      var on = shown && (open ? v === borrowed : v._seen && v.isConnected);
      if (on) { if (open || !swiping || !v.paused) start(v, LONG); }   // starting, loading, and seeking wait for the walls to stop
      else if (!v.paused) v.pause();
    }
    solos.forEach(function (v) { if (shown) start(v, LEN); else v.pause(); });
  }
  var io = "IntersectionObserver" in window ? new window.IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.target._cell) e.target._cell.seen = e.isIntersecting;
      else e.target._seen = e.isIntersecting;
    });
    wake();
  }, { rootMargin: "120px" }) : null;
  document.addEventListener("visibilitychange", function () { wake(); light(); });

  /* ---------- the walls ---------- */
  var seq = [];                                     // what opens up close, in the order it hangs
  function entry(e) { seq.push(e); return seq.length - 1; }
  function work(kind, n, x, y, w, h, i) {
    var a = el("a", "room-work " + kind);
    a.href = D.series + "#" + (kind === "latent" ? "latent" : SLUG[kind] + n);
    a.setAttribute("aria-label", K[kind] + (kind === "latent" ? "" : ", " + n + " of " + COUNT[kind]));
    at(a, x, y, w, h);
    if (kind === "film" || kind === "print") {
      var cv = el("canvas");
      cv.setAttribute("aria-hidden", "true");
      a.appendChild(cv);
      var c = { el: a, cv: cv, kind: kind, n: n, seen: !io };
      a._cell = c;
      cells.push(c);
    } else {
      var m = long(kind, n);
      a.appendChild(m);
      m._home = a;
    }
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;   // a new tab still goes to the series page
      e.preventDefault();
      open(i, a);
    });
    return a;
  }
  function label(cls, text, x, y) {
    var p = el("p", "room-label " + cls);
    p.textContent = text;
    p.setAttribute("aria-hidden", "true");
    return at(p, x, y);
  }
  function wall(w, name) {
    var s = el("div", "room-wall");
    s.setAttribute("role", "group");
    if (name) s.setAttribute("aria-label", name);
    s.style.setProperty("--h", H);
    s.style.setProperty("--fh", WALL.floor);
    s._w = w;
    s.appendChild(el("div", "room-floor"));
    return s;
  }
  function group(s, name) {                         // a model's works, a group only screen readers name
    var g = el("div");
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", name);
    s.appendChild(g);
    return g;
  }
  function grid(s, kind, m, x0) {
    var y0 = top(GH), g = group(s, NAMES[m] + ", " + K[kind]);
    ORDER[m].forEach(function (n, i) {
      g.appendChild(work(kind, n, x0 + (i % 4) * (WK.w + WK.gap), y0 + Math.floor(i / 4) * (WK.h + WK.gap), WK.w, WK.h, entry({ kind: kind, n: n })));
    });
  }
  function pairs(s, m, x0, half) {                  // each film beside its varnished still; on a short wall, eight of them
    var y0 = top(GH), cols = half == null ? 4 : 2, list = half == null ? ORDER[m] : ORDER[m].slice(half * 8, half * 8 + 8);
    var g = group(s, NAMES[m] + ", " + BOTH);
    list.forEach(function (n, i) {
      var x = x0 + (i % cols) * (PAIR.w + PAIR.col), y = y0 + Math.floor(i / cols) * (WK.h + WK.gap), j = entry({ kind: "pair", n: n });
      g.appendChild(work("film", n, x, y, WK.w, WK.h, j));
      g.appendChild(work("print", n, x + WK.w + 8, y, WK.w, WK.h, j));
    });
  }
  function bay(kind, m, half) {                     // one group of one kind, or one long film
    if (kind === "film" || kind === "print") return { kind: kind, m: m, w: GW, y: top(GH), name: K[kind] };
    if (kind === "pairs") return { kind: kind, m: m, half: half, w: half == null ? PW : PW2, y: top(GH), name: BOTH };
    if (kind === "condensed") return { kind: kind, m: m, w: BIG.w, y: top(BIG.h), name: K.condensed };
    return { kind: "latent", w: LAT.w, y: top(LAT.h), name: K.latent };
  }
  function hangBay(s, b, x) {
    if (b.kind === "film" || b.kind === "print") grid(s, b.kind, b.m, x);
    else if (b.kind === "pairs") pairs(s, b.m, x, b.half);
    else if (b.kind === "condensed") s.appendChild(work("condensed", b.m + 1, x, b.y, BIG.w, BIG.h, entry({ kind: "condensed", n: b.m + 1 })));
    else {
      s.appendChild(at(el("div", "room-glow"), x - LAT.w / 2, b.y - LAT.h / 2, LAT.w * 2, LAT.h * 2));
      s.appendChild(work("latent", 1, x, b.y, LAT.w, LAT.h, entry({ kind: "latent", n: 1 })));
    }
  }
  /* one wall: its groups side by side, lettered once for the wall (lh) or once for each group (lb). Each label is
     placed by its group's middle line; room.css stands it one gutter above the works and sets the two together in
     the middle of the wall, measured from the label's capitals to the bottom of the works. */
  function build1(bays, name, heads, named) {
    var s = wall(0, name), x = WALL.side;
    if (heads) s.classList.add("lh"); else if (named) s.classList.add("lb");
    bays.forEach(function (b, i) {
      if (i) x += WALL.mid + (b.kind === "latent" ? 20 : 0);
      if (heads && (i === 0 || (b.kind === "latent" && heads === "split"))) s.appendChild(label("head", b.name, x, b.y));
      if (named) s.appendChild(label("bay", b.name, x, b.y));
      hangBay(s, b, x);
      x += b.w;
    });
    s._w = x + WALL.side;
    return s;
  }
  function words(s, x, y, w, cls, paras) {
    var b = at(el("div", cls), x, y, w, 0);
    paras.forEach(function (p) {
      var t = el("p", p[0]);
      p[1].split(/(\S+-\S+)/).forEach(function (part, i) {   // a word with a hyphen in it (mid-2025) never breaks there
        t.appendChild(i % 2 ? el("span", "whole") : document.createTextNode(part));
        if (i % 2) t.lastChild.textContent = part;
      });
      b.appendChild(t);
    });
    s.appendChild(b);
  }
  function entrance() {                             // on a phone a little narrower, so its words come out larger
    var w = narrow ? 340 : ENTRY, s = wall(w, null);
    words(s, WALL.side, WALL.h / 2, w - 2 * WALL.side, "room-entry", [["who", D.entry.who], ["what", D.entry.what], ["line", T.entry]]);
    return s;
  }
  function text(paras) {                            // a wall of the thread, read up close
    var s = wall(TEXT, null);
    words(s, 36, WALL.h / 2, TEXT - 72, "room-text", paras.map(function (p) { return ["", p]; }));
    return s;
  }

  var narrow = false, see = null, chosen = false, plan = [];
  var hang = location.hash === "#by-model" ? "model" : location.hash === "#in-pairs" ? "pairs" : "kind";
  function walls_() {
    var P = [], walking = see !== "all", m;
    function add(w, role, key) { w._role = role; w._key = key; P.push(w); }
    function say(key, paras) { if (walking) add(text(paras), "text", key); }
    function one(b, key) { add(build1([b], (b.m != null ? NAMES[b.m] + ", " : "") + b.name, true, false), "group", key); }
    add(entrance(), "entry", "entry");
    if (hang === "kind") {
      ["film", "print"].forEach(function (k) {
        say("t-" + k, [T[k]]);
        if (narrow) for (m = 0; m < MODELS; m++) one(bay(k, m), k + m);
        else add(build1([bay(k, 0), bay(k, 1), bay(k, 2)], K[k], true, false), "long", k);
      });
      /* on a long wall the condensed films and the latent film hang together, so their two posts share the wall before it */
      say("t-condensed", narrow ? [T.condensed] : [T.condensed, T.latent]);
      if (narrow) {
        for (m = 0; m < MODELS; m++) one(bay("condensed", m), "condensed" + m);
        say("t-latent", [T.latent]);
        one(bay("latent"), "latent");
      }
      else add(build1([bay("condensed", 0), bay("condensed", 1), bay("condensed", 2), bay("latent")], K.condensed + ", " + K.latent, "split", false), "long", "condensed");
      say("t-end", [T.end]);
      if (!narrow) {
        /* the three long walls are built to one length, each hung in its middle */
        var longs_ = P.filter(function (w) { return w._role === "long"; });
        var widest = Math.max.apply(null, longs_.map(function (w) { return w._w; }));
        longs_.forEach(function (w) { w.style.setProperty("--dx", ((widest - w._w) / 2).toFixed(2)); w._w = widest; });
      }
    } else {
      for (m = 0; m < MODELS; m++) {
        if (hang === "model") {
          if (narrow) { one(bay("film", m), "film" + m); one(bay("condensed", m), "condensed" + m); one(bay("print", m), "print" + m); }
          else add(build1([bay("film", m), bay("condensed", m), bay("print", m)], NAMES[m], false, true), "long", "model" + m);
        } else {
          if (narrow) { one(bay("pairs", m, 0), "pairs" + m + "a"); one(bay("pairs", m, 1), "pairs" + m + "b"); one(bay("condensed", m), "condensed" + m); }
          else add(build1([bay("pairs", m), bay("condensed", m)], NAMES[m], false, true), "long", "model" + m);
        }
      }
      add(build1([bay("latent")], K.latent, true, false), narrow ? "group" : "side", "latent");
      say("t-end", [T.end]);
    }
    return P;
  }
  function build(keep) {
    if (!near.hidden) shut();
    if (io) io.disconnect();
    cells = []; seq = [];
    plan = walls_();
    walls.innerHTML = "";
    plan.forEach(function (w) {
      w.style.setProperty("--w", w._w);
      [].forEach.call(w.querySelectorAll(".room-work"), function (a) { if (a._cell) a._cell.wall = w; });
      var sl = el("div", "room-slide");
      sl.appendChild(w);
      walls.appendChild(sl);
    });
    for (var k in longs) longs[k]._seen = false;
    layout();
    if (io) {
      cells.forEach(function (c) { io.observe(c.el); });
      for (k in longs) if (longs[k].isConnected) io.observe(longs[k]);
    }
    wake();
    hangB.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-hang") === hang ? "true" : "false"); });
    if (see !== "all") {
      var i = 0;
      if (keep) for (var j = 0; j < plan.length; j++) if (plan[j]._key === keep) { i = j; break; }
      go(i, true);
    }
    walkAt();
    glowK = -2;
    light();
    ready();
  }

  /* ---------- as large as the screen allows, for each way of seeing ---------- */
  function layout() {
    body.classList.remove("see-all", "see-wall", "see-close");
    body.classList.add("see-" + see);
    seeB.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-see") === see ? "true" : "false"); });
    var vw = view.clientWidth, vh = view.clientHeight - (see === "all" ? 0 : band()), pad = Math.max(10, Math.min(28, vw * 0.03));
    var ws = plan.map(function (w) { return w._w; }), s;
    plan.forEach(function (w) { w.style.gridColumn = w.style.gridRow = ""; w.style.removeProperty("--s"); w._s = 0; });
    walls.style.gridTemplateColumns = "";
    if (see === "all") {
      if (!narrow) {
        /* the entrance on the left, the long walls one above another, and a wall of its own for the latent film on the right */
        var side = plan.filter(function (w) { return w._role === "side"; })[0], stack = plan.filter(function (w) { return w._role === "long"; });
        var W = ENTRY + WALL.col + Math.max.apply(null, stack.map(function (w) { return w._w; })) + (side ? WALL.col + side._w : 0);
        var Hh = stack.length * H + (stack.length - 1) * WALL.gap;
        walls.style.gridTemplateColumns = side ? "auto auto auto" : "auto auto";
        plan[0].style.gridColumn = "1"; plan[0].style.gridRow = "1 / span " + stack.length;
        stack.forEach(function (w, i) { w.style.gridColumn = "2"; w.style.gridRow = String(i + 1); });
        if (side) { side.style.gridColumn = "3"; side.style.gridRow = "1 / span " + stack.length; }
        s = Math.min((vw - 2 * pad) / W, (vh - 2 * pad) / Hh);
      } else {
        /* as many columns as make the walls largest */
        var wmax = Math.max.apply(null, ws), best = 0, cols = 1;
        for (var c = 1; c <= 4; c++) {
          var rows = Math.ceil(plan.length / c);
          var sc = Math.min((vw - 2 * pad) / (c * wmax + (c - 1) * WALL.col), (vh - 2 * pad) / (rows * H + (rows - 1) * WALL.gap));
          if (sc > best) { best = sc; cols = c; }
        }
        walls.style.gridTemplateColumns = "repeat(" + cols + ", auto)";
        s = best;
      }
    } else if (see === "wall") {
      /* each wall as large as the screen allows: you stand as close to a short wall as to a long one */
      plan.forEach(function (w) {
        w._s = Math.min((vw - 2 * pad) / w._w, (vh - 2 * pad) / H);
        w.style.setProperty("--s", w._s.toFixed(4));
      });
      s = Math.min.apply(null, plan.map(function (w) { return w._s; }));
    } else {
      s = (vh - 2 * pad) / H;
    }
    room.style.setProperty("--s", s.toFixed(4));
    room.classList.toggle("tiny", see === "all" && s < 0.5);   // too far to read the lettering: it goes
    var d = Math.min(window.devicePixelRatio || 1, 2);
    for (var i = 0; i < cells.length; i++) {
      var cs = (cells[i].wall && cells[i].wall._s) || s, cv = cells[i].cv;
      var cw = Math.max(1, Math.round(WK.w * cs * d)), ch = Math.max(1, Math.round(WK.h * cs * d));
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    }
    redraw();
    place();
    walkS = "";
    walkAt();
  }
  function band() { return parseFloat(getComputedStyle(room).getPropertyValue("--walk")) || 0; }

  /* where you are along the walls, and going to a wall */
  function current() {
    var r = view.getBoundingClientRect(), mid = r.left + r.width / 2, best = 0, bd = Infinity;
    plan.forEach(function (w, i) {
      var b = w.getBoundingClientRect(), dd = Math.abs(b.left + b.width / 2 - mid);
      if (dd < bd) { bd = dd; best = i; }
    });
    return best;
  }
  function go(i, now) {
    i = Math.max(0, Math.min(plan.length - 1, i));
    var b = plan[i].getBoundingClientRect(), r = view.getBoundingClientRect();
    var left = see === "wall" ? i * view.clientWidth : view.scrollLeft + b.left - r.left - (r.width - b.width) / 2;
    if (see === "close" && b.width > r.width) left = view.scrollLeft + b.left - r.left - 16;
    view.scrollTo({ left: Math.max(0, left), behavior: now || calm ? "auto" : "smooth" });
  }
  /* where you are, read from the scroll position alone: the walls' centers and the view's size are kept by place()
     whenever the room is laid out, so nothing else is measured while the walls move */
  var viewW = 1, viewEnd = 0;
  function place() {
    for (var i = 0; i < plan.length; i++) plan[i]._cx = plan[i].offsetLeft + plan[i].offsetWidth / 2;
    viewW = view.clientWidth || 1;
    viewEnd = view.scrollWidth - view.clientWidth;
  }
  function here() {
    if (!plan.length) return 0;
    if (see === "wall") return Math.max(0, Math.min(plan.length - 1, Math.round(view.scrollLeft / viewW)));
    var mid = view.scrollLeft + viewW / 2, best = 0, bd = Infinity;
    for (var i = 0; i < plan.length; i++) { var d = Math.abs(plan[i]._cx - mid); if (d < bd) { bd = d; best = i; } }
    return best;
  }

  /* swiping: while the walls move, no long film starts, loads, or jumps, so the swipe has the phone to itself; once
     they stop, what's on screen starts, and the long films on the walls either side load their first bytes */
  var swiping = false, settleT = 0, readyT = 0;
  function settle() { swiping = false; wake(); readyT = window.setTimeout(ready, 600); }
  function ready() {
    if (calm || see === "all" || swiping) return;
    var i = here();
    for (var j = i - 1; j <= i + 1; j++) {
      if (!plan[j]) continue;
      var vs = plan[j].querySelectorAll("video[data-src]");
      for (var n = 0; n < vs.length; n++) if (!vs[n].getAttribute("src")) { vs[n].preload = "metadata"; vs[n].src = vs[n].getAttribute("data-src"); }
    }
  }

  /* walking: which wall, of how many, and a step either way, as an arrow key or a swipe would take */
  var walkEl = room.querySelector(".room-walk"), walkN = walkEl.querySelector(".walk-n");
  var walkB = walkEl.querySelector(".walk-back"), walkO = walkEl.querySelector(".walk-on"), walkRaf = 0, walkS = "";
  function walkBy(by) {
    if (see === "wall") go(current() + by);
    else view.scrollBy({ left: by * view.clientWidth * 0.7, behavior: calm ? "auto" : "smooth" });
  }
  function walkAt() {
    walkEl.hidden = see === "all";
    if (see === "all" || !plan.length) return;
    var x = view.scrollLeft, t = (here() + 1) + " of " + plan.length;
    var back = x > 1, on = x < viewEnd - 1, s = t + back + on;
    if (s === walkS) return;                        // nothing written unless something changed
    walkS = s;
    walkN.textContent = t;
    walkB.style.visibility = back ? "" : "hidden";
    walkO.style.visibility = on ? "" : "hidden";
    var f = document.activeElement;
    if (f === walkB && !back) walkO.focus(); else if (f === walkO && !on) walkB.focus();
  }
  view.addEventListener("scroll", function () {
    swiping = true;
    window.clearTimeout(settleT);
    window.clearTimeout(readyT);
    settleT = window.setTimeout(settle, 160);
    if (!walkRaf) walkRaf = window.requestAnimationFrame(function () { walkRaf = 0; walkAt(); });
  }, { passive: true });
  walkB.addEventListener("click", function () { walkBy(-1); });
  walkO.addEventListener("click", function () { walkBy(1); });

  function seeAs(to) {
    if (to === see) return;
    var key = see === "all" ? "entry" : plan[current()]._key;
    var rebuild = (see === "all") !== (to === "all");   // the walls of text come and go with reading distance
    see = to;
    chosen = true;
    if (rebuild) build(key);
    else { layout(); if (see !== "all") go(plan.map(function (w) { return w._key; }).indexOf(key), true); }
  }

  /* ---------- a work up close, and In pairs, its pair ---------- */
  var nearX = near.querySelector(".near-x"), nearPrev = near.querySelector(".near-step.prev"), nearNext = near.querySelector(".near-step.next");
  var shown = -1, opener = null;
  function giveBack() {
    if (borrowed) { if (borrowed._home && borrowed._home.isConnected) borrowed._home.appendChild(borrowed); borrowed = null; }
    solos.forEach(function (v) { v.pause(); v.removeAttribute("src"); try { v.load(); } catch (x) {} });
    solos = [];
  }
  function figure(kind, n) {
    var f = el("figure", "near-fig"), fr = el("div", "near-frame"), cap = el("figcaption", "near-cap"), m;
    if (kind === "film") {
      if (calm) { m = el("img"); m.alt = ""; m.src = M + "better-" + n + "-800.jpg"; }
      else {
        m = videoEl();
        m.poster = M + "better-" + n + "-poster.jpg";
        m.src = M + "better-" + n + "-1152.mp4";
        m.addEventListener("loadedmetadata", function () { sync(m, LEN); });
        m.addEventListener("seeked", learned);
        solos.push(m);
      }
    } else if (kind === "print") {
      m = el("img");
      m.alt = "";
      m.src = M + "varnished-" + n + "-1600.jpg";
      m.srcset = M + "varnished-" + n + "-800.jpg 800w, " + M + "varnished-" + n + "-1600.jpg 1600w";
      m.sizes = "92vw";
    } else {
      m = long(kind, n);                            // the room's own copy, already playing on the clock
      borrowed = m;
    }
    fr.appendChild(m);
    var t = el("span", "near-t"), p = el("span", "near-n"), v = el("a", "near-v");
    t.textContent = K[kind];
    p.textContent = kind === "latent" ? "" : n + " of " + COUNT[kind];
    v.textContent = "View on Verse";
    v.href = D.verse + (kind === "latent" ? 1 : n + TOKEN[kind]);
    v.rel = "noopener";
    cap.appendChild(t);
    if (p.textContent) cap.appendChild(p);
    cap.appendChild(v);
    f.appendChild(fr);
    f.appendChild(cap);
    return f;
  }
  function show(i) {
    i = (i + seq.length) % seq.length;
    giveBack();
    nearBody.innerHTML = "";
    var w = seq[i], two = w.kind === "pair";
    shown = i;
    nearBody.classList.toggle("two", two);
    if (two) { nearBody.appendChild(figure("film", w.n)); nearBody.appendChild(figure("print", w.n)); }
    else nearBody.appendChild(figure(w.kind, w.n));
    near.setAttribute("aria-label", (two ? BOTH : K[w.kind]) + (w.kind === "latent" ? "" : ", " + w.n + " of " + (two ? COUNT.film : COUNT[w.kind])));
    level();
    wake();
  }
  /* the work in the middle of the screen, level with the arrows; its caption hangs below it */
  function level() {
    var c = nearBody.querySelector(".near-cap");
    nearBody.style.setProperty("--cap", (c ? c.getBoundingClientRect().height + parseFloat(getComputedStyle(c).marginTop) : 0).toFixed(1) + "px");
  }
  function open(i, from) {
    opener = from;
    near.hidden = false;
    show(i);
    nearX.focus({ preventScroll: true });
  }
  function shut() {
    giveBack();
    nearBody.innerHTML = "";
    near.hidden = true;
    shown = -1;
    wake();
    redraw();
    if (opener && opener.isConnected) { try { opener.focus({ preventScroll: true }); } catch (x) {} }
  }
  nearX.addEventListener("click", shut);
  nearPrev.addEventListener("click", function () { show(shown - 1); });
  nearNext.addEventListener("click", function () { show(shown + 1); });
  near.addEventListener("click", function (e) { if (e.target === near || e.target === nearBody) shut(); });
  var tx = 0, ty = 0;
  near.addEventListener("touchstart", function (e) { var t = e.touches[0]; tx = t.clientX; ty = t.clientY; }, { passive: true });
  near.addEventListener("touchend", function (e) {
    var t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) show(shown + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* ---------- keys and wheels ---------- */
  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    if (!near.hidden) {
      if (k === "Escape" || k === "Esc") { e.preventDefault(); shut(); }
      else if (k === "ArrowRight") { e.preventDefault(); show(shown + 1); }
      else if (k === "ArrowLeft") { e.preventDefault(); show(shown - 1); }
      else if (k === "Tab") {
        var f = [].slice.call(near.querySelectorAll("button, a[href]")).filter(function (x) { return x.offsetParent !== null; });
        var j = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(j + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
      return;
    }
    if (see === "all") return;
    var by = k === "ArrowRight" || k === "PageDown" ? 1 : k === "ArrowLeft" || k === "PageUp" ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    var f = document.activeElement;
    if (f && f.closest && f.closest(".room-bar")) f.blur();   // walking the room, not the bar
    walkBy(by);
  });
  var lastWheel = 0;
  view.addEventListener("wheel", function (e) {
    if (see === "all" || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;   // a sideways scroll moves on its own
    e.preventDefault();
    if (see === "close") { view.scrollLeft += e.deltaY; return; }
    var now = Date.now(), fresh = now - lastWheel > 260;   // one turn of the wheel, one wall
    lastWheel = now;
    if (fresh) go(current() + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  hangB.forEach(function (b) {
    b.addEventListener("click", function () {
      var to = b.getAttribute("data-hang");
      if (to === hang) return;
      hang = to;
      if (window.history && history.replaceState) {
        history.replaceState(null, "", hang === "model" ? "#by-model" : hang === "pairs" ? "#in-pairs" : location.pathname + location.search);
      }
      build();
    });
  });
  seeB.forEach(function (b) { b.addEventListener("click", function () { seeAs(b.getAttribute("data-see")); }); });
  /* Labels: the walls' lettering comes and goes; the walls are built the same either way */
  labelB.forEach(function (b) {
    b.addEventListener("click", function () {
      var on = b.getAttribute("data-labels") === "on";
      room.classList.toggle("bare", !on);
      labelB.forEach(function (x) { x.setAttribute("aria-pressed", (x.getAttribute("data-labels") === "on") === on ? "true" : "false"); });
    });
  });

  function isNarrow() { return view.clientWidth < 700; }
  var pending = 0, lastW = 0, lastH = 0;
  window.addEventListener("resize", function () {
    if (!near.hidden) level();
    window.clearTimeout(pending);
    pending = window.setTimeout(function () {
      if (view.clientWidth === lastW && view.clientHeight === lastH) return;
      lastW = view.clientWidth; lastH = view.clientHeight;
      var n = isNarrow(), key = see === "all" ? "entry" : plan[current()]._key;
      if (n !== narrow) {
        narrow = n;
        if (!chosen) see = n ? "wall" : "all";
        build(key);
      } else {
        layout();
        if (see !== "all") go(plan.map(function (w) { return w._key; }).indexOf(key), true);
      }
    }, 150);
  });

  narrow = isNarrow();
  see = narrow ? "wall" : "all";
  lastW = view.clientWidth; lastH = view.clientHeight;
  build();
  light();
})();
