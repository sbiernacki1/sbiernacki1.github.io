# -*- coding: utf-8 -*-
"""Checks to run before every commit:  python3 tools/check.py [--never REGEX ...]

Reads the site as it stands in this folder (the files git sees: committed, changed or new) and prints
each problem it finds, or "All good."

  Files     every file a page asks for is here: links, images, videos and their posters, scripts,
            stylesheets, the files listed in series-data and wall-data, url()s in stylesheets, and
            share images
  Works     the front page's list and its wall-data block name the same works, with the same titles
            and record lines, in the same order, newest first (no work comes after one made entirely
            before it: a span like 2025–2026 counts both years); every work page is in them, and
            nothing else is; where a page names the work it opens on (data-first), the front page
            plays that work and the page's card shows it; and every work page says what the work was
            made with, as the statement on About promises (MADE_WITH, below)
  Pager     Previous and Next walk through the works in that order: no Previous on the first, and
            the last one's Next goes to About
  Cards     every work page asks for its own card, assets/share/<page>.jpg?v=N, 1200 x 630, with one
            description and the day's bar under the name; a page within a work's asks for a card of
            its own (<work>-<page>.jpg) or for its work's; every other page asks for the site's
            card, assets/og.png?v=N; and every page has a description, the same in search results
            and on a shared link
  Versions  every page asks for the stylesheet and scripts with the same ?v= number
  Words     no page says Buy or gives a price, and no page shows an email address, except that
            About shows the inquiry address (INQUIRIES, below)
  Dashes    no file has more em dashes than it had at the last commit (a page's <pre> and <code> don't
            count: they hold a file's contents or its name, as they are)
  About     the front page's three questions are the ones that end the statement's parts, word for word,
            and link to them; and the Statement's and Elsewhere's old addresses still forward to About,
            where every place their links could name still exists (MOVED, below)
  Search    the front page's search data says only what the site says: the bio on About (said with
            "Stephen Biernacki" and "he" where About says "I"), the portrait, and the profiles listed
            under Social and Art on About
  Metadata  no picture or video carries words inside it, where image tools often keep a prompt or
            settings: no text, EXIF or XMP in a PNG or JPEG, and no title, comment or other tag in an
            MP4 or WebM, beyond the name of the program that wrote it (STAMP, below)
  Made      A Better Version, how it was made: the room's words on it are the room's, word for word
            (build it again with tools/how_it_was_made.py when the room's change); it ends on the end
            text, with no footer after it; its 149 stills are here; its own rules refuse any sending;
            each text excerpt is its file, character for character; and its notes' pictures carry
            nothing but their picture (no EXIF, XMP, comment, color profile, or content credentials),
            nor does a film among them (no tags, no XMP, no dates)
  Mint      UNBECOMING's mint: Transient's files are the ones the README describes, to the byte, since
            visitors connect their wallets to them, and the box mints from the collection its page
            links to

--never adds words that must never appear on the site, as a regular expression. Keep such words out
of this file and out of the repository, which is public.
Needs Python 3 with Pillow and beautifulsoup4."""
import hashlib
import json
import os
import re
import struct
import subprocess
import sys
from urllib.parse import unquote, urljoin, urlparse

from bs4 import BeautifulSoup
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://stephenbiernacki.com/"
INQUIRIES = "stephen@stephenbiernacki.com"  # forwards to Stephen; the only address the site shows
# pages that became part of About on December 28, 2026, and the places on them a link could name
MOVED = {"statement": ("witnessed", "remembered", "withheld"), "elsewhere": ("social", "art", "email")}
# what a work was made with: its record's line (Made with ..., Recorded on ...), or a medium among its facts (Retinal scans)
MADE_WITH = re.compile(r"\b(made|recorded|written)\b|\bscans\b", re.I)
TEXT =(".html", ".css", ".js", ".md", ".json", ".txt", ".svg", ".xml")
MINT = "assets/transient-1.15.3/"  # Transient's own files, not the site's words
MINT_IS = "90ccfcbda63be3c06653a47fb24ab852ca1b9c9eb07b73c1fc67137935632ee4"
problems = []


def say(kind, text):
    problems.append(f"{kind:9} {text}")


def tracked():
    out = subprocess.run(["git", "-C", ROOT, "ls-files", "--cached", "--others", "--exclude-standard"],
                         capture_output=True, text=True, check=True).stdout
    return sorted(f for f in out.split("\n") if f and os.path.isfile(os.path.join(ROOT, f)))


def read(f):
    with open(os.path.join(ROOT, f), encoding="utf-8") as fh:
        return fh.read()


def soup(f):
    return BeautifulSoup(read(f), "html.parser")


# ---------- Files ----------
def exists(path):
    full = os.path.join(ROOT, unquote(path).lstrip("/"))
    if path.endswith("/") or os.path.isdir(full):
        full = os.path.join(full, "index.html")
    return os.path.isfile(full)


def ref(page, raw, base):
    if not raw or raw.startswith(("#", "mailto:", "tel:", "data:", "javascript:")):
        return
    u = urlparse(urljoin(base, raw))
    if u.scheme in ("http", "https") and u.netloc not in ("stephenbiernacki.com", "www.stephenbiernacki.com"):
        return  # somewhere else: the minted works, Verse, Objkt and the rest
    if not exists(u.path):
        say("Files", f"{page} asks for {raw}, which isn't here")


def check_files(files):
    for f in files:
        if f.endswith(".html"):
            base = SITE + (f[:-len("index.html")] if f.endswith("index.html") else f)
            if f == "404.html":
                base = SITE + "any/missing/page/"  # it is served at any address, so it links from the root
            s = soup(f)
            for tag in s.find_all(True):
                for attr in ("href", "src", "poster", "data-src"):
                    if tag.has_attr(attr):
                        ref(f, tag[attr], base)
                if tag.has_attr("srcset"):
                    for part in tag["srcset"].split(","):
                        ref(f, part.strip().split(" ")[0], base)
                if tag.name == "meta" and tag.get("property") in ("og:image", "og:image:url", "og:image:secure_url"):
                    ref(f, tag.get("content", ""), base)
            for blk in s.select("script.series-data"):
                fig = blk.find_parent("figure")
                b = urljoin(base, fig.get("data-base", "")) if fig else base
                for d in json.loads(blk.string):
                    for v in [d] + [d[k] for k in ("loop", "still") if isinstance(d.get(k), dict)]:
                        for k in ("src", "small", "poster", "video", "mp4", "webm"):
                            if isinstance(v.get(k), str):
                                ref(f, v[k], b)
                        if isinstance(v.get("srcset"), str):
                            for part in v["srcset"].split(","):
                                ref(f, part.strip().split(" ")[0], b)
            for blk in s.select("script.wall-data"):
                for d in json.loads(blk.string):
                    for v in [d] + ([d["big"]] if isinstance(d.get("big"), dict) else []):
                        for k in ("src", "href", "mp4", "webm", "first"):
                            if isinstance(v.get(k), str):
                                ref(f, v[k], base)
        elif f.endswith(".css"):
            for m in re.finditer(r"url\(([^)]+)\)", read(f)):
                ref(f, m.group(1).strip("'\""), SITE + os.path.dirname(f) + "/")


# ---------- Works and Pager ----------
def work_pages(files):
    return sorted(f.split("/")[1] for f in files if re.fullmatch(r"works/[^/]+/index\.html", f))


def check_works(files):
    s = soup("index.html")
    listed = [(li.select_one("a")["href"], li.select_one("a").get_text(), li.select_one("p.m").get_text())
              for li in s.select("ol.index li")]
    wall = [(d.get("href"), d.get("t"), d.get("m")) for d in json.loads(s.select_one("script.wall-data").string)]
    # a work's larger copy is the same kind of thing as its light one, a still or a film; and the newest work
    # opens the page at the size of the screen, so it needs one
    for i, d in enumerate(json.loads(s.select_one("script.wall-data").string)):
        big = d.get("big")
        if big and ("mp4" in big) != ("mp4" in d):
            say("Works", f"front page, {d.get('t')}: its light copy and its larger one (big) aren't both films or both stills")
        if i == 0 and not big and min(d.get("w", 0), d.get("h", 0)) < 700:
            say("Works", f"front page: {d.get('t')} opens the page, so its entry needs a larger copy (big)")
    # a page that names the work it opens on: the front page's film and the page's card are that work too
    cards = read("tools/share_card.py")
    for d in json.loads(s.select_one("script.wall-data").string):
        name = re.fullmatch(r"works/([^/]+)/", d.get("href") or "")
        page = f"works/{name.group(1)}/index.html" if name else ""
        fig = soup(page).select_one(".series[data-first]") if page in files else None
        if not fig:
            continue
        slug = fig["data-first"]
        if slug not in [x.get("slug") for x in json.loads(fig.select_one("script.series-data").string)]:
            say("Works", f"{page} opens on {slug} (data-first), which isn't one of its works")
        for v in [d, d.get("big") or {}]:
            for k in ("mp4", "webm", "first"):
                if k in v and not os.path.basename(v[k]).startswith(slug + "-"):
                    say("Works", f"front page, {d.get('t')}: {k} is {v[k]}, but its page opens on {slug}")
        card = re.search(rf'"{name.group(1)}": \("[^"]*", "([^"]*)"\)', cards)
        if card and not os.path.basename(card.group(1)).startswith(slug + "-"):
            say("Works", f"tools/share_card.py: the card for {name.group(1)} shows {card.group(1)}, but its page opens on {slug}")
    if listed != wall:
        for i, (a, b) in enumerate(zip(listed, wall)):
            if a != b:
                say("Works", f"front page, item {i + 1}: the list has {a}, the wall-data block has {b}")
                break
        if len(listed) != len(wall):
            say("Works", f"front page: {len(listed)} works in the list, {len(wall)} in the wall-data block")
    order = []
    for href, title, m in listed:
        hit = re.fullmatch(r"works/([^/]+)/", href)
        if not hit:
            say("Works", f"front page: {href} is not a work page")
            continue
        order.append((hit.group(1), title))
    pages = work_pages(files)
    for slug in sorted(set(pages) - {s_ for s_, _ in order}):
        say("Works", f"works/{slug}/ has a page but isn't on the front page")
    for slug in sorted({s_ for s_, _ in order} - set(pages)):
        say("Works", f"the front page lists works/{slug}/, which has no page")
    for slug in pages:
        facts = " ".join(e.get_text(" ") for e in soup(f"works/{slug}/index.html").select(".about .spec, .about .record"))
        if not MADE_WITH.search(facts):
            say("Works", f"works/{slug}/ doesn't say what the work was made with, which the statement on About promises")
    spans = [re.match(r"(\d{4})(?:–(\d{4}))?", m) for _, _, m in listed]
    if all(spans):
        ys = [(int(y.group(1)), int(y.group(2) or y.group(1))) for y in spans]
        for i in range(1, len(ys)):
            if ys[i][0] > ys[i - 1][1]:
                say("Works", f"front page: {listed[i][1]} ({spans[i].group(0)}) comes after {listed[i - 1][1]} ({spans[i - 1].group(0)}); newest go first")
    return order


def check_pager(order):
    for i, (slug, _) in enumerate(order):
        f = f"works/{slug}/index.html"
        if not os.path.isfile(os.path.join(ROOT, f)):
            continue
        nav = soup(f).select_one("nav.pager")
        if nav is None:
            say("Pager", f"{f} has no Previous and Next")
            continue
        want = []
        if i > 0:
            want.append(("prev", f"../../works/{order[i - 1][0]}/", order[i - 1][1]))
        if i + 1 < len(order):
            want.append(("next", f"../../works/{order[i + 1][0]}/", order[i + 1][1]))
        else:
            want.append(("next", "../../about/", "About"))
        have = [(" ".join(a.get("class", [])), a.get("href"), a.select_one(".hand").get_text() if a.select_one(".hand") else "")
                for a in nav.select("a")]
        if have != want:
            say("Pager", f"{f} has {have}, but the front page's order needs {want}")


# ---------- Cards ----------
def check_cards(files):
    for f in files:
        if not f.endswith(".html"):
            continue
        h = read(f)
        if 'http-equiv="refresh"' in h:
            continue  # a page that only forwards
        said = [re.findall(rf'<meta {k} content="([^"]*)">', h) for k in ('name="description"', 'property="og:description"')]
        if len(said[0]) != 1 or not said[0][0].strip() or said[0] != said[1]:
            say("Cards", f"{f}: needs one description, the same in search results and on a shared link")
        imgs = re.findall(r'<meta property="og:image" content="([^"]*)">', h)
        alts = re.findall(r'<meta property="og:image:alt" content="([^"]*)">', h)
        wh = (re.findall(r'og:image:width" content="(\d+)"', h), re.findall(r'og:image:height" content="(\d+)"', h))
        if len(imgs) != 1 or len(alts) != 1 or not alts[0].strip() or wh != (["1200"], ["630"]):
            say("Cards", f"{f}: needs one og:image, 1200 x 630, with one og:image:alt")
            continue
        m = re.fullmatch(re.escape(SITE) + r"(assets/share/([a-z0-9-]+)\.jpg|assets/og\.png)\?v=\d+", imgs[0])
        work = re.fullmatch(r"works/([^/]+)/index\.html", f)
        inner = re.fullmatch(r"works/([^/]+)/([^/]+)/index\.html", f)     # a page within a work's, like its room
        own = work.group(1) if work else f"{inner.group(1)}-{inner.group(2)}" if inner else None
        if not m:
            say("Cards", f"{f}: asks for {imgs[0]}")
            continue
        if own and m.group(2) != own and not (inner and m.group(2) == inner.group(1)):   # a page within a work's may show its work's card
            say("Cards", f"{f}: should ask for its own card, assets/share/{own}.jpg?v=N")
            continue
        if not own and m.group(2):
            say("Cards", f"{f}: asks for a work's card, but isn't that work's page")
        path = os.path.join(ROOT, m.group(1))
        if not os.path.isfile(path):
            continue  # Files has said so
        im = Image.open(path)
        if im.size != (1200, 630):
            say("Cards", f"{m.group(1)} is {im.size[0]} x {im.size[1]}, not 1200 x 630")
        elif own:
            im = im.convert("RGB")
            ends, noon = [im.getpixel((66, 102)), im.getpixel((531, 102))], im.getpixel((299, 102))
            if any(max(c) > 40 for c in ends) or min(noon) < 238:
                say("Cards", f"{m.group(1)} has no day bar under the name: draw it with tools/share_card.py")


# ---------- Versions, Words, Dashes ----------
def check_versions(files):
    seen = {}
    for f in files:
        if f.endswith(".html"):
            for m in re.finditer(r'(?:href|src)="[^"]*?assets/([\w-]+\.(?:css|js))(\?v=(\d+))?"', read(f)):
                if not m.group(2):
                    say("Versions", f"{f} asks for assets/{m.group(1)} without ?v=")
                else:
                    seen.setdefault(m.group(3), set()).add(f)
    if len(seen) > 1:
        say("Versions", "pages ask for the stylesheet and scripts with different numbers: "
            + "; ".join(f"?v={v} on {len(fs)} page{'s' if len(fs) > 1 else ''}" for v, fs in sorted(seen.items())))


def check_words(files, never):
    pats = [(r"\bbuy\b", "Buy: links say View"), (r"\bprices?\b", "a price"),
            (r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}", "an email address"),
            (r"mailto:[^\"'\s>]*", "an email link")]
    pats += [(p, "a word that must never appear") for p in never]
    for f in files:
        if f.endswith(".html"):
            h = read(f)
            for pat, what in pats:
                for m in re.finditer(pat, h, re.I):
                    if f == "about/index.html" and m.group(0).lower() in (INQUIRIES, "mailto:" + INQUIRIES):
                        continue
                    say("Words", f"{f}: {what}, near {h[max(0, m.start() - 40):m.end() + 40]!r}")


AS_IS = re.compile(r"<(pre|code)\b[^>]*>.*?</\1>", re.S)   # a file's contents, or its name: not the site's own words


def check_dashes(files):
    for f in files:
        if not f.endswith(TEXT) or f.startswith(MINT):
            continue
        own = (lambda t: AS_IS.sub("", t)) if f.endswith(".html") else (lambda t: t)
        now = own(read(f)).count("\u2014")
        before = subprocess.run(["git", "-C", ROOT, "show", "HEAD:" + f], capture_output=True, text=True)
        was = own(before.stdout).count("\u2014") if before.returncode == 0 else 0
        if now > was:
            say("Dashes", f"{f}: {now - was} new em dash{'es' if now - was > 1 else ''}; new text goes without them")


def check_about(files):
    if "index.html" not in files or "about/index.html" not in files:
        say("About", "the front page or about/index.html is missing")
        return
    home, about = soup("index.html"), soup("about/index.html")
    asks = home.select(".asks-list li")
    if len(asks) != len(MOVED["statement"]):
        say("About", f"the front page asks {len(asks)} questions; the Statement ends its parts with {len(MOVED['statement'])}")
    for li, part in zip(asks, MOVED["statement"]):
        a, q, there = li.find("a"), li.find("p").get_text(), about.find(id=part)
        if a is None or a.get("href") != f"about/#{part}":
            say("About", f"the front page's question {q!r} should link to about/#{part}")
        if there is None or not there.select_one(".prose").get_text().rstrip().endswith(q):
            say("About", f"the front page's question {q!r} isn't how #{part} ends")
    for old, places in MOVED.items():
        f = f"{old}/index.html"
        if f not in files or 'content="0; url=../about/"' not in read(f) or "location.hash" not in read(f):
            say("About", f"/{old}/ no longer forwards to About with the place a link names")
        for place in places:
            if about.find(id=place) is None:
                say("About", f"About has no #{place}, which links to /{old}/#{place} need")


def check_search(files):
    if "index.html" not in files or "about/index.html" not in files:
        return
    home = soup("index.html")
    blocks = home.find_all("script", type="application/ld+json")
    if len(blocks) != 1:
        say("Search", f"the front page has {len(blocks)} blocks of search data; it should have one")
        return
    try:
        person = [g for g in json.loads(blocks[0].string)["@graph"] if g.get("@type") == "Person"][0]
    except (ValueError, KeyError, IndexError, TypeError) as e:
        say("Search", f"the front page's search data can't be read ({e})")
        return
    bio = soup("about/index.html").find("p", class_="bio")
    he = bio.get_text() if bio else ""
    for mine, his in (("I\u2019m a", "Stephen Biernacki is a"), ("I\u2019ve ", "He has "), ("My art", "His art")):
        he = he.replace(mine, his)
    if person.get("description") != he:
        say("Search", "the search data's description isn't the bio on About, said in the third person")
    image = person.get("image", "")
    if not image.startswith(SITE) or not exists(urlparse(image).path):
        say("Search", f"the search data's image isn't on the site: {image}")
    listed = [a["href"] for s in soup("about/index.html").select(".links section")
              if s.get("aria-labelledby") in ("social", "art") for a in s.find_all("a", href=True)]
    if not listed or person.get("sameAs") != listed:
        say("Search", "the search data's links aren't the ones under Social and Art on About, in order")


# ---------- Metadata ----------
# the one kind of words a file may carry: the name of the program that wrote it (ffmpeg's, or ezgif's note)
STAMP = re.compile(r"\s*(Lav[cf][\d.]+|GIF (?:edited|optimized) with https://ezgif\.com/\S*)\s*\Z")


def stamp(raw):
    return bool(STAMP.match(raw.rstrip(b"\0").decode("utf-8", "replace")))


def png_words(b):
    out, i = [], 8
    while i + 8 <= len(b):
        n, t = struct.unpack(">I4s", b[i:i + 8])
        if t in (b"tEXt", b"zTXt", b"iTXt", b"eXIf"):
            out.append(t.decode())
        if t == b"IEND":
            break
        i += 12 + n
    return out


def jpeg_words(b):
    out, i = [], 2
    while i + 4 <= len(b) and b[i] == 0xFF and b[i + 1] not in (0xD9, 0xDA):
        n = struct.unpack(">H", b[i + 2:i + 4])[0]
        kind = {0xE1: "EXIF or XMP", 0xED: "IPTC", 0xFE: "a comment"}.get(b[i + 1])
        if kind and not (b[i + 1] == 0xFE and stamp(b[i + 4:i + 2 + n])):
            out.append(kind)
        i += 2 + n
    return out


def mp4_words(b, i=0, end=None):
    """the boxes that hold words: iTunes-style tags (©nam, ©cmt, desc and the rest), keys, XMP"""
    out, end = [], len(b) if end is None else end
    while i + 8 <= end:
        n, t = struct.unpack(">I4s", b[i:i + 8])
        head = 8
        if n == 1:
            n, head = struct.unpack(">Q", b[i + 8:i + 16])[0], 16
        elif n == 0:
            n = end - i
        if n < head:
            break
        name = t.decode("latin-1")
        if name in ("moov", "trak", "mdia", "minf", "stbl", "udta", "ilst"):
            out += mp4_words(b, i + head, i + n)
        elif name == "meta":
            out += mp4_words(b, i + head + 4, i + n)
        elif name in ("uuid", "keys", "XMP_"):
            out.append(name)
        elif name in ("desc", "ldes", "titl", "auth", "cprt") or name.startswith("\xa9"):
            value = b[i + head + 16:i + n] if b[i + head + 4:i + head + 8] == b"data" else b[i + head:i + n]
            if name != "\xa9too" and not stamp(value):
                out.append(name)
        i += n
    return out


def webm_words(b):
    """Matroska: a Title, or any tag but the writing program's name and the length"""
    def vint(i, keep):
        first = b[i]
        n = 1
        while n <= 8 and not first & (0x80 >> (n - 1)):
            n += 1
        v = first & (0xFF >> n) if not keep else first
        for k in range(1, n):
            v = (v << 8) | b[i + k]
        return v, n

    out = []
    def walk(i, end):
        while i < end and i < len(b):
            eid, a = vint(i, True)
            size, s = vint(i + a, False)
            body = i + a + s
            if eid in (0x18538067, 0x1549A966, 0x1254C367, 0x7373):  # Segment, Info, Tags, Tag
                walk(body, min(body + size, len(b)))
            elif eid == 0x7BA9:
                out.append("a title")
            elif eid == 0x67C8:  # a SimpleTag: its name (45A3) and its words (4487)
                parts, j = {}, body
                while j < min(body + size, len(b)):
                    cid, ca = vint(j, True)
                    csize, cs = vint(j + ca, False)
                    parts[cid] = b[j + ca + cs:j + ca + cs + csize]
                    j += ca + cs + csize
                name = parts.get(0x45A3, b"").decode("utf-8", "replace").upper()
                if name not in ("ENCODER", "DURATION", "HANDLER_NAME", "VENDOR_ID", "MAJOR_BRAND", "MINOR_VERSION",
                                "COMPATIBLE_BRANDS") and not stamp(parts.get(0x4487, b"")):
                    out.append("a tag, " + name)
            i = body + size  # anything else, the pictures included, is passed over whole

    try:
        walk(0, len(b))
    except IndexError:
        pass
    return out


def check_metadata(files):
    read_as = {".png": png_words, ".jpg": jpeg_words, ".jpeg": jpeg_words, ".mp4": mp4_words, ".m4v": mp4_words,
               ".mov": mp4_words, ".webm": webm_words}
    for f in files:
        how = read_as.get(os.path.splitext(f)[1].lower())
        if how:
            with open(os.path.join(ROOT, f), "rb") as fh:
                found = how(fh.read())
            if found:
                say("Metadata", f"{f} carries words inside it ({', '.join(sorted(set(found)))}): save it again without them")


# ---------- Made ----------
MADE = "works/a-better-version/how-it-was-made/index.html"
ROOM = "works/a-better-version/room/index.html"
SERIES = "works/a-better-version/index.html"


def bare(path):
    """what a picture carries besides its picture: an empty list, if nothing"""
    with open(os.path.join(ROOT, path), "rb") as fh:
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
        names = {0xE1: "EXIF or XMP", 0xE2: "a color profile", 0xEB: "content credentials", 0xED: "IPTC", 0xFE: "a comment"}
        i = 2
        while i + 4 <= len(b) and b[i] == 0xFF and b[i + 1] not in (0xD9, 0xDA):
            n = struct.unpack(">H", b[i + 2:i + 4])[0]
            if 0xE1 <= b[i + 1] <= 0xEF or b[i + 1] == 0xFE:
                found.append(names.get(b[i + 1], f"APP{b[i + 1] - 0xE0}"))
            i += 2 + n
    elif b[4:8] == b"ftyp":
        found += film_extras(b)
    else:
        found.append("neither a JPEG, a PNG, nor an MP4")
    return found


def film_extras(b, i=0, end=None):
    """what an MP4 carries besides its picture: any tag at all, XMP, or a date (the encoder's own name in the
    stream is not counted: every film has one)"""
    out, end = [], len(b) if end is None else end
    while i + 8 <= end:
        n, t = struct.unpack(">I4s", b[i:i + 8])
        head = 8
        if n == 1:
            n, head = struct.unpack(">Q", b[i + 8:i + 16])[0], 16
        elif n == 0:
            n = end - i
        if n < head:
            break
        name = t.decode("latin-1")
        if name in ("moov", "trak", "mdia", "udta"):
            out += film_extras(b, i + head, i + n)
        elif name == "meta":
            out += film_extras(b, i + head + 4, i + n)
        elif name == "ilst":
            if n > head:
                out.append("tags")
        elif name in ("uuid", "keys", "XMP_"):
            out.append("XMP or other added data")
        elif name in ("mvhd", "tkhd", "mdhd"):
            wide = b[i + head] == 1
            made = b[i + head + 4:i + head + (20 if wide else 12)]
            if any(made):
                out.append("a date")
        elif name in ("desc", "ldes", "titl", "auth", "cprt") or name.startswith("\xa9"):
            out.append("tags")
        i += n
    return out


def check_made(files):
    if MADE not in files or ROOM not in files:
        return
    data = re.search(r'<script type="application/json" class="room-data">(.*?)</script>', read(ROOM), re.S)
    texts = json.loads(data.group(1))["texts"] if data else {}
    # the page can be found: the series page links to it, once, under the work
    if SERIES in files:
        here = "/" + MADE[:-len("index.html")]
        ways = [a for a in soup(SERIES).select(".acts a[href]")
                if urlparse(urljoin(SITE + SERIES[:-len("index.html")], a["href"])).path == here]
        if len(ways) != 1:
            say("Made", f"{SERIES}: it should link to {here} once, under the work (MADE in tools/a_better_version.py)")
    s = soup(MADE)
    for key, want in texts.items():
        have = " ".join(p.get_text() for p in s.select(f'[data-text="{key}"]'))
        if key == "entry":
            want = want.split(". ", 1)[-1]               # the page leaves out its first sentence, which says what the series is
        whole = key in ("entry", "film", "end")       # the top and the bottom are always there; the rest go with what the notes show
        if (have != want) if whole else (have not in want):
            say("Made", f"{MADE}: its {key} text isn't the room's, word for word; run tools/how_it_was_made.py")
    for p in s.select("[data-text]"):
        if p["data-text"] not in texts:
            say("Made", f"{MADE}: it has a {p['data-text']} text, which the room doesn't")
    main_ = s.select_one("main")
    kids = main_.find_all(recursive=False) if main_ else []
    # the end text is the last line of text; after it come only the series page's two ways on
    if len(kids) < 2 or kids[-2].get("data-text") != "end" or kids[-2].get_text().rstrip().endswith("."):
        say("Made", f"{MADE}: the end text should be its last line of text, with no period")
    elif [(a.get("href"), a.get_text()) for a in kids[-1].find_all("a")] != [("../room/", "See all 100 works as an exhibition"), ("../", "Back to A Better Version")] \
            or kids[-1].get_text() != "See all 100 works as an exhibitionBack to A Better Version":
        say("Made", f"{MADE}: after the end text come only its two links, to the room and back to the series page")
    if s.select_one("footer") or s.select_one("nav.pager"):
        say("Made", f"{MADE}: nothing but its two links follows the end text, so it has no footer and no Next")
    policy = s.find("meta", attrs={"http-equiv": "Content-Security-Policy"})
    if policy is None or "connect-src 'none'" not in policy.get("content", ""):
        say("Made", f"{MADE}: its rules must refuse any sending (connect-src 'none'), or its promise about what is typed isn't kept")
    film = s.select_one("figure.made-film")
    if film is not None and film.get("data-steps"):
        folder = urlparse(urljoin(SITE + MADE[:-len("index.html")], film["data-steps"])).path.lstrip("/")
        missing = [n for n in range(2, 151) if not os.path.isfile(os.path.join(ROOT, folder, f"{n:03d}.jpg"))]
        if missing:
            say("Made", f"{folder} is missing {len(missing)} of its 149 stills (run tools/how_it_was_made.py --stills)")
    else:
        say("Made", f"{MADE}: the first film doesn't say where its stills are")
    # a text excerpt is its file, character for character (html.parser keeps every line break a browser would show)
    for pre in s.select("pre[data-file]"):
        path = os.path.join(ROOT, "tools", "how_it_was_made", pre["data-file"])
        if not os.path.isfile(path):
            say("Made", f"{MADE}: the excerpt {pre['data-file']} has no file in tools/how_it_was_made/")
            continue
        with open(path, encoding="utf-8", newline="") as fh:
            want = fh.read()
        if pre.get_text() != (("\n" + want) if want.startswith("\n") else want):
            say("Made", f"{MADE}: the excerpt {pre['data-file']} isn't its file, character for character; run tools/how_it_was_made.py")
    # the notes' pictures carry nothing but their picture
    for f in files:
        if f.startswith("assets/works/a-better-version/made/"):
            carried = bare(f)
            if carried:
                say("Made", f"{f} carries {', '.join(sorted(set(carried)))}: save it again without")


# ---------- Mint ----------
def check_mint(files):
    page = "works/unbecoming/index.html"
    box = soup(page).select_one("#mint")
    if box is None:
        return
    if box.get("data-from") != "../../" + MINT:
        say("Mint", f"{page} loads the box from {box.get('data-from')}, not from {MINT}")
    whole = hashlib.sha256()
    for f in sorted(f for f in files if f.startswith(MINT)):
        with open(os.path.join(ROOT, f), "rb") as fh:
            whole.update(f[len(MINT):].encode() + b"\0" + hashlib.sha256(fh.read()).digest())
    if whole.hexdigest() != MINT_IS:
        say("Mint", f"{MINT} isn't what was put there: a file was changed, added or lost")
    el = box.select_one("tl-mint-page-721")
    if el is None or not any(a["href"].endswith("/base/" + el.get("contract-address", "?")) for a in soup(page).select(".ext a")):
        say("Mint", f"{page}: the box doesn't mint from the collection the page links to")


def main(args):
    never = []
    while "--never" in args:
        i = args.index("--never")
        never.append(args[i + 1])
        args = args[:i] + args[i + 2:]
    files = [f for f in tracked() if not f.startswith("tools/")]  # the helpers aren't the site
    check_files(files)
    order = check_works(files)
    check_pager(order)
    check_cards(files)
    check_versions(files)
    check_words(files, never)
    check_dashes(files)
    check_about(files)
    check_search(files)
    check_metadata(files)
    check_made(files)
    check_mint(files)
    for p in problems:
        print(p)
    pages = sum(f.endswith(".html") for f in files)
    print(f"{len(problems)} problem{'s' if len(problems) != 1 else ''}." if problems
          else f"All good: {pages} pages, {len(order)} works.")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
