/* mint.js
   UNBECOMING's mint, on its page. Under "View on Transient Labs" is a line, "Mint one of the rest". In the page
   it is a link to the mint on Transient's site, and without JavaScript it stays one. Here it becomes a button
   that opens the same mint in place: Transient's own box, from their released files
   (assets/transient-1.15.3/), in the site's type and colors (mint.css).
   Nothing of theirs is loaded, and nothing new is asked of anyone, until a visitor opens it, or arrives at
   /works/unbecoming/#mint. From then on the box is Transient's code: it reads the count and the price from the
   Base network, and it remembers in the visitor's own browser which wallet was used. While it is open, "26 of
   51 minted" above it says what the contract says. If the box can't load, its place says so, with the link.
   README, The mint on UNBECOMING, has the rest. */
(function () {
  var box = document.getElementById("mint"), link = document.querySelector("a.mint-line");
  if (!box || !link || !window.MutationObserver) return;
  var root = document.documentElement, head = document.head;
  var from = box.getAttribute("data-from"), say = box.querySelector(".mint-say");
  var HERE = "stephenbiernacki.com/works/unbecoming/#mint";
  var asked = false, styled = false, late = 0;

  /* the line, as a button */
  var line = document.createElement("button");
  line.type = "button";
  line.className = "act";
  line.textContent = link.textContent;
  line.setAttribute("aria-controls", "mint");
  line.setAttribute("aria-expanded", "false");
  line.addEventListener("click", function () { show(box.hidden); });
  link.parentNode.replaceChild(line, link);

  /* what stands in the box's place until it is ready, or if it never is */
  var wait = document.createElement("p");
  wait.className = "mint-wait";
  wait.setAttribute("role", "status");
  box.appendChild(wait);

  function show(on) {
    box.hidden = !on;
    line.setAttribute("aria-expanded", on ? "true" : "false");
    if (on && !asked) load();
  }

  function load() {
    asked = true;
    wait.textContent = "Loading…";
    window.tlConfig = {
      mode: root.style.colorScheme === "dark" ? "dark" : "light",
      testnet: false,
      appName: "Stephen Biernacki"
    };
    var css = document.createElement("link"), js = document.createElement("script");
    css.rel = "stylesheet";
    css.href = from + "index.css";
    css.onload = function () { styled = true; look(); };
    js.type = "module";
    js.src = from + "index.js";
    css.onerror = js.onerror = stuck;
    head.appendChild(css);
    head.appendChild(js);
    new MutationObserver(look).observe(box, { childList: true, subtree: true, characterData: true });
    late = setTimeout(stuck, 20000);
  }

  function stuck() {
    if (box.classList.contains("is-ready")) return;
    clearTimeout(late);
    box.classList.add("is-stuck");
    wait.textContent = "The mint can’t load here right now. It’s also ";
    var a = document.createElement("a");
    a.href = link.href;
    a.rel = "noopener";
    a.textContent = "on Transient Labs";
    wait.appendChild(a);
    wait.appendChild(document.createTextNode("."));
  }

  /* once the box has its numbers: show it, and say the same count above it */
  function look() {
    if (!styled || !box.querySelector(".tl-mint-root")) return;
    if (!box.classList.contains("is-ready")) {
      clearTimeout(late);
      box.classList.add("is-ready");
    }
    var n = box.querySelector(".tl-mint-supply"), m = n && /(\d+)\/(\d+)/.exec(n.textContent);
    if (!m) return;
    say.hidden = +m[1] >= +m[2];
    var spec = document.querySelectorAll(".spec li");
    for (var i = 0; i < spec.length; i++) {
      if (/^\d+ of \d+ minted$/.test(spec[i].textContent)) {
        var now = m[1] + " of " + m[2] + " minted";
        if (spec[i].textContent !== now) spec[i].textContent = now;
      }
    }
  }

  /* On a phone, MetaMask in the wallet list would open its app on nothing, because the site has no WalletConnect
     ID. This opens the page inside MetaMask instead, where it connects as it does on a computer. Without the
     app, MetaMask's own page offers it (docs.metamask.io, Use deeplinks). */
  var phone = /iPhone|iPad|iPod|Android/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (phone) document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("a, button");
    if (!el || window.ethereum || !el.closest('[role="dialog"]') || !/^MetaMask/.test(el.textContent)) return;
    var to = "https://link.metamask.io/dapp/" + HERE;
    if (el.tagName === "A") el.href = to;
    else { e.preventDefault(); e.stopImmediatePropagation(); location.href = to; }
  }, true);

  /* arriving at #mint: open it, and bring it into view once the page above it has settled */
  function arrive() {
    if (location.hash !== "#mint") return;
    show(true);
    line.scrollIntoView({ block: "start" });
  }
  window.addEventListener("hashchange", arrive);
  if (location.hash === "#mint") {
    show(true);
    if (document.readyState === "complete") arrive();
    else window.addEventListener("load", function () { setTimeout(arrive, 0); });
  }
})();
