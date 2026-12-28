# -*- coding: utf-8 -*-
"""Builds works/a-better-version/index.html:  python3 tools/a_better_version.py

The series page for A Better Version: one frame for its hundred works, their words by kind, and the set
below (series.js, wall.js). It takes the frame of a page (the head, header, and footer) from Deathbed's page,
so it follows the site's as they stand. Change the page here and run this; don't edit the page itself.
Its room and the page that shows how it was made take their heads from this page, so build them again
after it: tools/a_better_version_room.py, tools/how_it_was_made.py."""
import json, os, re, sys
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# "See how it was made", under the work after the way into the room. False takes the link off; check.py (Made) expects it there.
MADE = True
# the work the page opens on, in the frame. The front page plays the same film (its entry in index.html's wall-data) and the
# share card shows its 150-step frame (tools/share_card.py); check.py (Works) keeps the three together.
FIRST = "better-34"
A = "assets/works/a-better-version/"
MINT = "https://verse.works/items/ethereum/0x3cc845a28375a02d75883d10c267e1decddfdb04/"

def tok(kind, n):
    # token IDs run the kinds in reverse: latent 1, condensed 2-4, varnished 5-52, films 53-100
    return {"better": 52 + n, "varnished": 4 + n, "condensed": 1 + n, "latent": 1}[kind]

ALT = {
    "better": "A Better Version of. One image, made again and again, from 2 steps up to 150 and back.",
    "varnished": "A Varnished Version of. Made by another model from a film’s 150-step frame.",
    "condensed": "A Condensed Version of. One model’s 16 works in 64 places.",
    "latent": "A Latent Version of. One color after another, each held for the length of a film.",
}
items = []
for n in range(1, 49):
    items.append({"slug": f"better-{n}", "title": "A Better Version of", "kind": "better",
                  "video": f"{A}better-{n}-1152.mp4", "poster": f"{A}better-{n}-poster.jpg", "w": 1152, "h": 768,
                  "alt": ALT["better"], "still": {"src": f"{A}better-{n}-800.jpg", "w": 800, "h": 533},
                  "view": MINT + str(tok("better", n)), "pair": n, "model": (n - 1) // 16 + 1})
for n in range(1, 49):
    items.append({"slug": f"varnished-{n}", "title": "A Varnished Version of", "kind": "varnished",
                  "w": 1600, "h": 1067, "src": f"{A}varnished-{n}-1600.jpg", "small": f"{A}varnished-{n}-800.jpg",
                  "alt": ALT["varnished"], "view": MINT + str(tok("varnished", n)), "pair": n, "model": (n - 1) // 16 + 1})
for n in range(1, 4):
    items.append({"slug": f"condensed-{n}", "title": "A Condensed Version of", "kind": "condensed",
                  "video": f"{A}condensed-{n}-1152.mp4", "poster": f"{A}condensed-{n}-poster.jpg", "w": 1152, "h": 768,
                  "alt": ALT["condensed"], "still": {"src": f"{A}condensed-{n}-800.jpg", "w": 800, "h": 533},
                  "view": MINT + str(tok("condensed", n)), "model": n})
items.append({"slug": "latent", "title": "A Latent Version of", "kind": "latent",
              "video": f"{A}latent-1536.mp4", "poster": f"{A}latent.png", "w": 1536, "h": 1024,
              "alt": ALT["latent"], "still": {"src": f"{A}latent.png", "w": 1536, "h": 1024},
              "view": MINT + str(tok("latent", 1))})
assert len(items) == 100 and len({d["slug"] for d in items}) == 100
assert sorted(int(d["view"].rsplit("/", 1)[1]) for d in items) == list(range(1, 101))

DESC = "I trained three models and gave each the same prompt. Same interrogation, different memories."
SERIES = [
    "I trained three models and gave each the same prompt. Same interrogation, different memories. I kept 16 seeds per model, and each became a film: the image made again and again, first in 2 steps, then 3, and on up to 150 and back. Another model made a varnished version from each film’s 150-step frame, using the same request every time.",
    "I hashed the prompt into 64 characters and call it the seal. Three condensed works, one per model, let the seal decide which of that model’s 16 goes where. The latent work is the seal itself, in colors taken from the images the models were trained on.",
    "Everything you’re looking at is a better version of",
]
KINDS = [  # as minted: the title, its one line, and its spec line. The films' line is the exception, cut to what the words beside the frame don't say
    ("better", "A Better Version of", "296 frames, on a loop, from 2 steps up to 150 and back down to 3.", "2025–2026 / 1536 × 1024px / MP4, 12 s"),
    ("varnished", "A Varnished Version of", "Made by another model from a film’s 150-step frame, using the same request every time.", "2025–2026 / 2496 × 1664px / PNG"),
    ("condensed", "A Condensed Version of", "One model’s 16 works in 64 places. The 64 characters of the prompt’s seal decide which work shows in each place.", "2025–2026 / 1536 × 1024px / MP4, 13 min 9 s"),
    ("latent", "A Latent Version of", "The prompt’s seal as a film: one color for each of its 64 characters, each held for the length of one film. The colors come from the images the models were trained on.", "2025–2026 / 1536 × 1024px / MP4, 13 min 9 s"),
]

src = open(os.path.join(REPO, "works/deathbed/index.html"), encoding="utf-8").read()
head, rest = src.split("<main id=\"main\">", 1)
foot = rest.split("</main>", 1)[1]

head = head.replace("<title>Deathbed by Stephen Biernacki</title>", "<title>A Better Version by Stephen Biernacki</title>")
head = head.replace('content="Would you spend your last moments somewhere else?"', f'content="{DESC}"')
head = head.replace('content="Deathbed by Stephen Biernacki"', 'content="A Better Version by Stephen Biernacki"')
head = head.replace("assets/share/deathbed.jpg?v=2", "assets/share/a-better-version.jpg?v=3")
head = re.sub(r'<meta property="og:image:alt" content="[^"]*">',
              '<meta property="og:image:alt" content="A Better Version of. A film’s 150-step frame.">', head)
assert head.count(DESC) == 2 and "Deathbed" not in head and "deathbed" not in head, head

esc = lambda s: s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
first = next(d for d in items if d["slug"] == FIRST)
assert first["kind"] == "better"  # the title, the count, and the words under the frame start as a film's
noscript = (f'<noscript><video aria-label="{first["alt"]}" autoplay="" class="series-video" height="768" loop="" muted="" playsinline="" '
            f'poster="../../{first["poster"]}" width="1152"><source src="../../{first["video"]}" type="video/mp4"/></video></noscript>')
data = json.dumps(items, ensure_ascii=False, separators=(",", ":"))
# under the frame, like a label beside a work on a wall: the words of the kind in the frame, as minted
labels = "".join(f'<p class="media-note" data-work="{k}"{"" if i == 0 else " hidden"}>{esc(line)}</p>'
                 f'<p class="media-note" data-work="{k}"{"" if i == 0 else " hidden"}>{spec}</p>'
                 for i, (k, t, line, spec) in enumerate(KINDS))
kinds = specs = ""
room = '<a class="to-room" href="room/">See all 100 works as an exhibition</a>'
ways = f'<span class="ways">{room}<a class="to-made" href="how-it-was-made/">See how it was made</a></span>' if MADE else room
main = ('<main id="main">\n<article class="work">\n'
        '<div class="stage" style="--ar: 3 / 2; --arn: 1.5000"><figure class="viewer series" data-base="../../" data-name="A Better Version" data-first="' + FIRST + '" data-path="through" data-sizes="(min-width: 60rem) 60rem, 100vw">'
        '<figcaption class="strip"><span class="v-title" aria-live="polite">A Better Version of</span><span class="v-ctl"><span class="v-pos">' + str(first["pair"]) + ' of 48</span><button type="button" class="act series-next">Show another</button></span></figcaption>'
        f'<div class="frame series-frame">{noscript}</div><div class="acts">{ways}<button type="button" class="act full">Full screen</button><button type="button" class="act shut" hidden>Close</button></div>'
        f'<script type="application/json" class="series-data">{data}</script></figure>{labels}</div>\n'
        '<div class="about"><h1 class="hand work-title">A Better Version</h1>'
        '<div class="prose hand">' + "".join(f"<p>{esc(p)}</p>" for p in SERIES) + kinds + '</div>' + specs +
        '<p class="count"><span class="dot" aria-hidden="true"></span>You have been with A Better Version for <span class="watched">a minute</span>.</p>'
        '<ul class="spec"><li>2025–2026</li><li>100 works</li><li>Ethereum</li></ul>'
        '<div class="record"><p>Made with three LoRAs I trained for FLUX.1 [dev], rendered in Draw Things on rented H100 GPUs, varnished by Seedream V5 Pro, sealed with SHA-\u2060256, and built with Claude from Anthropic.</p></div>'
        f'<ul class="ext"><li><a class="v-view" href="{first["view"]}" rel="noopener">View on Verse</a></li></ul></div>\n</article>\n'
        '<section class="set" aria-labelledby="set-h" hidden><div class="set-top"><h2 id="set-h" class="set-h">All one hundred, in four kinds, each laid out by chance</h2>'
        '<a class="set-room" href="room/">See all 100 works as an exhibition</a></div>'
        '<ul class="kinds">' + "".join(f'<li><button type="button" class="kind" data-kind="{k}" aria-expanded="false" aria-controls="kind-wall">'
                                       f'<span class="kind-pic" aria-hidden="true"></span><span class="hand kind-t">{t}</span><span class="kind-n">{n}</span></button></li>'
                                       for k, t, n in [("better", "A Better Version of", "48 films"), ("varnished", "A Varnished Version of", "48 stills"),
                                                       ("condensed", "A Condensed Version of", "3 films"), ("latent", "A Latent Version of", "1 film")]) +
        '</ul><div class="wall" id="kind-wall"></div></section>\n'
        '<nav class="pager" aria-label="More works"><a class="next" href="../../works/my-hand-without-me/"><span class="lbl">Next</span><span class="hand">My Hand Without Me</span></a></nav>\n'
        '</main>')
page = head + main + foot
os.makedirs(os.path.join(REPO, "works/a-better-version"), exist_ok=True)
open(os.path.join(REPO, "works/a-better-version/index.html"), "w", encoding="utf-8").write(page)
print(len(page), "bytes")
