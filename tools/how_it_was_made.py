# -*- coding: utf-8 -*-
"""Builds works/a-better-version/how-it-was-made/index.html:  python3 tools/how_it_was_made.py [--stills]

How A Better Version was made, shown with the work's own files: documentation, not a work. A regular page
of the site (its header, type, and width, and the series page's share card), with no footer, so that it
ends on the series' last line, alone.

Its words are the room's wall texts, read from the room page's data as they stand (entry, film, print,
condensed, latent, end), so the two can't say different things; tools/check.py says so if the room's words
change and this page hasn't been built again. The other words are the labels below, the series page's own
credit line and descriptions (read from the series page), and the notes and numbers.

Notes and numbers are pasted into the two text files beside this one, then this is run again:
  tools/how_it_was_made_notes.txt     one note a line, starting with its date
  tools/how_it_was_made_numbers.txt   one a line: a number, then what it counts
A section whose file holds nothing is left out of the page. Each file says how to write its lines.

--stills cuts the first film's frames on the way up, 2 steps to 150, from the film in this repository
(assets/works/a-better-version/better-1-1152.mp4) into better-1-steps/002.jpg to 150.jpg: JPEG at quality 90,
progressive, no metadata, like the site's other stills. The page shows one while the film is held and can't
give the frame itself (see assets/made.js). Needs ffmpeg and Pillow."""
import html
import json
import os
import re
import subprocess
import sys
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERE = os.path.dirname(os.path.abspath(__file__))
SERIES = "works/a-better-version/index.html"
ROOM = "works/a-better-version/room/index.html"
OUT = "works/a-better-version/how-it-was-made/index.html"
UP = "../../../"
A = "assets/works/a-better-version/"

TITLE = "A Better Version, how it was made, by Stephen Biernacki"
HEADING = "A Better Version, how it was made"       # for screen readers and the page's outline; not printed
DESC = "How the 100 works of A Better Version were made."
SEAL = "I hashed the prompt into 64 characters and call it the seal."   # the condensed text's first sentence
# the labels: every word on the page that isn't a wall text, the credit line, a note, or a number
STEPS = "{n} steps"
PLAY = "Play"
SLIDER = "Steps"                                    # the slider's label, for screen readers
TOP, VARNISHED = "150 steps", "Varnished"
SEED = "Seed 812732919"
ASK = "Type a sentence."
FN = ("SHA-256", ", the function I used. Nothing you type leaves this page.")
NOTES, NUMBERS = "Notes", "Numbers"
MODELS = ["first model", "second model", "third model"]   # the condensed films, told apart for screen readers only

FILM = {"w": 1152, "h": 768, "frames": 296, "fps": 24}
# Nothing on this page may send anything anywhere: the browser itself refuses (connect-src 'none'), and
# every file comes from this site.
CSP = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; "
       "media-src 'self'; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'")


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as fh:
        return fh.read()


def esc(s):
    return html.escape(s, quote=False)


def att(s):
    return html.escape(s, quote=True)


# ---------- what the other pages say ----------
def room_texts():
    data = json.loads(re.search(r'<script type="application/json" class="room-data">(.*?)</script>', read(ROOM), re.S).group(1))
    t = data["texts"]
    assert set(t) == {"entry", "film", "print", "condensed", "latent", "end"}, sorted(t)
    assert t["entry"].startswith("A Better Version "), "the entry text no longer opens with the series' name, which is the link back"
    assert t["condensed"].startswith(SEAL + " "), "the condensed text no longer opens with the seal's sentence"
    assert not t["end"].rstrip().endswith("."), "the end text has gained a period"
    assert (data["frames"], data["fps"]) == (FILM["frames"], FILM["fps"])
    return t


def series():
    src = read(SERIES)
    head = src.split("</head>", 1)[0]
    header = re.search(r'<a class="skip".*?</header>', src, re.S).group(0)
    credit = re.search(r'<div class="record"><p>(.*?)</p></div>', src, re.S).group(1)
    items = json.loads(re.search(r'<script type="application/json" class="series-data">(.*?)</script>', src, re.S).group(1))
    alt = {}
    for d in items:
        alt.setdefault(d["kind"], d["alt"])
    card_alt = html.unescape(re.search(r'<meta property="og:image:alt" content="([^"]*)">', head).group(1))
    v = re.search(r'assets/site\.css\?v=(\d+)"', head).group(1)
    return head, header, credit, alt, card_alt, v


# ---------- notes and numbers, as pasted ----------
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
MON = {m.lower(): i + 1 for i, m in enumerate(MONTHS)}
MON.update({m: i + 1 for i, m in enumerate(["january", "february", "march", "april", "may", "june", "july", "august",
                                            "september", "october", "november", "december"])})
MON["sept"] = 9
SEP = r"\s*(?:[:–—|-]|\t)?\s*"          # what may stand between a date and its note
MNAME = r"([A-Za-z]{3,9})\.?"


def pasted(name):
    path = os.path.join(HERE, name)
    if not os.path.isfile(path):
        return []
    with open(path, encoding="utf-8") as fh:
        return [ln.strip() for ln in fh.read().replace("﻿", "").split("\n") if ln.strip() and not ln.lstrip().startswith("#")]


def month(word):
    m = MON.get(word.lower())
    if not m:
        raise ValueError(word)
    return m


def note(line, year):
    """one pasted line -> (year, month, day or 0, text); a line that is only a year sets the year for the lines after it"""
    for pat, how in (
        (r"(\d{4})-(\d{1,2})-(\d{1,2})" + SEP + r"(.+)", lambda g: (int(g[0]), int(g[1]), int(g[2]), g[3])),
        (r"(\d{4})-(\d{1,2})" + SEP + r"(.+)", lambda g: (int(g[0]), int(g[1]), 0, g[2])),
        (r"(\d{1,2})/(\d{1,2})/(\d{4})" + SEP + r"(.+)", lambda g: (int(g[2]), int(g[0]), int(g[1]), g[3])),
        (MNAME + r"\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})" + SEP + r"(.+)", lambda g: (int(g[2]), month(g[0]), int(g[1]), g[3])),
        (r"(\d{1,2})(?:st|nd|rd|th)?\s+" + MNAME + r",?\s+(\d{4})" + SEP + r"(.+)", lambda g: (int(g[2]), month(g[1]), int(g[0]), g[3])),
        (MNAME + r",?\s+(\d{4})" + SEP + r"(.+)", lambda g: (int(g[1]), month(g[0]), 0, g[2])),
        (MNAME + r"\s+(\d{1,2})(?:st|nd|rd|th)?" + SEP + r"(.+)", lambda g: (year, month(g[0]), int(g[1]), g[2])),
        (r"(\d{1,2})/(\d{1,2})" + SEP + r"(.+)", lambda g: (year, int(g[0]), int(g[1]), g[2])),
    ):
        m = re.fullmatch(pat, line)
        if not m:
            continue
        try:
            y, mo, d, text = how(m.groups())
            if y is None:
                continue
            date(y, mo, d or 1)
        except ValueError:
            continue
        return y, mo, d, text.strip()
    return None


def notes():
    out, year = [], None
    for line in pasted("how_it_was_made_notes.txt"):
        if re.fullmatch(r"\d{4}:?", line):
            year = int(line.rstrip(":"))
            continue
        got = note(line, year)
        if not got:
            sys.exit(f"Notes: this line doesn't start with a date I can read:\n  {line}")
        out.append(got)
    order = sorted(range(len(out)), key=lambda i: (out[i][0], out[i][1], out[i][2] or 0, i))   # oldest first; same day, as pasted
    return [out[i] for i in order]


def numbers():
    out = []
    for line in pasted("how_it_was_made_numbers.txt"):
        m = re.fullmatch(r"(.+?)(?:\t+|\s{2,}|\s*\|\s*)(.+)", line) or re.fullmatch(r"(\S+)\s+(.+)", line)
        if not m:
            sys.exit(f"Numbers: this line isn't a number and then what it counts:\n  {line}")
        out.append((m.group(1).strip(), m.group(2).strip()))
    return out


def notes_html(ns):
    if not ns:
        return ""
    years = []
    for y, mo, d, text in ns:
        if not years or years[-1][0] != y:
            years.append((y, []))
        when = MONTHS[mo - 1] + (f" {d}" if d else "")
        stamp = f"{y}-{mo:02d}" + (f"-{d:02d}" if d else "")
        years[-1][1].append(f'<li><time class="made-date" datetime="{stamp}">{when}</time><span class="hand made-note">{esc(text)}</span></li>')
    body = "".join(f'<div class="made-year"><h3 class="made-y">{y}</h3><ul class="made-list">{"".join(ls)}</ul></div>' for y, ls in years)
    return (f'<section class="made-part made-notes" aria-labelledby="made-notes"><h2 class="made-h" id="made-notes">{NOTES}</h2>'
            f'{body}</section>\n')


def numbers_html(ns):
    if not ns:
        return ""
    rows = "".join(f'<li><span class="hand made-num">{esc(n)}</span><span class="made-what">{esc(w)}</span></li>' for n, w in ns)
    return (f'<section class="made-part made-numbers" aria-labelledby="made-numbers"><h2 class="made-h" id="made-numbers">{NUMBERS}</h2>'
            f'<ul class="made-nums">{rows}</ul></section>\n')


# ---------- the page ----------
def build():
    T = room_texts()
    head, header, credit, alt, card_alt, v = series()

    head = head.replace('"../../', '"' + UP)
    series_desc = re.search(r'<meta name="description" content="([^"]*)">', head).group(1)
    assert head.count(series_desc) == 2
    head = head.replace(series_desc, att(DESC))
    head = head.replace("<title>A Better Version by Stephen Biernacki</title>", f"<title>{esc(TITLE)}</title>")
    head = head.replace('content="A Better Version by Stephen Biernacki"', f'content="{att(TITLE)}"')
    head = head.replace('<meta name="viewport"', f'<meta http-equiv="Content-Security-Policy" content="{CSP}">\n<meta name="viewport"', 1)
    assert head.count(esc(TITLE)) == 2 and head.count(att(DESC)) == 2 and "assets/share/a-better-version.jpg" in head and CSP in head, head
    header = header.replace('"../../', '"' + UP)
    assert header.count(UP) == 4, header

    def films(d):                                    # a film that loads and plays only while it is on screen (made.js)
        name, video, poster, w, h = d
        fallback = (f'<noscript><video aria-label="{att(name)}" controls="" height="{h}" loop="" muted="" playsinline="" preload="none" '
                    f'poster="{UP}{poster}" width="{w}"><source src="{UP}{video}" type="video/mp4"/></video></noscript>')
        return (f'<figure class="made-long" data-src="{UP}{video}"><div class="frame">'
                f'<img src="{UP}{poster}" width="{w}" height="{h}" alt="{att(name)}" loading="lazy" decoding="async">{fallback}</div></figure>')

    lead = T["entry"][len("A Better Version"):]
    rest = T["condensed"][len(SEAL) + 1:]
    kind, _, says = alt["condensed"].partition(". ")
    assert kind == "A Condensed Version of" and says, alt["condensed"]
    trio = "".join(films((f"{kind}, {MODELS[n - 1]}. {says}", f"{A}condensed-{n}-1152.mp4", f"{A}condensed-{n}-poster.jpg", 1152, 768))
                   for n in (1, 2, 3))
    latent = films((alt["latent"], f"{A}latent-1536.mp4", f"{A}latent.png", 1536, 1024))
    fw, fh = FILM["w"], FILM["h"]
    places = "<span></span>" * 64
    first = (f'<noscript><video aria-label="{att(alt["better"])}" autoplay="" height="{fh}" loop="" muted="" playsinline="" '
             f'poster="{UP}{A}better-1-poster.jpg" width="{fw}"><source src="{UP}{A}better-1-1152.mp4" type="video/mp4"/></video></noscript>')
    start = STEPS.format(n=2)

    main = (
        '<main id="main" class="made">\n'
        f'<h1 class="vh">{esc(HEADING)}</h1>\n'
        # 1. the opening: the entry text, whose first words are the way back to the series page
        f'<p class="hand made-lead" data-text="entry"><a href="../">A Better Version</a>{esc(lead)}</p>\n'
        # 2. steps: the first film, its count, and the slider that holds it on a step
        '<section class="made-part">'
        f'<div class="prose hand"><p data-text="film">{esc(T["film"])}</p></div>'
        f'<figure class="made-film made-stage" data-src="{UP}{A}better-1-1152.mp4" data-steps="{UP}{A}better-1-steps/">'
        f'<div class="frame"><img class="made-poster" src="{UP}{A}better-1-poster.jpg" width="{fw}" height="{fh}" alt="{att(alt["better"])}" decoding="async">'
        f'<canvas class="made-canvas" width="{fw}" height="{fh}" aria-hidden="true" hidden></canvas>{first}</div>'
        f'<div class="made-ctl"><p class="made-line"><span class="made-count">{start}</span>'
        f'<button type="button" class="act made-play" hidden>{PLAY}</button></p>'
        f'<label class="vh" for="made-step">{SLIDER}</label>'
        f'<input class="made-range" id="made-step" type="range" min="2" max="150" step="1" value="2" aria-valuetext="{start}"></div>'
        '</figure></section>\n'
        # 3. varnish: the film's 150-step frame beside its varnished version
        '<section class="made-part">'
        f'<div class="prose hand"><p data-text="print">{esc(T["print"])}</p></div>'
        '<div class="made-pair made-stage">'
        f'<figure class="made-fig"><div class="frame"><img src="{UP}{A}better-1-800.jpg" width="800" height="533" alt="{att(card_alt)}" loading="lazy" decoding="async"></div>'
        f'<figcaption>{TOP}</figcaption></figure>'
        f'<figure class="made-fig"><div class="frame"><img src="{UP}{A}varnished-1-800.jpg" width="800" height="533" alt="{att(alt["varnished"])}" loading="lazy" decoding="async"></div>'
        f'<figcaption>{VARNISHED}</figcaption></figure>'
        f'</div><p class="made-seed">{SEED}</p></section>\n'
        # 4. the seal: a sentence in, 64 characters out, worked out in the browser
        '<section class="made-part">'
        f'<div class="prose hand"><p data-text="condensed">{esc(SEAL)}</p></div>'
        '<div class="made-try">'
        f'<label class="made-ask" for="made-say">{ASK}</label>'
        '<input class="made-say" id="made-say" type="text" autocomplete="off" spellcheck="false" enterkeyhint="done" '
        'aria-describedby="made-fn" data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false">'
        f'<div class="made-places" aria-hidden="true" translate="no">{places}</div>'
        '<p class="vh made-hash" translate="no"></p>'
        f'<p class="made-fn" id="made-fn"><span class="made-nb">{FN[0]}</span>{FN[1]}</p>'
        '</div></section>\n'
        # 5. condensed: the three films, in step
        '<section class="made-part">'
        f'<div class="prose hand"><p data-text="condensed">{esc(rest)}</p></div>'
        f'<div class="made-trio">{trio}</div></section>\n'
        # 6. latent
        '<section class="made-part">'
        f'<div class="prose hand"><p data-text="latent">{esc(T["latent"])}</p></div>'
        f'<div class="made-stage">{latent}</div></section>\n'
        # 7 and 8. notes and numbers, once they are pasted
        + notes_html(notes()) + numbers_html(numbers()) +
        # 9. the series page's credit line, and 10. the end text, alone, last
        f'<div class="record made-credit"><p>{credit}</p></div>\n'
        f'<p class="hand made-end" data-text="end">{esc(T["end"])}</p>\n'
        '</main>\n'
    )
    page = (head + "</head>\n<body>\n<div class=\"root\">\n" + header + "\n" + main + "</div>\n"
            f'<script src="{UP}assets/hand.js?v={v}"></script>\n<script src="{UP}assets/made.js?v={v}"></script>\n</body>\n</html>\n')
    os.makedirs(os.path.dirname(os.path.join(ROOT, OUT)), exist_ok=True)
    with open(os.path.join(ROOT, OUT), "w", encoding="utf-8") as fh:
        fh.write(page)
    print(f"{OUT}: {len(page)} bytes, ?v={v}, notes {'in' if notes() else 'left out'}, numbers {'in' if numbers() else 'left out'}")


# ---------- the stills ----------
def stills():
    from PIL import Image
    w, h = FILM["w"], FILM["h"]
    out = os.path.join(ROOT, A, "better-1-steps")
    os.makedirs(out, exist_ok=True)
    # the film is BT.709, limited range; the stills are what a browser shows for each frame, in sRGB
    cmd = ["ffmpeg", "-v", "error", "-i", os.path.join(ROOT, A, "better-1-1152.mp4"), "-vf",
           "scale=in_color_matrix=bt709:in_range=limited:out_range=full:flags=accurate_rnd+full_chroma_int+full_chroma_inp,format=rgb24",
           "-frames:v", "149", "-f", "rawvideo", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    total = 0
    for frame in range(1, 150):                      # frame n shows n + 1 steps
        raw = p.stdout.read(w * h * 3)
        assert len(raw) == w * h * 3, f"the film gave out at frame {frame}"
        path = os.path.join(out, f"{frame + 1:03d}.jpg")
        Image.frombytes("RGB", (w, h), raw).save(path, "JPEG", quality=90, optimize=True, progressive=True)
        total += os.path.getsize(path)
    p.stdout.close()
    p.wait()
    print(f"{A}better-1-steps/: 149 stills, 002.jpg to 150.jpg, {total / 1e6:.1f} MB")


if __name__ == "__main__":
    if "--stills" in sys.argv[1:]:
        stills()
    build()
