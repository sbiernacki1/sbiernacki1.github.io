/* room.js
   A Better Version, in one room: all one hundred works hung at once on walls drawn to scale, the way they would
   hang in a room, behind an entrance wall with the title. Its own experience, with nothing of the site around it
   but one way back to the series page.

   Hang: by kind (the films, then the varnished stills, then the condensed films and the latent film) or by model
   (each model's films, condensed film, and varnished stills together, the latent film apart). The models go
   unnamed; screen readers hear them as the first, second, and third model, in token order. Chance sets the order
   once a visit, one order a model, so each film and its varnished still hold the same place in their groups.
   A link ending in #by-model opens on the second hanging.
   See: Everything (the whole room at once), One wall (a wall at a time, the next a swipe or an arrow key away),
   or Up close (the walls at full height, to walk along). A screen too narrow for the room's long walls gets
   shorter ones, a group to a wall, and opens on One wall.

   One clock for every film. A film is 296 frames at 24 a second; the condensed films and the latent film are 64
   times that long. Each film shows the moment the visitor's clock gives it, so the films all start over together
   and the latent film changes color each time they do. The latent film is the room's light: the walls, the floor,
   and the up-close view take a little of its color, so the change shows wherever you look. It keeps playing off
   screen for that reason.

   The 48 films play from one film that holds them all (room-films.mp4, made by tools/room_media.py), each drawn
   into its place. Only what is on screen plays. With reduced motion, the films show their 150-step frames, the
   long films their stills, and the light holds still. A work opens up close in the room, in step with the clock.
   Nothing is stored and nothing is sent. */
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
  var near = document.querySelector(".room-near");
  var M = D.media, A = D.atlas, K = D.kinds;
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var LEN = D.frames / D.fps, LONG = LEN * D.turns;

  /* sizes in centimeters, as if hung: a film and its varnished still are the same size */
  var WK = { w: 64, h: 64 * 2 / 3, gap: 12 }, BIG = { w: 192, h: 128 }, LAT = { w: 330, h: 220 };
  var WALL = { h: 290, floor: 26, side: 44, mid: 60, eye: 150, gap: 10, col: 14 }, H = WALL.h + WALL.floor;
  var GW = 4 * WK.w + 3 * WK.gap, GH = 4 * WK.h + 3 * WK.gap;
  var LY = WALL.h - 30 - LAT.h;                                   // the latent film hangs low and large
  var ENTRY = 380;                                                // the entrance wall
  function top(h) { return WALL.h - WALL.eye - h / 2; }           // the top of something centered at eye height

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
  var film = null, live = false, cells = [], longs = {}, solo = null, borrowed = null;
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
      m.addEventListener("loadedmetadata", function () { sync(m, LONG); });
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

  /* ---------- the latent film's light ---------- */
  var lat = long("latent", 1), probe = el("canvas"), lit = "";
  probe.width = probe.height = 4;
  var pg = probe.getContext("2d", { willReadFrequently: true });
  function light() {
    if (lat.tagName === "VIDEO" ? lat.readyState < 2 : !(lat.complete && lat.naturalWidth)) return;
    try {
      pg.drawImage(lat, 0, 0, 4, 4);
      var d = pg.getImageData(0, 0, 4, 4).data, r = 0, g = 0, b = 0;
      for (var i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      var c = "rgb(" + Math.round(r / 16) + " " + Math.round(g / 16) + " " + Math.round(b / 16) + ")";
      if (c !== lit) { lit = c; html.style.setProperty("--lit", c); }
    } catch (x) {}
  }
  if (calm) lat.addEventListener("load", light);
  else window.setInterval(function () { if (!document.hidden) light(); }, 80);

  window.setInterval(function () {
    if (document.hidden) return;
    if (film && !film.paused) sync(film, LEN);
    if (solo && !solo.paused) sync(solo, LEN);
    for (var k in longs) { var v = longs[k]; if (v.tagName === "VIDEO" && !v.paused) sync(v, LONG); }
  }, 250);

  /* ---------- only what is on screen plays (and the latent film, for its light) ---------- */
  function wake() {
    if (calm) return;
    var shown = !document.hidden, open = !near.hidden, any = false;
    if (!open) for (var i = 0; i < cells.length; i++) if (cells[i].kind === "film" && cells[i].seen) { any = true; break; }
    if (any && shown) start(film, LEN); else if (!film.paused) film.pause();
    for (var k in longs) {
      var v = longs[k];
      var on = shown && (v === lat || (open ? v === borrowed : v._seen && v.isConnected));
      if (on) start(v, LONG); else if (!v.paused) v.pause();
    }
    if (solo) { if (shown) start(solo, LEN); else solo.pause(); }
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
  var seq = [];                                     // the works in the order they hang, for walking up close
  function work(kind, n, x, y, w, h) {
    var a = el("a", "room-work " + kind), i = seq.length;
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
    seq.push({ kind: kind, n: n });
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
    s.appendChild(el("div", "room-base"));
    s.appendChild(el("div", "room-floor"));
    return s;
  }
  function grid(s, kind, m, x0) {                   // one model's sixteen, a group only screen readers name
    var y0 = top(GH), g = el("div");
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", NAMES[m] + ", " + K[kind]);
    ORDER[m].forEach(function (n, i) {
      g.appendChild(work(kind, n, x0 + (i % 4) * (WK.w + WK.gap), y0 + Math.floor(i / 4) * (WK.h + WK.gap), WK.w, WK.h));
    });
    s.appendChild(g);
  }
  function bay(kind, m) {                           // one model's group of one kind, or one long film
    if (kind === "film" || kind === "print") return { kind: kind, m: m, w: GW, y: top(GH) };
    if (kind === "condensed") return { kind: kind, m: m, w: BIG.w, y: top(BIG.h) };
    return { kind: "latent", w: LAT.w, y: LY };
  }
  function hangBay(s, b, x) {
    if (b.kind === "film" || b.kind === "print") grid(s, b.kind, b.m, x);
    else if (b.kind === "condensed") s.appendChild(work("condensed", b.m + 1, x, b.y, BIG.w, BIG.h));
    else {
      s.appendChild(at(el("div", "room-spill"), x - LAT.w / 2, b.y - LAT.h / 2, LAT.w * 2, LAT.h * 2));
      s.appendChild(work("latent", 1, x, b.y, LAT.w, LAT.h));
    }
  }
  /* one wall: its groups side by side, lettered at the top, or each named just above it */
  function build1(bays, name, heads, named) {
    var s = wall(0, name), x = WALL.side;
    bays.forEach(function (b, i) {
      if (i) x += WALL.mid + (b.kind === "latent" ? 20 : 0);
      if (heads && (i === 0 || (b.kind === "latent" && heads === "split"))) s.appendChild(label("head", K[b.kind], x, 7));
      if (named) s.appendChild(label("bay", K[b.kind], x, b.y - 5));
      hangBay(s, b, x);
      x += b.w;
    });
    s._w = x + WALL.side;
    return s;
  }
  function entrance() {
    var s = wall(ENTRY, null), b = el("div", "room-entry");
    s.classList.add("entry");
    at(b, WALL.side, 70, ENTRY - 2 * WALL.side, 0);
    [["who", D.entry.who], ["what", D.entry.what], ["line", D.entry.line]].forEach(function (p) {
      var t = el("p", p[0]);
      t.textContent = p[1];
      b.appendChild(t);
    });
    s.appendChild(b);
    return s;
  }

  var narrow = false, hang = location.hash === "#by-model" ? "model" : "kind", see = null, chosen = false, plan = [];
  function order() {                                // the room's groups, in the hanging's order
    var out = [], m;
    if (hang === "kind") {
      ["film", "print", "condensed"].forEach(function (k) { for (m = 0; m < MODELS; m++) out.push(bay(k, m)); });
    } else {
      for (m = 0; m < MODELS; m++) out.push(bay("film", m), bay("condensed", m), bay("print", m));
    }
    out.push(bay("latent"));
    return out;
  }
  function build() {
    if (!near.hidden) shut();
    if (io) io.disconnect();
    cells = []; seq = []; plan = [entrance()];
    var bs = order(), m;
    if (narrow) {
      /* a group to a wall, each wall lettered with its kind */
      bs.forEach(function (b) { plan.push(build1([b], b.kind === "latent" ? K.latent : NAMES[b.m] + ", " + K[b.kind], true, false)); });
    } else if (hang === "kind") {
      plan.push(build1(bs.slice(0, 3), K.film, true, false));
      plan.push(build1(bs.slice(3, 6), K.print, true, false));
      plan.push(build1(bs.slice(6), K.condensed + ", " + K.latent, "split", false));
      /* the three long walls are built to one length, each hung in its middle */
      var widest = Math.max(plan[1]._w, plan[2]._w, plan[3]._w);
      plan.slice(1).forEach(function (w) { w.style.setProperty("--dx", ((widest - w._w) / 2).toFixed(2)); w._w = widest; });
    } else {
      for (m = 0; m < MODELS; m++) plan.push(build1(bs.slice(3 * m, 3 * m + 3), NAMES[m], false, true));
      plan.push(build1([bs[bs.length - 1]], K.latent, true, false));
    }
    walls.innerHTML = "";
    plan.forEach(function (w) {
      w.style.setProperty("--w", w._w);
      var sl = el("div", "room-slide");
      sl.appendChild(w);
      walls.appendChild(sl);
    });
    plan.forEach(function (w) { [].forEach.call(w.querySelectorAll(".room-work"), function (a) { if (a._cell) a._cell.wall = w; }); });
    for (var k in longs) longs[k]._seen = false;
    layout();
    if (io) {
      cells.forEach(function (c) { io.observe(c.el); });
      for (k in longs) if (longs[k].isConnected) io.observe(longs[k]);
    }
    wake();
    hangB.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-hang") === hang ? "true" : "false"); });
  }

  /* ---------- as large as the screen allows, for each way of seeing ---------- */
  function layout() {
    body.classList.remove("see-all", "see-wall", "see-close");
    body.classList.add("see-" + see);
    seeB.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-see") === see ? "true" : "false"); });
    var vw = view.clientWidth, vh = view.clientHeight, pad = Math.max(10, Math.min(28, vw * 0.03));
    var ws = plan.map(function (w) { return w._w; }), s;
    plan.forEach(function (w) { w.style.gridColumn = w.style.gridRow = ""; w.style.removeProperty("--s"); w._s = 0; });
    walls.style.gridTemplateColumns = "";
    if (see === "all") {
      var W, Hh;
      if (!narrow) {
        /* the entrance on the left, the long walls one above another, and by model the latent film on the right */
        var side = hang === "model" ? plan[plan.length - 1] : null, stack = plan.slice(1, side ? -1 : undefined);
        W = ENTRY + WALL.col + Math.max.apply(null, stack.map(function (w) { return w._w; })) + (side ? WALL.col + side._w : 0);
        Hh = stack.length * H + (stack.length - 1) * WALL.gap;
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
  }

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
  function seeAs(to) {
    if (to === see) return;
    var i = see === "all" || see == null ? 0 : current();
    see = to;
    chosen = true;
    layout();
    if (see !== "all") go(i, true);
  }

  /* ---------- a work up close ---------- */
  var nearFrame = near.querySelector(".near-frame"), nearT = near.querySelector(".near-t"), nearN = near.querySelector(".near-n");
  var nearV = near.querySelector(".near-v"), nearX = near.querySelector(".near-x");
  var nearPrev = near.querySelector(".near-step.prev"), nearNext = near.querySelector(".near-step.next");
  var shown = -1, opener = null;
  function giveBack() {
    if (borrowed) { if (borrowed._home && borrowed._home.isConnected) borrowed._home.appendChild(borrowed); borrowed = null; }
    if (solo) { solo.pause(); solo.removeAttribute("src"); try { solo.load(); } catch (x) {} solo = null; }
  }
  function show(i) {
    i = (i + seq.length) % seq.length;
    giveBack();
    nearFrame.innerHTML = "";
    var w = seq[i], m;
    shown = i;
    if (w.kind === "film") {
      if (calm) { m = el("img"); m.alt = ""; m.src = M + "better-" + w.n + "-800.jpg"; }
      else {
        m = videoEl();
        m.poster = M + "better-" + w.n + "-poster.jpg";
        m.src = M + "better-" + w.n + "-1152.mp4";
        m.addEventListener("loadedmetadata", function () { sync(m, LEN); });
        m.addEventListener("seeked", learned);
        solo = m;
      }
    } else if (w.kind === "print") {
      m = el("img");
      m.alt = "";
      m.src = M + "varnished-" + w.n + "-1600.jpg";
      m.srcset = M + "varnished-" + w.n + "-800.jpg 800w, " + M + "varnished-" + w.n + "-1600.jpg 1600w";
      m.sizes = "92vw";
    } else {
      m = long(w.kind, w.n);                        // the room's own copy, already playing on the clock
      borrowed = m;
    }
    nearFrame.appendChild(m);
    var n = w.kind === "latent" ? "" : w.n + " of " + COUNT[w.kind];
    nearT.textContent = K[w.kind];
    nearN.textContent = n;
    nearN.hidden = !n;
    nearV.href = D.verse + (w.kind === "latent" ? 1 : w.n + TOKEN[w.kind]);
    near.setAttribute("aria-label", K[w.kind] + (n ? ", " + n : ""));
    wake();
  }
  function open(i, from) {
    opener = from;
    near.hidden = false;
    show(i);
    nearX.focus({ preventScroll: true });
  }
  function shut() {
    giveBack();
    nearFrame.innerHTML = "";
    near.hidden = true;
    shown = -1;
    wake();
    redraw();
    if (opener && opener.isConnected) { try { opener.focus({ preventScroll: true }); } catch (x) {} }
  }
  nearX.addEventListener("click", shut);
  nearPrev.addEventListener("click", function () { show(shown - 1); });
  nearNext.addEventListener("click", function () { show(shown + 1); });
  near.addEventListener("click", function (e) { if (e.target === near) shut(); });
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
        var f = [nearPrev, nearNext, nearV, nearX].filter(function (x) { return x.offsetParent !== null; });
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
    if (see === "wall") go(current() + by);
    else view.scrollBy({ left: by * view.clientWidth * 0.7, behavior: calm ? "auto" : "smooth" });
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
      if (window.history && history.replaceState) history.replaceState(null, "", hang === "model" ? "#by-model" : location.pathname + location.search);
      build();
      if (see !== "all") go(0, true);
    });
  });
  seeB.forEach(function (b) { b.addEventListener("click", function () { seeAs(b.getAttribute("data-see")); }); });

  function isNarrow() { return view.clientWidth < 700; }
  var pending = 0, lastW = 0, lastH = 0;
  window.addEventListener("resize", function () {
    window.clearTimeout(pending);
    pending = window.setTimeout(function () {
      if (view.clientWidth === lastW && view.clientHeight === lastH) return;
      lastW = view.clientWidth; lastH = view.clientHeight;
      var n = isNarrow(), i = see === "all" ? 0 : current();
      if (n !== narrow) {
        narrow = n;
        if (!chosen) see = n ? "wall" : "all";
        build();
      } else layout();
      if (see !== "all") go(i, true);
    }, 150);
  });

  narrow = isNarrow();
  see = narrow ? "wall" : "all";
  lastW = view.clientWidth; lastH = view.clientHeight;
  build();
  light();
})();
