# -*- coding: utf-8 -*-
"""Builds works/a-better-version/how-it-was-made/index.html:  python3 tools/how_it_was_made.py

How A Better Version was made, as dated notes, each with the files it has to show: documentation, not a work.
A regular page of the site (its header, type, and width, and the series page's share card), with no footer,
so that it ends on the series' last line, alone.

Top to bottom: the room's entry text, less its first sentence; its film text and the first film, with its count and slider; the
notes, oldest first (NOTES, below: every line and caption is there, as Stephen drafted or rewrote it); the
series page's credit line; and the room's end text. Four things the first version showed in parts of their
own now sit in the notes where they belong: the seal box, the 150-step frame beside its varnished version,
the three condensed films, and the latent film. The room's words that went with them are their captions,
word for word, read from the room page's data each time this runs; tools/check.py (Made) says so if the
room's words change and this page hasn't been built again.

  python3 tools/how_it_was_made.py                 build the page
  python3 tools/how_it_was_made.py --files DIR     first take the notes' files from DIR: each picture goes to
                                                   assets/works/a-better-version/made/ as it is (the full size
                                                   a visitor opens), with web sizes beside it (JPEG, quality 90,
                                                   progressive, no metadata, as the site makes its stills), a
                                                   film and its poster go there as they are too, and each text
                                                   excerpt goes to tools/how_it_was_made/, byte for byte
  python3 tools/how_it_was_made.py --stills        cut the first film's 149 stills again from the film here
  python3 tools/how_it_was_made.py --report        print the page's words in order, and each picture's files

Needs Pillow; --stills needs ffmpeg."""
import html
import json
import os
import re
import shutil
import struct
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERE = os.path.dirname(os.path.abspath(__file__))
SERIES = "works/a-better-version/index.html"
ROOM = "works/a-better-version/room/index.html"
OUT = "works/a-better-version/how-it-was-made/index.html"
UP = "../../../"
A = "assets/works/a-better-version/"
PICS = A + "made/"                                  # the notes' pictures
TEXTS = os.path.join(HERE, "how_it_was_made")       # the notes' text excerpts, as attached

TITLE = "A Better Version, how it was made, by Stephen Biernacki"
HEADING = "How it was made"                        # the page's title, in the hand, under the way back to the series page
DESC = "How the 100 works of A Better Version were made."
SEAL = "I hashed the prompt into 64 characters and call it the seal."   # the condensed text's first sentence
# the labels of the page's working parts
STEPS = "{n} steps"
PLAY = "Play"
SLIDER = "Steps"                                    # the slider's label, for screen readers
TOP, VARNISHED = "150 steps", "Varnished"
SEED = "Seed 812732919"
ASK = "Type a sentence."
FN = ("SHA-256", ", the function I used. Nothing you type leaves this page.")
MODELS = ["first model", "second model", "third model"]   # the condensed films, told apart for screen readers only

FILM = {"w": 1152, "h": 768, "frames": 296, "fps": 24}
# Nothing on this page may send anything anywhere: the browser itself refuses (connect-src 'none'), and
# every file comes from this site.
CSP = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; "
       "media-src 'self'; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'")


# ---------- the notes ----------
# Every line and caption on the page is here, together, as a draft for Stephen to rewrite.
# An entry is (its date, its line, what it shows). Take out an entry, or one thing from what it shows, and
# nothing else needs touching. What an entry shows is, in order, any of:
#   image(file, caption)                    one picture, as wide as the column, linked to its full-size file
#                                           (edge=False: no hairline round it, for one whose ground is the page's own;
#                                           hard=True: shown as itself, never resampled, its edges hard at any size)
#   row([(file, label, alt), ...], caption) pictures side by side on a wide screen. On a phone two or three sit one
#                                           above the other; more than three do not stack: the row scrolls sideways,
#                                           one picture at a time, with the edge of the next one showing
#   strip(file, caption, alt)               a picture of one pixel per image, shown as itself, as wide as the column,
#                                           every pixel a hard-edged block: one pixel tall, it is stretched to a band;
#                                           taller, it keeps its proportions. Where it is clear, the page shows through
#   film(file, poster, caption)             a short film, in the first film's frame: it loads and plays only while it
#                                           is on screen, silent and looping, and waits for a tap with reduced motion
#   text(file, caption)                     a text excerpt, every character as in the file (wraps=True lets it wrap)
#   SEAL_BOX, PAIR, CONDENSED, LATENT       the four parts the page already had, as built
# In lines, captions, labels, and alt text, straight quotes and apostrophes are set as the page sets them
# (curly), and `backticks` mark a file's name, set in the monospace. In lines and captions a time stays on
# one line with its am or pm (9:58 pm), and so does a length in minutes and seconds (13 min 9 s). Text
# excerpts are never touched.
# Alt text says what a picture is in its caption's words; a lone picture's alt is its caption.
def image(file, caption, keep=0, edge=True, hard=False): return ("image", file, caption, -1 if hard else keep, edge, hard)
def row(pictures, caption, edge=True): return ("row", pictures, caption, edge)   # edge=False: no hairline round them
def strip(file, caption, alt=None): return ("strip", file, caption, alt or caption)
def film(file, poster, caption): return ("film", file, poster, caption)
def text(file, caption, wraps=False): return ("text", file, caption, wraps)
SEAL_BOX, PAIR, CONDENSED, LATENT = ("seal",), ("pair",), ("condensed",), ("latent",)

NOTES = [
    ("Jul 23, 2025", "The oldest file in the folder is from this night, 9:58 pm.", [
        text("text-9-days-with-a-file.txt", "Every day from that night to the mint: 502. An x is a day with a file dated in the folder: 92."),
    ]),
    ("Aug 17, 2025", "The last of the 369 images the models were trained on is from this morning, 8:42 am. Then no file for 257 days.", []),
    ("May 2, 2026", "29 images for a fourth model. Then no file for 78 days.", []),
    ("Jul 20, 2026", "The oldest renders in the folder are from this evening, 5:35 pm: 32 of them.", []),
    ("Aug 25 to Oct 19, 2026", "While it ran, the Mac saved an image about every 70 minutes, at every hour of the day.", []),
    ("Oct 19, 2026", "1,105 images from four models, all rendered on my Mac. Decided to make no more.", [
        strip("the-1105-one-pixel-each-65x17.png", "The 1,105, each shrunk to one pixel, in the order of their file dates. None of these images are in the work."),
    ]),
    ("Oct 24", "Every work becomes a film: one seed, made again at every step count.", [
        image("first-film-all-149-images.jpg", "The first film's 149 images, from 2 steps to 150.", keep=1600, edge=False),
    ]),
    ("Oct 24", "Stopped upscaling. 824 images had been upscaled to 6144 \u00d7 4096. None of those files are in the work.", []),
    ("Oct 25", "179 of the 1,105 were still standing.", [
        strip("the-179-still-standing-one-pixel-each-65x17.png", "The same picture, with the 179 still standing.",
              "The 1,105, each shrunk to one pixel, with the 179 still standing"),
    ]),
    ("Oct 25", "Three ideas for one more work: the prompt's hash as the image, step zero, nothing at all.", [
        row([("oct-25-the-seal-as-the-image-example-seal.png", "", "A draft from that day: the prompt's hash as the image, drawn with an example hash"),
             ("oct-25-step-zero-stand-in-noise.png", "", "A draft from that day: step zero, from stand-in noise"),
             ("oct-25-nothing-at-all.png", "", "A draft from that day: nothing at all")],
            "Drafts from that day. The first is drawn with an example hash, the second from stand-in noise.", edge=False),
    ]),
    ("Oct 28", "The rented H100 made different images from the same seeds and settings. I went with them and let go of the ones I'd chosen on the Mac.", [
        row([("one-seed-on-the-mac-seed-3345648654.jpg", "My Mac", "Seed 3345648654 on my Mac"),
             ("one-seed-on-the-h100-seed-3345648654.jpg", "The rented H100", "Seed 3345648654 on the rented H100")],
            "Seed 3345648654, with the same settings on both machines. The H100's is in the work."),
    ]),
    ("Oct 31", "Decided on one more work, made from the seal.", [SEAL_BOX]),
    ("Nov 1 to 2", "Eight varnished versions of each of the 179.", [
        text("text-1-varnish-log-first-film.txt", "`log.csv`: the eight rows for the first film, of 3,336."),
        image("picking-page-eight-versions-of-the-first-film.jpg",
              "The page I picked on, at the first film: eight versions around its 150-step frame. I picked the fifth.", keep=1600),
        PAIR,
    ]),
    ("Nov 11", "Dropped the fourth model. It never fit the other three.", []),
    ("Nov 11", "Decided to add three condensed works, one per model. The first idea was a blend.", [
        row([("blend-4-nov-11.jpg", "4 images", "A blend of 4 images from one model"),
             ("composite-1-sixteen-blended-nov-11.jpg", "16 images", "A blend of 16 images from one model"),
             ("blend-64-nov-11.jpg", "all 64", "A blend of all 64 from one model"),
             ("blend-156-nov-11.jpg", "all 156, three models", "A blend of all 156, three models")],
            "Blends from that day. The first three are from one model."),
    ]),
    ("Nov 12", "Went back on the October 19 decision. The rented H100 rendered 500 new seeds per model overnight, at 20 steps each. 234 went forward.", []),
    ("Nov 13", "A second rented H100 reproduced the first one's image to within 3 levels in 255.", []),
    ("Nov 18", "Renamed the varnished works A Daydream Version of. Changed it back the next evening.", []),
    ("Nov 18 to 20", "One rented H100 rendered 2,980 images for 20 films in a single run of about 45 hours.", [
        text("text-2-ladder-script-lines-19-23-and-47-53.txt", "From the script that rendered them, lines 19 to 23 and 47 to 53."),
        image("the-2980-images-as-one-picture-nov-21.jpg", "The next day: the 2,980 images of those 20 films, averaged into one."),
    ]),
    ("Nov 19", "Two of the new films didn't open on static. The rest did.", [
        text("text-3-plan-sentence-nov-19.txt", "From the plan. A ladder is one film's images.", wraps=True),
    ]),
    ("Nov 20", "Rendered step 1 again for five works. It came back different every time.", [
        row([("first-film-step-1-nov-18-0910pm.jpg", "", "Step 1 of the first film, Nov 18 at 9:10 pm"),
             ("first-film-step-1-again-nov-20-1119am.jpg", "", "Step 1 of the first film, Nov 20 at 11:19 am"),
             ("first-film-step-1-again-nov-20-1130am.jpg", "", "Step 1 of the first film, Nov 20 at 11:30 am")],
            "Step 1 of the first film, three times: Nov 18 at 9:10 pm, then Nov 20 at 11:19 am and 11:30 am."),
    ]),
    ("Nov 21", "The films start at step 2.", [
        text("text-4-films-script-lines-38-41.txt", "`Films \u2014 ffmpeg.py`, lines 38 to 41."),
    ]),
    ("Nov 21", "Tried making each film and its varnished version one work. Kept them apart. I couldn't bring myself to destroy the films' purity.", []),
    ("Nov 22", "Sketched eighteen other forms for the latent work in one afternoon.", [
        image("sixty-four-layers-nov-22.png", "Sixty-four layers: the seal's colors in order, each as wide as its color is common in the training images.", edge=False, hard=True),
    ]),
    ("Nov 22", "The latent work becomes a film: one color for each of the seal's 64 characters, each held for the length of one film.", [
        strip("training-images-one-pixel-each-369x1.png", "The images the models were trained on, each shrunk to one pixel: 369 pixels."),
        LATENT,
    ]),
    ("Nov 22", "Couldn't cut. Went back through the ones I'd dropped, and the list grew.", []),
    ("Nov 22 to 26", "Ranked them two at a time instead: 91 works, 931 choices. 193 pairs came up again. I chose the same work 84 times.", [
        image("ranking-page-one-of-the-931-choices.jpg",
              "The ranking page, set to one of the 931 choices: Nov 22, 10:23 am. I kept the pair on the right in 3 seconds.", keep=1600),
        text("text-5-ranking-save-lines.txt", "From the first model's save: 138 of the 931 choices, and the record of the choice above."),
    ]),
    ("Nov 24", "Tried adding their light, squeezing them into strata, and letting the seal pick. The seal gave 16 per model a reason.", [
        row([("composite-2-all-of-their-light-added-nov-24.jpg", "", "A sketch from one model's sixteen: all of their light added"),
             ("composite-3-squeezed-into-strata-nov-24.jpg", "", "A sketch from one model's sixteen: each squeezed to a sixteenth of its height"),
             ("composite-4-the-seal-picks-stand-in-seal-nov-24.jpg", "", "A sketch from one model's sixteen: 16 by 4 places picked by a stand-in seal")],
            "Three sketches from that day, each from one model's sixteen: all of their light added, each squeezed to a sixteenth of its height, and 16 by 4 places picked by a stand-in seal."),
    ]),
    ("Nov 25", "Hung all of it on a wall, to scale, three ways: by model, in pairs, by kind of work.", [
        image("wall-page-hung-by-kind-of-work.jpg", "The wall page, set to hang by kind of work, with the sets as they were locked on Dec 5.", keep=1600),
    ]),
    ("Nov 28", "Gave the order inside each sixteen to a rule: the most variety between neighbors. Two million starts found an order. A proof went through every order and found none better.", [
        text("text-10-order-rule-lines-8-21.txt", "`Order rule.py`, lines 8 to 21."),
    ]),
    ("Nov 29", "The condensed works became films.", [CONDENSED]),
    ("Dec 5", "All 48 locked. The varnished works are plain stills. I had built versions that changed with the hour. None of them are in the work.", [
        text("text-8-token-prototype-lines-36-43.txt", "`Varnished token prototype (Nov 20, faster jolts).html`, lines 36 to 43."),
        film("varnished-token-prototype-nov-20-on-the-first-film-1152.mp4", "varnished-token-prototype-nov-20-on-the-first-film-poster.jpg",
             "The prototype running on the first film: noon to the middle of the night two hours at a time, one jolt, and back to noon."),
        image("jolt-lab-nov-20-on-the-first-film.jpg", "The page where I tried how long a jolt should last and how often it should come.", keep=1600),
    ]),
    ("Dec 6", "Minted all 100 at 12:50 pm. The four kinds came out in reverse order. I left it.", [
        text("text-6-token-ids-on-chain.txt", "`Token IDs on chain (Dec 6).csv`"),
    ]),
    ("Dec 9", "Announced.", []),
    ("Dec 16", "The working folder, as it stands.", [
        text("text-7-working-folder-listing.txt", "Files in each numbered folder."),
    ]),
]


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as fh:
        return fh.read()


def esc(s):
    return html.escape(s, quote=False)


def att(s):
    return html.escape(s, quote=True)


def curly(s):
    """straight quotes and apostrophes, set as the page sets them"""
    s = re.sub(r'(^|[\s(\[\u2014-])"', "\\1\u201c", s)          # a double quote that opens
    s = s.replace('"', "\u201d")                                  # any other closes
    s = re.sub(r"(^|[\s(\[\u2014-])'(?=\w)", "\\1\u2018", s)     # a single quote that opens a word
    return s.replace("'", "\u2019")                               # any other is an apostrophe, or closes


TOGETHER = re.compile(r"\b\d{1,2}:\d{2} [ap]m\b|\b\d+ min \d+ s\b")


def together(markup):
    """a time stays on one line with its am or pm (9:58 pm), and so does a length in minutes and seconds (13 min 9 s);
    the words themselves are not changed, so what is read, copied, or compared is the same"""
    return TOGETHER.sub(lambda m: f'<span class="made-nb">{m.group(0)}</span>', markup)


def words(s, plain=False):
    """a line, caption, or label as HTML: curly marks, and `a file's name` in the monospace (plain: as text, for alt)"""
    parts = re.split(r"`([^`]*)`", s)
    if plain:
        return "".join(p if i % 2 else curly(p) for i, p in enumerate(parts))
    return "".join(f"<code>{esc(p)}</code>" if i % 2 else together(esc(curly(p))) for i, p in enumerate(parts))


# ---------- what the other pages say ----------
def room_texts():
    data = json.loads(re.search(r'<script type="application/json" class="room-data">(.*?)</script>', read(ROOM), re.S).group(1))
    t = data["texts"]
    assert set(t) == {"entry", "film", "print", "condensed", "latent", "end"}, sorted(t)
    # the first sentence says what A Better Version is; here the link and the title above it have said that already
    first, t["entry"] = t["entry"].split(". ", 1)
    assert first.startswith("A Better Version is "), "the entry text no longer opens by saying what the series is: look at what this page cuts"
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
    v = re.search(r'assets/site\.css\?v=(\d+)"', head).group(1)
    return head, header, credit, alt, v



# ---------- the notes' files ----------
def size(path):
    from PIL import Image
    with Image.open(os.path.join(ROOT, path)) as im:
        return im.size


def webs(file, keep=0):
    """a picture's files on the site: [(path, width, height)], smallest first, the full-size file last"""
    stem, ext = os.path.splitext(file)
    full = PICS + file
    w, h = size(full)
    out = []
    for n in (800, 1600):
        if n < w and n >= keep:
            path = f"{PICS}{stem}-{n}.jpg"
            if os.path.isfile(os.path.join(ROOT, path)):
                out.append((path,) + size(path))
    return out + [(full, w, h)]


def excerpt(file):
    with open(os.path.join(TEXTS, file), encoding="utf-8", newline="") as fh:
        return fh.read()


def pictures():
    """every picture the notes name, in order, with how much of its width must be kept"""
    out = []
    for _, _, shows in NOTES:
        for x in shows:
            if x[0] == "image":
                out.append((x[1], x[3]))             # -1: shown as itself, no other sizes
            elif x[0] == "row":
                out += [(f, 0) for f, _, _ in x[1]]
            elif x[0] == "strip":
                out.append((x[1], -1))               # shown as itself: no other sizes
            elif x[0] == "film":
                out.append((x[2], -1))               # a film's poster, as it is
    return out


def reels():
    """every film the notes name"""
    return [x[1] for _, _, shows in NOTES for x in shows if x[0] == "film"]


def metadata(path):
    """what a picture carries besides its picture: nothing, if this returns an empty list"""
    with open(path, "rb") as fh:
        b = fh.read()
    found = []
    if b[:8] == b"\x89PNG\r\n\x1a\n":
        i = 8
        while i + 8 <= len(b):
            n, t = struct.unpack(">I4s", b[i:i + 8])
            if t in (b"tEXt", b"zTXt", b"iTXt", b"eXIf", b"iCCP", b"tIME"):
                found.append(t.decode())
            if t == b"IEND":
                break
            i += 12 + n
    elif b[:2] == b"\xff\xd8":
        names = {0xE1: "EXIF or XMP (APP1)", 0xE2: "a color profile (APP2)", 0xEB: "a content-credential block (APP11)",
                 0xEC: "APP12", 0xED: "IPTC (APP13)", 0xEE: "Adobe (APP14)", 0xFE: "a comment"}
        i = 2
        while i + 4 <= len(b) and b[i] == 0xFF and b[i + 1] not in (0xD9, 0xDA):
            n = struct.unpack(">H", b[i + 2:i + 4])[0]
            m = b[i + 1]
            if m in names or (0xE1 <= m <= 0xEF):
                found.append(names.get(m, f"APP{m - 0xE0}"))
            i += 2 + n
    else:
        found.append("not a JPEG or a PNG")
    return found


def files(src):
    """take the notes' files from a folder: pictures as they are, web sizes made beside them, text excerpts byte for byte"""
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    os.makedirs(os.path.join(ROOT, PICS), exist_ok=True)
    os.makedirs(TEXTS, exist_ok=True)
    missing = []
    for file, keep in pictures():
        a, b = os.path.join(src, file), os.path.join(ROOT, PICS, file)
        if not os.path.isfile(a):
            missing.append(file)
            continue
        shutil.copyfile(a, b)
        stem = os.path.splitext(file)[0]
        with Image.open(b) as im:
            w, h = im.size
            made = []
            for n in (800, 1600):
                path = os.path.join(ROOT, PICS, f"{stem}-{n}.jpg")
                if keep >= 0 and n < w and n >= keep:
                    small = im.convert("RGB").resize((n, max(1, round(h * n / w))), Image.LANCZOS)
                    small.save(path, "JPEG", quality=90, optimize=True, progressive=True)
                    made.append(n)
                elif os.path.isfile(path):
                    os.remove(path)
        carried = {p: metadata(os.path.join(ROOT, p)) for p, _, _ in (webs(file, max(keep, 0)) if keep >= 0 else [(PICS + file, w, h)])}
        bad = {p: m for p, m in carried.items() if m}
        print(f"  {file}: {w} x {h}, {os.path.getsize(b):,} bytes; web sizes {made or 'none'}; metadata: {bad or 'none'}")
    for file in reels():
        a = os.path.join(src, file)
        if not os.path.isfile(a):
            missing.append(file)
            continue
        shutil.copyfile(a, os.path.join(ROOT, PICS, file))
        print(f"  {file}: {os.path.getsize(a):,} bytes, as it is")
    for _, _, shows in NOTES:
        for x in shows:
            if x[0] == "text":
                a = os.path.join(src, x[1])
                if not os.path.isfile(a):
                    missing.append(x[1])
                    continue
                shutil.copyfile(a, os.path.join(TEXTS, x[1]))
                print(f"  {x[1]}: {os.path.getsize(a):,} bytes, as it is")
    if missing:
        sys.exit("Not in that folder:\n  " + "\n  ".join(missing))


# ---------- the page ----------
def picture(file, alt, keep=0, slot="(min-width: 60rem) 860px, 94vw", edge=True, hard=False):
    ws = webs(file, max(keep, 0)) if keep >= 0 else webs(file, 10 ** 6)
    full, fw, fh = ws[-1]
    shown = ws[0]                                    # the smallest stands in where a browser can't choose
    offer = ws[:-1] + ([ws[-1]] if fw <= 2000 else [])   # a browser may choose among the web sizes, and the full size if it is no bigger than a screen wants
    if len(offer) > 1:
        pick = f' srcset="{", ".join(f"{UP}{p} {w}w" for p, w, _ in offer)}" sizes="{slot}"'
    else:
        pick = ""
    return (f'<a class="made-pic{"" if edge else " made-bare"}{" made-hard" if hard else ""}" href="{UP}{full}"><img src="{UP}{shown[0]}"{pick} width="{shown[1]}" height="{shown[2]}" '
            f'alt="{att(words(alt, plain=True))}" loading="lazy" decoding="async"></a>')


def build():
    T = room_texts()
    head, header, credit, alt, v = series()

    head = head.replace('"../../', '"' + UP)
    series_desc = re.search(r'<meta name="description" content="([^"]*)">', head).group(1)
    assert head.count(series_desc) == 2
    head = head.replace(series_desc, att(DESC))
    head = head.replace("<title>A Better Version by Stephen Biernacki</title>", f"<title>{esc(TITLE)}</title>")
    head = head.replace('content="A Better Version by Stephen Biernacki"', f'content="{att(TITLE)}"')
    head = head.replace('<meta name="viewport"', f'<meta http-equiv="Content-Security-Policy" content="{CSP}">\n<meta name="viewport"', 1)
    assert head.count(esc(TITLE)) == 2 and head.count(att(DESC)) == 2 and "assets/share/a-better-version.jpg" in head and CSP in head, head
    header = header.replace('"../../', '"' + UP)
    assert header.count(UP) == 3, header

    def films(d, cls="made-long"):                   # a film that loads and plays only while it is on screen (made.js):
        name, video, poster, w, h = d                # made-long, one of the long films, in step; made-clip, a short one on its own clock
        fallback = (f'<noscript><video aria-label="{att(name)}" controls="" height="{h}" loop="" muted="" playsinline="" preload="none" '
                    f'poster="{UP}{poster}" width="{w}"><source src="{UP}{video}" type="video/mp4"/></video></noscript>')
        return (f'<figure class="{cls}" data-src="{UP}{video}"><div class="frame">'
                f'<img src="{UP}{poster}" width="{w}" height="{h}" alt="{att(name)}" loading="lazy" decoding="async">{fallback}</div></figure>')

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

    # the four parts the page already had, as built; the room's words that went with three of them are their captions
    built = {
        "seal": ('<div class="made-show">'
                 f'<div class="prose hand"><p data-text="condensed">{esc(SEAL)}</p></div>'
                 '<div class="made-try">'
                 f'<label class="made-ask" for="made-say">{ASK}</label>'
                 '<input class="made-say" id="made-say" type="text" autocomplete="off" spellcheck="false" enterkeyhint="done" '
                 'aria-describedby="made-fn" data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false">'
                 f'<div class="made-places" aria-hidden="true" translate="no">{places}</div>'
                 '<p class="vh made-hash" translate="no"></p>'
                 f'<p class="made-fn" id="made-fn"><span class="made-nb">{FN[0]}</span>{FN[1]}</p>'
                 '</div></div>'),
        "pair": ('<figure class="made-show">'
                 '<div class="made-pair made-stage">'
                 f'<figure class="made-fig"><div class="frame"><img src="{UP}{A}better-1-800.jpg" width="800" height="533" alt="A Better Version of. The first film’s 150-step frame." loading="lazy" decoding="async"></div>'
                 f'<figcaption>{TOP}</figcaption></figure>'
                 f'<figure class="made-fig"><div class="frame"><img src="{UP}{A}varnished-1-800.jpg" width="800" height="533" alt="{att(alt["varnished"])}" loading="lazy" decoding="async"></div>'
                 f'<figcaption>{VARNISHED}</figcaption></figure>'
                 f'</div><p class="made-seed">{SEED}</p>'
                 f'<figcaption class="made-cap" data-text="print">{together(esc(T["print"]))}</figcaption></figure>'),
        "condensed": (f'<figure class="made-show made-wide"><div class="made-trio">{trio}</div>'
                      f'<figcaption class="made-cap" data-text="condensed">{together(esc(rest))}</figcaption></figure>'),
        "latent": (f'<figure class="made-show"><div class="made-stage">{latent}</div>'
                   f'<figcaption class="made-cap" data-text="latent">{together(esc(T["latent"]))}</figcaption></figure>'),
    }
    used = set()
    long_rows = []                                   # rows of more than three, counted for their captions' ids

    def show(x):
        kind = x[0]
        if kind in built:
            assert kind not in used, f"{kind} is shown twice"
            used.add(kind)
            return built[kind]
        if kind == "image":
            _, file, cap, keep, edge, hard = x
            return f'<figure class="made-show">{picture(file, cap, keep, edge=edge, hard=hard)}<figcaption class="made-cap">{words(cap)}</figcaption></figure>'
        if kind == "row":
            _, pics, cap, edge = x
            n = len(pics)
            if n > 3:                                # it does not stack on a phone: it scrolls sideways, a picture at a time (site.css, made.js)
                long_rows.append(n)
                slot = f"(min-width: 60rem) {(860 - 12 * (n - 1)) // n}px, (min-width: 48rem) {94 // n}vw, 81vw"
                kind_of, cap_id = "made-row made-reel", f' id="made-reel-{len(long_rows)}"'
            else:
                slot = {2: "(min-width: 60rem) 424px, (min-width: 48rem) 47vw, 94vw", 3: "(min-width: 60rem) 279px, (min-width: 48rem) 31vw, 94vw"}[n]
                kind_of, cap_id = f"made-row made-row-{n}", ""
            cells = "".join(f'<figure class="made-fig">{picture(f, a, 0, slot, edge=edge)}' + (f"<figcaption>{words(label)}</figcaption>" if label else "") + "</figure>"
                            for f, label, a in pics)
            return f'<figure class="made-show"><div class="{kind_of}">{cells}</div><figcaption class="made-cap"{cap_id}>{words(cap)}</figcaption></figure>'
        if kind == "film":
            _, file, poster, cap = x
            assert os.path.isfile(os.path.join(ROOT, PICS, file)), f"{file} is not in {PICS}"
            w, h = size(PICS + poster)
            clip = films((words(cap, plain=True), PICS + file, PICS + poster, w, h), "made-clip")
            return f'<figure class="made-show"><div class="made-stage">{clip}</div><figcaption class="made-cap">{words(cap)}</figcaption></figure>'
        if kind == "strip":
            _, file, cap, alt = x
            w, h = size(PICS + file)
            return (f'<figure class="made-show"><img class="made-strip{" made-grid" if h > 1 else ""}" src="{UP}{PICS}{file}" width="{w}" height="{h}" alt="{att(words(alt, plain=True))}" loading="lazy" decoding="async">'
                    f'<figcaption class="made-cap">{words(cap)}</figcaption></figure>')
        if kind == "text":
            _, file, cap, wraps = x
            body = esc(excerpt(file))
            if body.startswith("\n"):
                body = "\n" + body                   # a browser drops one line break right after <pre>: give it one to drop
            return (f'<figure class="made-show"><pre class="made-text{" made-wraps" if wraps else ""}" data-file="{att(file)}">{body}</pre>'
                    f'<figcaption class="made-cap">{words(cap)}</figcaption></figure>')
        raise ValueError(kind)

    notes = "".join(f'<li class="made-note"><p class="made-when">{esc(when)}</p><p class="hand made-what">{words(line)}</p>{"".join(show(x) for x in shows)}</li>\n'
                    for when, line, shows in NOTES)

    main = (
        '<main id="main" class="made">\n'
        # the way back to the series page, in the small text the dates use, and the page's title in the hand
        '<p class="made-up"><a href="../">A Better Version</a></p>\n'
        f'<h1 class="hand work-title made-title">{esc(HEADING)}</h1>\n'
        # the opening: the room's entry text from its second sentence on, as plain words
        f'<p class="hand made-lead" data-text="entry">{esc(T["entry"])}</p>\n'
        # the room's film text, and the first film, its count, and the slider that holds it on a step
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
        # the notes, oldest first
        f'<ol class="made-notes">\n{notes}</ol>\n'
        # the series page's credit line, the room's end text, the last line of text, and the two ways on, as the series page has them
        f'<div class="record made-credit"><p>{credit}</p></div>\n'
        f'<p class="hand made-end" data-text="end">{esc(T["end"])}</p>\n'
        '<p class="made-out"><a href="../room/">See all 100 works as an exhibition</a><a href="../">Back to A Better Version</a></p>\n'
        '</main>\n'
    )
    page = (head + "</head>\n<body>\n<div class=\"root\">\n" + header + "\n" + main + "</div>\n"
            f'<script src="{UP}assets/hand.js?v={v}"></script>\n<script src="{UP}assets/made.js?v={v}"></script>\n</body>\n</html>\n')
    os.makedirs(os.path.dirname(os.path.join(ROOT, OUT)), exist_ok=True)
    with open(os.path.join(ROOT, OUT), "w", encoding="utf-8") as fh:
        fh.write(page)
    left = sorted(set(built) - used)
    print(f"{OUT}: {len(page.encode('utf-8')):,} bytes, ?v={v}, {len(NOTES)} notes" + (f"; not shown: {', '.join(left)}" if left else ""))


def report():
    """the page's words, in order, and each picture's files: for Stephen"""
    T = room_texts()
    _, _, credit, alt, _ = series()
    out = [T["entry"], "", T["film"], "[the first film: 2 steps ... 150 steps, Play]", ""]
    for when, line, shows in NOTES:
        out += [when, words(line, plain=True)]
        for x in shows:
            if x[0] == "image":
                out.append(f"  [picture: {x[1]}]  caption: {words(x[2], plain=True)}")
            elif x[0] == "row":
                for f, label, a in x[1]:
                    out.append(f"  [picture: {f}]" + (f"  label: {words(label, plain=True)}" if label else "") + f"  alt: {words(a, plain=True)}")
                out.append(f"  caption: {words(x[2], plain=True)}")
            elif x[0] == "strip":
                out.append(f"  [picture, shown as itself: {x[1]}]  caption: {words(x[2], plain=True)}")
            elif x[0] == "text":
                out.append(f"  [text: {x[1]}]  caption: {words(x[2], plain=True)}")
            elif x[0] == "seal":
                out.append(f"  {SEAL}  [the box: {ASK} / 64 places / {FN[0]}{FN[1]}]")
            elif x[0] == "pair":
                out.append(f"  [the pair: {TOP} / {VARNISHED} / {SEED}]  caption: {T['print']}")
            elif x[0] == "condensed":
                out.append(f"  [the three condensed films]  caption: {T['condensed'][len(SEAL) + 1:]}")
            elif x[0] == "latent":
                out.append(f"  [the latent film]  caption: {T['latent']}")
            elif x[0] == "film":
                out.append(f"  [film: {x[1]}, poster {x[2]}]  caption: {words(x[3], plain=True)}")
        out.append("")
    out += [html.unescape(credit).replace("\u2060", ""), "", T["end"], "", "Pictures as published:"]
    for file, keep in pictures():
        for p, w, h in (webs(file, max(keep, 0)) if keep >= 0 else [(PICS + file,) + size(PICS + file)]):
            out.append(f"  {p}: {w} x {h}, {os.path.getsize(os.path.join(ROOT, p)):,} bytes; metadata: {', '.join(metadata(os.path.join(ROOT, p))) or 'none'}")
    for file in reels():
        out.append(f"  {PICS}{file}: {os.path.getsize(os.path.join(ROOT, PICS, file)):,} bytes, a film, as it came (tools/check.py reads what it carries)")
    print("\n".join(out))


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
    args = sys.argv[1:]
    if "--files" in args:
        files(args[args.index("--files") + 1])
    if "--stills" in args:
        stills()
    build()
    if "--report" in args:
        report()
