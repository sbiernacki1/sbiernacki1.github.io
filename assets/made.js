/* made.js
   A Better Version, how it was made (works/a-better-version/how-it-was-made/, built by tools/how_it_was_made.py).

   The first film and its count. The film is 296 frames at 24 a second. Counting from 1, frame n shows the
   whole image made in n + 1 steps, up to frame 149 (150 steps); after that, frame n shows 299 - n steps,
   down to 3. Each frame is the whole image made again at that step count.
   The count is always the count of the picture beside it: a picture and its count are set together, from
   one reading.
   - While the film plays, each frame is taken from the browser with its own time stamp, drawn, and counted
     from that stamp. The film's clock (currentTime) is often a frame off the picture on screen, so only a
     browser that can give nothing better is counted by it.
   - The slider holds the film on a step. Once the film has been playing and its stamps have proved true
     (twelve frames stamped exactly on the film's frame times, and never one between them), a hold goes to
     that frame of the film, reads the stamp of the frame that arrives, and draws it only if it is the frame
     asked for. Otherwise it shows that step's still, cut from the film (better-1-steps/): before the film
     has played, as with reduced motion or a phone that won't play until it is tapped; in a browser that
     doesn't stamp frames; or if the film comes to rest on another frame.
   - Play resumes from the step on screen. A tap on the film holds it, or plays it.
   With reduced motion, the films wait for a tap.

   The seal. A sentence typed in the box is hashed with SHA-256 here, in the page, at every keystroke, and
   its 64 characters fill the 64 places. Nothing typed is sent or stored, and the address never changes:
   this file asks only for the films and the stills, and the page's own rules (its Content-Security-Policy)
   refuse every way a script could send anything, and every file from another site.

   The long films (the three condensed films and the latent film) load and play only while they are on
   screen. They keep one clock, started by the first of them to play, so they stay in step. A short film
   in the notes follows the same rules (only while on screen, silent, looping, held or played by a tap,
   and waiting for a tap with reduced motion), on its own clock.

   The text excerpts. One whose lines are wider than its column scrolls sideways inside itself; while it
   does, it can be reached with Tab and scrolled with the arrow keys.

   A row of more than three pictures. On a phone it scrolls sideways, one picture at a time (site.css does
   that). While it does, it can be reached with Tab, and the Left and Right arrows, Home, and End move it
   by one picture or to an end; a picture's link reached with Tab is brought wholly into view. It never
   moves by itself.

   Nothing is stored and nothing is sent. */
(function () {
  "use strict";
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var watch = "IntersectionObserver" in window;

  function silent(cls) {                          // a film as the site shows them: silent, looping, in the page
    var v = document.createElement("video");
    v.muted = true; v.loop = true; v.playsInline = true;
    ["muted", "loop", "playsinline", "disablepictureinpicture"].forEach(function (a) { v.setAttribute(a, ""); });
    v.setAttribute("aria-hidden", "true");
    v.setAttribute("tabindex", "-1");
    if (cls) v.className = cls;
    return v;
  }
  function attempt(v, no) {                       // play, and say so if the browser won't
    var p;
    try { p = v.play(); } catch (x) { if (no) no(); return; }
    if (p && p.catch) p.catch(function () { if (no) no(); });
  }
  function focused(el) { try { return el.matches(":focus-visible"); } catch (x) { return false; } }

  /* ---------- the first film, its count, and the slider ---------- */
  (function () {
    var fig = document.querySelector(".made-film");
    if (!fig) return;
    var box = fig.querySelector(".frame"), canvas = fig.querySelector(".made-canvas");
    var count = fig.querySelector(".made-count"), range = fig.querySelector(".made-range"), play = fig.querySelector(".made-play");
    if (!box || !canvas || !canvas.getContext || !count || !range || !play) return;
    var FRAMES = 296, FPS = 24, TOP = 149;        // frame 149 shows 150 steps
    var PROOF = 12;                               // this many frames stamped exactly on the film's own frame times, and none between them, and the stamps are believed
    var g = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
    var SRC = fig.getAttribute("data-src"), STILLS = fig.getAttribute("data-steps");
    var UNIT = count.textContent.replace(/^\s*\d+/, "");   // " steps", as the page says it

    var video = null;
    var mode = "wait";                            // wait (nothing has played yet), play, or hold
    var shown = 1, from = "poster";               // the picture on screen: its frame of the film, and whether it is the poster, the film, or a still
    var rests = 0;                                // the frame the film itself rests on, when that is known
    var want = 0;                                 // the step the slider asks for, until that step is on screen
    var aim = 0, tries = 0, timer = 0;            // a hold on its way to a frame of the film
    var loading = 0, next = 0;                    // a still on its way, and the one to fetch after it
    var stamps = typeof window.VideoFrame === "function", proof = 0, doubt = false, misses = 0, live = false;
    var onscreen = !watch, begun = false, last = -1, ticking = false;

    function steps(n) { return n <= TOP ? n + 1 : FRAMES + 3 - n; }

    /* a picture has just been drawn: say which it is, in the same moment */
    function say(n, source) {
      shown = n; from = source;
      if (source === "film") rests = n;
      var s = steps(n), t = s + UNIT;
      if (count.textContent !== t) count.textContent = t;
      if (!want || want === s) {
        want = 0;
        if (+range.value !== s) range.value = s;
        if (range.getAttribute("aria-valuetext") !== t) range.setAttribute("aria-valuetext", t);
      }
    }

    /* the frame the film has up: its number, by its own stamp where the browser gives one (ok), and the frame itself */
    function take(meta) {
      var f = { n: 0, vf: null, ok: false }, t;
      if (stamps && video.readyState >= 2) {
        try {
          f.vf = new window.VideoFrame(video);
          misses = 0;
          t = f.vf.timestamp * FPS / 1e6;
          if (Math.abs(t - Math.round(t)) < 0.02) { f.n = Math.round(t) + 1; f.ok = true; proof++; }
          else { doubt = true; stamps = false; }  // a stamp that falls between frames is a clock's reading, not a frame's own time: no more are asked for
        } catch (x) { f.vf = null; if (++misses > 3) stamps = false; }
      }
      if (!f.ok) {
        t = (meta && typeof meta.mediaTime === "number" ? meta.mediaTime : video.currentTime) * FPS;
        f.n = (Math.abs(t - Math.round(t)) < 0.02 ? Math.round(t) : Math.floor(t)) + 1;
      }
      f.n = ((f.n - 1) % FRAMES + FRAMES) % FRAMES + 1;
      return f;
    }
    function drop(f) { if (f.vf) { try { f.vf.close(); } catch (x) {} f.vf = null; } }
    function paint(f) {
      var ok = true;
      try { g.drawImage(f.vf || video, 0, 0, W, H); } catch (x) { ok = false; }
      drop(f);
      if (ok && canvas.hidden) canvas.hidden = false;
      return ok;
    }
    function sure() { return stamps && !doubt && proof >= PROOF; }

    /* the film has put up a frame */
    function frame(meta) {
      if (aim) { land(); return; }                // a hold is waiting for its own frame
      if (mode === "wait") return;
      var f = take(meta);
      /* held on a still, or on the way to one: the film's late frames don't take its place */
      if (mode === "hold" && (want || loading || from === "still" || !f.ok)) { drop(f); return; }
      if (paint(f)) { say(f.n, "film"); if (mode === "play" && sure()) live = true; }
    }
    function pump() {
      if (video.requestVideoFrameCallback) { video.requestVideoFrameCallback(function (now, meta) { frame(meta); pump(); }); return; }
      if (ticking) return;
      ticking = true;
      (function tick() {
        if (video.readyState >= 2 && !video.seeking && video.currentTime !== last) { last = video.currentTime; frame(null); }
        window.requestAnimationFrame(tick);
      })();
    }
    function film() {
      if (video) return video;
      video = silent("made-src");
      video.preload = "auto";
      video.addEventListener("seeked", function () { if (aim) land(); });
      video.src = SRC;
      box.appendChild(video);
      pump();
      return video;
    }

    /* ---------- holding ---------- */
    /* a still, cut from the film: certain by its name */
    function still(s) {
      if (loading) { next = s; return; }
      loading = s;
      var im = new window.Image();
      function done(ok) {
        var mine = loading, then = next;
        loading = 0; next = 0;
        if (mode !== "hold") return;
        if (ok) {
          try { g.drawImage(im, 0, 0, W, H); if (canvas.hidden) canvas.hidden = false; say(mine - 1, "still"); } catch (x) { ok = false; }
        }
        if (then && then !== steps(shown)) { still(then); return; }
        if (want && want !== steps(shown)) {
          if (ok) find(); else { want = 0; say(shown, from); }   // it can't be had: the slider goes back to what is on screen
        }
      }
      im.decoding = "async";
      im.onload = function () {
        if (im.decode) im.decode().then(function () { done(true); }, function () { done(true); });
        else done(true);
      };
      im.onerror = function () { done(false); };
      im.src = STILLS + ("00" + s).slice(-3) + ".jpg";
    }
    /* a frame of the film itself: aimed at the middle of its time, and drawn only if its stamp says it is the one */
    function seek(s) {
      if (aim) return;                            // one at a time; land() looks at the slider again
      aim = s - 1; tries = 0; rests = 0;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        if (!aim) return;
        var was = aim + 1;
        aim = 0;
        if (mode === "hold") still(want || was);
      }, 1500);
      try { video.currentTime = (aim - 0.5) / FPS; } catch (x) { aim = 0; window.clearTimeout(timer); still(s); }
    }
    function land() {
      if (!aim) return;
      if (mode !== "hold") { aim = 0; window.clearTimeout(timer); return; }
      if (video.seeking) return;                  // not there yet: "seeked" calls again
      var f = take(null), s = aim + 1;
      if (f.ok && f.n === aim) {
        aim = 0; window.clearTimeout(timer); rests = f.n;
        if (paint(f)) say(f.n, "film");             // drawn even if the slider has moved on, so the picture follows a drag
        if (want) find();
        return;
      }
      drop(f);
      if (++tries < 10) { window.requestAnimationFrame(land); return; }   // the frame may not be up yet: look again
      aim = 0; window.clearTimeout(timer);
      still(want || s);                           // the film came to rest somewhere else: the step's still is certain
    }
    function find() {                             // bring the step the slider asks for to the screen
      if (!want || mode !== "hold") return;
      if (loading) { next = want; return; }
      if (aim) return;
      /* already on screen, as a still, or as a frame the film can vouch for */
      if (steps(shown) === want && (from !== "film" || (live && sure()))) { say(shown, from); return; }
      if (live && sure()) seek(want); else still(want);
    }
    function hold(s) {                            // s: the slider's step, or 0 to hold what is on screen
      var was = mode;
      mode = "hold";
      if (video && !video.paused) video.pause();
      play.hidden = false;
      play.setAttribute("aria-pressed", "false");
      if (!s) {
        /* where the film can't vouch for the frame it stopped on, the step's still can */
        if (was === "play" && from === "film" && !(live && sure())) { want = steps(shown); still(want); }
        return;
      }
      want = s;
      range.setAttribute("aria-valuetext", s + UNIT);
      find();
    }

    /* ---------- playing ---------- */
    function go() {
      var v = film(), n = shown, t = (n - 0.5) / FPS;
      mode = "play"; want = 0; aim = 0; next = 0;
      window.clearTimeout(timer);
      /* someone who pressed Play from the keyboard keeps it under their fingers, pressed, until they move on */
      if (document.activeElement === play && focused(play)) play.setAttribute("aria-pressed", "true");
      else play.hidden = true;
      if ((from !== "film" || rests !== n) && !(n === 1 && v.currentTime < 0.5 / FPS)) {   // the picture isn't where the film rests: the film starts from the picture
        if (v.readyState >= 1) { try { v.currentTime = t; } catch (x) {} }
        else if (n > 1) v.addEventListener("loadedmetadata", function at() {
          v.removeEventListener("loadedmetadata", at);
          if (mode === "play") { try { v.currentTime = t; } catch (x) {} }
        });
      }
      rests = 0;
      attempt(v, function () { if (mode === "play") hold(0); });
    }
    function wake() {                             // it plays only while it is on screen
      var showing = onscreen && !document.hidden;
      if (mode === "wait" && !calm && !begun && showing) { begun = true; go(); return; }
      if (mode !== "play" || !video) return;
      if (showing) { if (video.paused) attempt(video); }
      else if (!video.paused) video.pause();
    }

    box.addEventListener("click", function () { if (mode === "play") hold(0); else go(); });
    play.addEventListener("click", function () { if (mode === "play") hold(0); else go(); });
    play.addEventListener("blur", function () { if (mode === "play") play.hidden = true; });
    /* taking hold of the slider holds the film: a press with a mouse anywhere on it, a finger on its knob
       (a finger elsewhere on it may only be passing, on its way down the page) */
    function onKnob(e) {
      var r = range.getBoundingClientRect(), cs = window.getComputedStyle(range);
      var k = parseFloat(cs.getPropertyValue("--grab")) || parseFloat(cs.getPropertyValue("--knob")) || 16;
      var x = r.left + k / 2 + (+range.value - +range.min) / (+range.max - +range.min) * (r.width - k);
      return Math.abs(e.clientX - x) <= Math.max(24, k / 2);
    }
    range.addEventListener("pointerdown", function (e) {
      if (mode === "play" && (e.pointerType === "mouse" || onKnob(e))) hold(0);
    });
    range.addEventListener("input", function () { hold(+range.value); });
    if (watch) new window.IntersectionObserver(function (es) { onscreen = es[es.length - 1].isIntersecting; wake(); }).observe(box);
    document.addEventListener("visibilitychange", wake);
    if (calm) { play.hidden = false; play.setAttribute("aria-pressed", "false"); }
    wake();
  })();

  /* ---------- the seal: SHA-256 of what is typed, worked out here ---------- */
  function utf8(s) {
    if (window.TextEncoder) return new window.TextEncoder().encode(s);
    var out = [], i, c, d;
    for (i = 0; i < s.length; i++) {
      c = s.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length && (d = s.charCodeAt(i + 1)) >= 0xdc00 && d <= 0xdfff) {
        c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00);
        i++;
      } else if (c >= 0xd800 && c <= 0xdfff) c = 0xfffd;       // half of a pair on its own, as TextEncoder writes it
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }
  function sha256(bytes) {                        // bytes in, 64 lowercase hex characters out (FIPS 180-4)
    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = bytes.length, blocks = ((l + 8) >> 6) + 1, m = [], w = [], i, j, a, b, c, d, e, f, gg, hh, x, y, t1, t2;
    for (i = 0; i < blocks * 16; i++) m[i] = 0;
    for (i = 0; i < l; i++) m[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
    m[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
    m[blocks * 16 - 2] = Math.floor(l / 0x20000000);          // the length in bits: its high word,
    m[blocks * 16 - 1] = (l << 3) | 0;                         // and its low word
    for (i = 0; i < blocks; i++) {
      for (j = 0; j < 16; j++) w[j] = m[i * 16 + j] | 0;
      for (j = 16; j < 64; j++) {
        x = w[j - 15]; y = w[j - 2];
        w[j] = (w[j - 16] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + w[j - 7] +
                (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0;
      }
      a = h[0]; b = h[1]; c = h[2]; d = h[3]; e = h[4]; f = h[5]; gg = h[6]; hh = h[7];
      for (j = 0; j < 64; j++) {
        t1 = (hh + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & gg)) + K[j] + w[j]) | 0;
        t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = gg; gg = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
      h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + gg) | 0; h[7] = (h[7] + hh) | 0;
    }
    for (x = "", i = 0; i < 8; i++) x += ("0000000" + (h[i] >>> 0).toString(16)).slice(-8);
    return x;
  }
  (function () {
    var box = document.getElementById("made-say"), grid = document.querySelector(".made-places"), read = document.querySelector(".made-hash");
    if (!box || !grid) return;
    var places = grid.children;
    function fill() {
      var text = box.value, hex = text === "" ? "" : sha256(utf8(text)), i, c;   // an empty box leaves the places empty
      for (i = 0; i < places.length; i++) {
        c = hex.charAt(i);
        if (places[i].textContent !== c) places[i].textContent = c;
      }
      if (read && read.textContent !== hex) read.textContent = hex;
    }
    box.addEventListener("input", fill);
    window.addEventListener("pageshow", fill);    // if the browser brings back what was typed, the places say its hash
    fill();
  })();

  /* ---------- the long films: only while on screen, and in step; a short film in the notes: only while on screen ---------- */
  (function () {
    var figs = document.querySelectorAll(".made-long, .made-clip");
    if (!figs.length) return;
    var LONG = 64 * 296 / 24;                     // 64 turns, each as long as one of the 48 films
    var t0 = null, all = [], i;
    function clock() { return ((window.performance.now() - t0) / 1000) % LONG; }
    function sync(v) {
      if (v._own || t0 === null || v.readyState < 1 || v.seeking) return;   // a short film keeps its own time
      var at = clock(), off = v.currentTime - at;
      off = ((off + LONG / 2) % LONG + LONG) % LONG - LONG / 2;   // how far ahead of the clock it is, the short way round
      if (Math.abs(off) > 0.3) {
        /* far off: jump, aimed ahead by as long as this film's last jump took */
        v.playbackRate = 1;
        v._jump = window.performance.now();
        try { v.currentTime = (at + (v._lead || 0.15)) % LONG; } catch (x) {}
      } else if (Math.abs(off) < 0.02) {
        if (v.playbackRate !== 1) v.playbackRate = 1;
      } else {
        /* close: brought to the clock gently, a little slower or faster for a moment */
        v.playbackRate = off > 0 ? (off > 0.1 ? 0.92 : 0.97) : (off < -0.1 ? 1.08 : 1.03);
      }
    }
    function start(v) {
      if (!v.getAttribute("src")) v.src = v._src;
      sync(v);
      if (v.paused) attempt(v, function () { v._off = true; });   // it won't play here until it is tapped
    }
    function wake() {
      for (var k = 0; k < all.length; k++) {
        var v = all[k];
        if (v._seen && !v._off && !document.hidden) start(v);
        else if (!v.paused) v.pause();
      }
    }
    var io = watch ? new window.IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.target._film) e.target._film._seen = e.isIntersecting; });
      wake();
    }) : null;
    function add(fig) {
      var box = fig.querySelector(".frame"), v = silent("");
      if (!box) return;
      v.preload = "none";
      v._src = fig.getAttribute("data-src");
      v._off = calm;                              // with reduced motion, it waits for a tap
      v._seen = !io;
      v._own = fig.classList.contains("made-clip");
      v.addEventListener("playing", function () { if (!v._own && t0 === null) t0 = window.performance.now() - v.currentTime * 1000; });
      v.addEventListener("loadedmetadata", function () { if (!v.paused) sync(v); });
      v.addEventListener("seeked", function () {
        if (v._jump) { v._lead = Math.min(3, Math.max(0.05, (window.performance.now() - v._jump) / 1000 + 0.05)); v._jump = 0; }
      });
      box.appendChild(v);
      box.addEventListener("click", function () { v._off = !v.paused; v._seen = true; wake(); });
      box._film = v;
      all.push(v);
      if (io) io.observe(box);
    }
    for (i = 0; i < figs.length; i++) add(figs[i]);
    window.setInterval(function () {
      if (document.hidden) return;
      for (var k = 0; k < all.length; k++) if (!all[k].paused) sync(all[k]);
    }, 250);
    document.addEventListener("visibilitychange", wake);
    wake();
  })();

  /* ---------- the text excerpts: one that scrolls sideways can be reached and scrolled from the keyboard ---------- */
  (function () {
    var pres = document.querySelectorAll("pre.made-text");
    if (!pres.length) return;
    function fit() {
      for (var k = 0; k < pres.length; k++) {
        if (pres[k].scrollWidth > pres[k].clientWidth + 1) pres[k].setAttribute("tabindex", "0");
        else pres[k].removeAttribute("tabindex");
      }
    }
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("load", fit);
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(fit);   // the lines' widths are the font's
  })();

  /* ---------- a row of more than three pictures: while it scrolls sideways, the keyboard moves it a picture at a time ---------- */
  (function () {
    var rows = document.querySelectorAll(".made-reel");
    if (!rows.length) return;
    function scrolls(row) { return row.scrollWidth > row.clientWidth + 1; }
    function fit() {
      for (var k = 0; k < rows.length; k++) {
        var cap = rows[k].parentNode.querySelector("figcaption.made-cap");
        if (scrolls(rows[k])) {                        // a stop for Tab, named by its caption
          rows[k].setAttribute("tabindex", "0");
          rows[k].setAttribute("role", "group");
          if (cap && cap.id) rows[k].setAttribute("aria-labelledby", cap.id);
        } else {
          rows[k].removeAttribute("tabindex");
          rows[k].removeAttribute("role");
          rows[k].removeAttribute("aria-labelledby");
        }
      }
    }
    function at(row) {                                 // the picture now at the row's start, or the last one at its end
      var kids = row.children, x = row.scrollLeft, best = 0, near = Infinity;
      if (x >= row.scrollWidth - row.clientWidth - 2) return kids.length - 1;
      for (var k = 0; k < kids.length; k++) {
        var d = Math.abs(kids[k].offsetLeft - kids[0].offsetLeft - x);
        if (d < near) { near = d; best = k; }
      }
      return best;
    }
    function go(row, to) {
      var kids = row.children;
      to = Math.max(0, Math.min(kids.length - 1, to));
      var left = kids[to].offsetLeft - kids[0].offsetLeft;
      if (row.scrollTo) row.scrollTo({ left: left, behavior: calm ? "auto" : "smooth" });
      else row.scrollLeft = left;
    }
    function key(e) {
      var row = e.currentTarget, to;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !scrolls(row)) return;
      if (e.key === "ArrowRight") to = at(row) + 1;
      else if (e.key === "ArrowLeft") to = at(row) - 1;
      else if (e.key === "Home") to = 0;
      else if (e.key === "End") to = row.children.length - 1;
      else return;
      e.preventDefault();
      go(row, to);
    }
    // a picture's link reached with Tab comes wholly into view (a click or a tap on a link is left alone: it opens the file)
    var tabbing = false;
    document.addEventListener("keydown", function (e) { if (e.key === "Tab") tabbing = true; }, true);
    document.addEventListener("pointerdown", function () { tabbing = false; }, true);
    function reached(e) {
      var row = e.currentTarget, kids = row.children;
      if (!tabbing || e.target === row || !scrolls(row)) return;
      for (var k = 0; k < kids.length; k++) {
        if (!kids[k].contains(e.target)) continue;
        var r = row.getBoundingClientRect(), b = kids[k].getBoundingClientRect();
        if (b.left < r.left - 1 || b.right > r.right + 1) go(row, k);
        return;
      }
    }
    for (var k = 0; k < rows.length; k++) {
      rows[k].addEventListener("keydown", key);
      rows[k].addEventListener("focusin", reached);
    }
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("load", fit);
  })();
})();
