/* room.js
   A Better Version, in one room: all one hundred works hung at once, on walls drawn to scale, the way they
   would hang in a room. Two hangings. By kind: the films, then the varnished stills, then the condensed films
   and the latent film. By model: each model's films, condensed film, and varnished stills together, and the
   latent film apart. Chance sets the order once a visit, one order a model, so each film and its varnished
   still hold the same place in their groups. A link to the page with #by-model opens on the second hanging.

   One clock for every film. A film is 296 frames at 24 a second; the condensed films and the latent film are
   64 times that long. Each film shows the moment the clock gives it, so the films all start over together,
   and the latent film changes color each time they do. The clock is the visitor's own, so everyone who opens
   the room sees the same moment.

   The 48 films play from one film that holds them all (room-films.mp4, made by tools/room_media.py), and each
   is drawn into its place from there. Only what is on screen plays. With reduced motion, or where a film
   can't play, the films show their 150-step frames and the long films their stills.

   On a screen big enough to show the whole room at once, it does. On a smaller one (a phone) the walls stand
   in a row, as large as the screen allows, and you walk along them.
   A work opens on the series page. Nothing is stored and nothing is sent. */
(function () {
  "use strict";
  var room = document.querySelector(".room");
  if (!room) return;
  var D;
  try { D = JSON.parse(room.querySelector(".room-data").textContent); } catch (x) { return; }
  var view = room.querySelector(".room-view"), walls = room.querySelector(".room-walls");
  var buttons = [].slice.call(document.querySelectorAll(".room-hang [data-hang]"));
  var M = D.media, A = D.atlas;
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var LEN = D.frames / D.fps, LONG = LEN * D.turns;

  /* sizes in centimeters, as if hung: a film and its varnished still are the same size */
  var WK = { w: 64, h: 64 * 2 / 3, gap: 12 }, BIG = { w: 192, h: 128 }, LAT = { w: 330, h: 220 };
  var WALL = { h: 290, floor: 26, side: 44, mid: 60, eye: 150, gap: 10, walk: 40 };
  var GW = 4 * WK.w + 3 * WK.gap, GH = 4 * WK.h + 3 * WK.gap;
  var LY = WALL.h - 30 - LAT.h;                                   // the latent film hangs low and large
  function top(h) { return WALL.h - WALL.eye - h / 2; }           // the top of something centered at eye height

  /* chance: one order a model, for its films and its varnished stills alike */
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  var ORDER = D.models.map(function (name, m) {
    var a = [];
    for (var k = 1; k <= D.per; k++) a.push(m * D.per + k);
    return shuffle(a);
  });
  var COUNT = { film: D.models.length * D.per, print: D.models.length * D.per, condensed: D.models.length };
  var SLUG = { film: "better-", print: "varnished-", condensed: "condensed-" };

  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function at(e, x, y, w, h) {
    e.style.setProperty("--x", x.toFixed(2));
    e.style.setProperty("--y", y.toFixed(2));
    if (w != null) { e.style.setProperty("--iw", w.toFixed(2)); e.style.setProperty("--ih", h.toFixed(2)); }
    return e;
  }

  /* ---------- the stills and the films ---------- */
  var stills = { film: new Image(), print: new Image() };
  var film = null, live = false;
  var cells = [], longs = {};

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
    film = el("video", "room-film");
    ["muted", "loop", "playsinline"].forEach(function (k) { film.setAttribute(k, ""); });
    film.muted = true; film.loop = true; film.playsInline = true;
    film.preload = "auto";
    film.setAttribute("aria-hidden", "true");
    film.setAttribute("tabindex", "-1");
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
      m.src = M + src.still;
    } else {
      m = el("video");
      ["muted", "loop", "playsinline"].forEach(function (k) { m.setAttribute(k, ""); });
      m.muted = true; m.loop = true; m.playsInline = true;
      m.preload = "none";
      m.poster = M + src.poster;
      m.setAttribute("data-src", M + src.video);
      m.addEventListener("loadedmetadata", function () { sync(m, LONG); });
      m.addEventListener("seeked", learned);
    }
    m.setAttribute("aria-hidden", "true");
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
  window.setInterval(function () {
    if (document.hidden) return;
    if (film && !film.paused) sync(film, LEN);
    for (var k in longs) { var v = longs[k]; if (v.tagName === "VIDEO" && !v.paused) sync(v, LONG); }
  }, 250);

  /* ---------- only what is on screen plays ---------- */
  function wake() {
    if (calm) return;
    var shown = !document.hidden, any = false;
    for (var i = 0; i < cells.length; i++) if (cells[i].kind === "film" && cells[i].seen) { any = true; break; }
    if (any && shown) start(film, LEN); else if (!film.paused) film.pause();
    for (var k in longs) {
      var v = longs[k];
      if (v._seen && shown && v.isConnected) start(v, LONG); else if (!v.paused) v.pause();
    }
  }
  var io = "IntersectionObserver" in window ? new window.IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.target._cell) e.target._cell.seen = e.isIntersecting;
      else e.target._seen = e.isIntersecting;
    });
    wake();
  }, { rootMargin: "160px" }) : null;
  document.addEventListener("visibilitychange", wake);

  /* ---------- the walls ---------- */
  function work(kind, n, x, y, w, h) {
    var a = el("a", "room-work " + kind);
    a.href = D.series + "#" + (kind === "latent" ? "latent" : SLUG[kind] + n);
    a.setAttribute("aria-label", D.kinds[kind] + (kind === "latent" ? "" : ", " + n + " of " + COUNT[kind]));
    at(a, x, y, w, h);
    if (kind === "film" || kind === "print") {
      var cv = el("canvas");
      cv.setAttribute("aria-hidden", "true");
      a.appendChild(cv);
      var c = { el: a, cv: cv, kind: kind, n: n, seen: !io };
      a._cell = c;
      cells.push(c);
    } else a.appendChild(long(kind, n));
    return a;
  }
  function label(cls, text, x, y) {
    var p = el("p", "room-label " + cls);
    p.textContent = text;
    p.setAttribute("aria-hidden", "true");
    return at(p, x, y);
  }
  function person(x) {
    var f = el("div", "room-person");
    f.setAttribute("aria-hidden", "true");
    f.style.setProperty("--x", x);
    f.innerHTML = '<svg viewBox="0 0 46 172"><circle cx="23" cy="11" r="10"/><path d="M9 38c0-9 6-13 14-13s14 4 14 13l2 52h-5l-2-34-1 40 2 72h-9l-2-62-2 62h-9l2-72-1-40-2 34H7z"/></svg>';
    return f;
  }
  function wall(w, name, cls) {
    var s = el("section", "room-wall" + (cls ? " " + cls : ""));
    s.setAttribute("aria-label", name);
    s.style.setProperty("--w", w);
    s.style.setProperty("--h", WALL.h + WALL.floor);
    s.style.setProperty("--fh", WALL.floor);
    s._w = w;
    s.appendChild(el("div", "room-base"));
    s.appendChild(el("div", "room-floor"));
    return s;
  }
  function grid(s, kind, ids, x0) {
    var y0 = top(GH);
    ids.forEach(function (n, i) {
      s.appendChild(work(kind, n, x0 + (i % 4) * (WK.w + WK.gap), y0 + Math.floor(i / 4) * (WK.h + WK.gap), WK.w, WK.h));
    });
  }
  var UNDER = 4;                                    // a label sits this far below what it names

  var hang = location.hash === "#by-model" ? "model" : "kind", shape = null;
  function build() {
    if (io) io.disconnect();
    cells = [];
    var out = [], s, x;
    if (hang === "kind") {
      ["film", "print"].forEach(function (kind) {
        x = WALL.side;
        s = wall(0, D.kinds[kind]);
        s.appendChild(label("head hand", D.kinds[kind], WALL.side, 7));
        D.models.forEach(function (name, m) {
          grid(s, kind, ORDER[m], x);
          s.appendChild(label("under mono", name, x, top(GH) + GH + UNDER));
          x += GW + WALL.mid;
        });
        s._w = x - WALL.mid + WALL.side;
        s.appendChild(person(WALL.side + GW + 7));
        out.push(s);
      });
      x = WALL.side;
      s = wall(0, D.kinds.condensed + ", " + D.kinds.latent);
      s.appendChild(label("head hand", D.kinds.condensed, WALL.side, 7));
      D.models.forEach(function (name, m) {
        s.appendChild(work("condensed", m + 1, x, top(BIG.h), BIG.w, BIG.h));
        s.appendChild(label("under mono", name, x, top(BIG.h) + BIG.h + UNDER));
        x += BIG.w + WALL.mid;
      });
      s.appendChild(work("latent", 1, x + 20, LY, LAT.w, LAT.h));
      s.appendChild(label("under hand", D.kinds.latent, x + 20, LY + LAT.h + UNDER));
      s.appendChild(person(x - WALL.mid + 17));
      s._w = x + 20 + LAT.w + WALL.side;
      out.push(s);
      /* the three walls are built to one length, each hung in its middle */
      var widest = Math.max.apply(null, out.map(function (w) { return w._w; }));
      out.forEach(function (w) { w.style.setProperty("--dx", ((widest - w._w) / 2).toFixed(2)); w._w = widest; });
      shape = { w: widest, h: 3 * (WALL.h + WALL.floor) + 2 * WALL.gap };
    } else {
      D.models.forEach(function (name, m) {
        var x1 = WALL.side, x2 = x1 + GW + WALL.mid, x3 = x2 + BIG.w + WALL.mid;
        s = wall(x3 + GW + WALL.side, name);
        s.appendChild(label("head mono", name, WALL.side, 7));
        grid(s, "film", ORDER[m], x1);
        s.appendChild(label("under hand", D.kinds.film, x1, top(GH) + GH + UNDER));
        s.appendChild(work("condensed", m + 1, x2, top(BIG.h), BIG.w, BIG.h));
        s.appendChild(label("under hand", D.kinds.condensed, x2, top(BIG.h) + BIG.h + UNDER));
        grid(s, "print", ORDER[m], x3);
        s.appendChild(label("under hand", D.kinds.print, x3, top(GH) + GH + UNDER));
        s.appendChild(person(x2 + BIG.w + 7));
        out.push(s);
      });
      s = wall(2 * WALL.side + LAT.w + 20, D.kinds.latent, "side");
      s.appendChild(label("head hand", D.kinds.latent, WALL.side, 7));
      s.appendChild(work("latent", 1, WALL.side, LY, LAT.w, LAT.h));
      s.appendChild(person(WALL.side + LAT.w + 8));
      out.push(s);
      shape = { w: out[0]._w + 14 + s._w, h: 3 * (WALL.h + WALL.floor) + 2 * WALL.gap };
    }
    out.forEach(function (w) { w.style.setProperty("--w", w._w); });
    walls.innerHTML = "";
    out.forEach(function (w) { walls.appendChild(w); });
    walls.classList.toggle("cols2", hang === "model");
    if (window.writeHand) window.writeHand(walls);     // the labels in his hand, written fresh (hand.js)
    for (var k in longs) longs[k]._seen = false;
    fit();
    if (io) {
      cells.forEach(function (c) { io.observe(c.el); });
      for (k in longs) if (longs[k].isConnected) io.observe(longs[k]);
    }
    wake();
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-hang") === hang ? "true" : "false"); });
  }

  /* ---------- as large as the screen allows ---------- */
  var lastW = 0, lastH = 0;
  function fit() {
    var vw = view.clientWidth;
    var topY = view.getBoundingClientRect().top + (window.pageYOffset || 0);
    var room_h = Math.max(260, (window.innerHeight || 700) - topY - 18);
    var all = Math.min(vw / shape.w, room_h / shape.h);
    var walk = all * WK.w < 30;                       // the films would be too small to see: walk along the walls instead
    var s = walk ? Math.min(room_h / (WALL.h + WALL.floor), (vw - 24) / (LAT.w + 2 * WALL.side)) : all;
    room.classList.toggle("walk", walk);
    room.style.setProperty("--s", s.toFixed(4));
    lastW = vw; lastH = window.innerHeight;
    var d = Math.min(window.devicePixelRatio || 1, 2);
    var cw = Math.max(1, Math.round(WK.w * s * d)), ch = Math.max(1, Math.round(WK.h * s * d));
    for (var i = 0; i < cells.length; i++) {
      var cv = cells[i].cv;
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    }
    redraw();
  }
  var pending = 0;
  window.addEventListener("resize", function () {
    window.clearTimeout(pending);
    pending = window.setTimeout(function () {
      if (view.clientWidth !== lastW || Math.abs(window.innerHeight - lastH) > 60) fit();
    }, 120);
  });

  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      var to = b.getAttribute("data-hang");
      if (to === hang) return;
      hang = to;
      if (window.history && history.replaceState) history.replaceState(null, "", hang === "model" ? "#by-model" : location.pathname + location.search);
      view.scrollLeft = 0;
      build();
    });
  });
  room.classList.add("is-ready");
  build();
})();
