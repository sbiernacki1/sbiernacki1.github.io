# -*- coding: utf-8 -*-
"""Builds works/a-better-version/room/index.html:  python3 tools/a_better_version_room.py

A Better Version as an exhibition: the room as its own experience, with the series page's head (its meta,
card, and icons) and nothing of the site's header, footer, fonts, or scripts (room.css, room.js). Its wall
texts are below, in the room's data; the page that shows how the series was made reads them from the page
this builds, so build that again after changing them: tools/how_it_was_made.py. Change the room's page
here and run this; don't edit the page itself."""
import json, os, re
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARD = "https://stephenbiernacki.com/assets/share/a-better-version-room.jpg?v=2"
TITLE = "A Better Version, as an exhibition, by Stephen Biernacki"
DESC = "All 100 works of A Better Version, shown together as an exhibition."
ALT = ("A Better Version, as an exhibition: the 48 films, the 48 varnished stills, and the condensed and latent films, "
       "hung on three walls.")
LINE = "I trained three models and gave each the same prompt. Same interrogation, different memories."

src = open(os.path.join(REPO, "works/a-better-version/index.html"), encoding="utf-8").read()
head = src.split("</head>", 1)[0]
V = re.search(r'assets/site\.css\?v=(\d+)"', head).group(1)     # the number every page asks for its styles and scripts with
head = head.replace('"../../', '"../../../')
head = head.replace("<title>A Better Version by Stephen Biernacki</title>", f"<title>{TITLE}</title>")
head = head.replace('content="A Better Version by Stephen Biernacki"', f'content="{TITLE}"')
SERIES_DESC = LINE
assert head.count(SERIES_DESC) == 2
head = head.replace(SERIES_DESC, DESC)
head = re.sub(r'<meta property="og:image" content="[^"]*">', f'<meta property="og:image" content="{CARD}">', head)
head = re.sub(r'<meta property="og:image:alt" content="[^"]*">', f'<meta property="og:image:alt" content="{ALT}">', head)
head = re.sub(r'<meta name="theme-color" content="[^"]*">', '<meta name="theme-color" content="#5B1D1A">', head)
head = re.sub(r'<meta name="color-scheme" content="[^"]*">\n?', "", head)
# none of the site's fonts, styles, or scripts: the room has its own
head = re.sub(r'<link rel="preload"[^>]*>\n?', "", head)
head = re.sub(r'<link rel="stylesheet"[^>]*>\n?', "", head)
head = re.sub(r'<script src="[^"]*"></script>\n?', "", head)
head += f'<link rel="stylesheet" href="../../../assets/room.css?v={V}">\n</head>\n'
assert head.count(TITLE) == 2 and head.count(DESC) == 2 and CARD in head and "site.css" not in head and "light.js" not in head

A = "../../../assets/works/a-better-version/"
data = {
    "series": "../",
    "verse": "https://verse.works/items/ethereum/0x3cc845a28375a02d75883d10c267e1decddfdb04/",
    "media": A,
    "atlas": {"film": "room-films.mp4", "stills": "room-films.jpg", "varnished": "room-varnished.jpg",
              "cols": 8, "tile": [216, 144], "cell": [232, 160], "pad": 8},
    "frames": 296, "fps": 24, "turns": 64, "per": 16,
    # the latent film's one flat color each turn (64 turns of one film's length), read from the film with ffmpeg in BT.709,
    # and its still's; the glow takes its color from these instead of reading the film's pixels
    "lit": ["#3c342c", "#3d3f3d", "#e0e1d1", "#33201c", "#734c3c", "#33201c", "#b5ae99", "#282322", "#3d3f3d", "#776c59", "#702d23", "#544b3d", "#81897c", "#282322", "#33201c", "#976e57", "#776c59", "#734c3c", "#81897c", "#81897c", "#33201c", "#181617", "#3d3f3d", "#734c3c", "#3c342c", "#9f8d76", "#512a23", "#81897c", "#81897c", "#512a23", "#b5ae99", "#734c3c", "#702d23", "#3c342c", "#81897c", "#181617", "#702d23", "#776c59", "#5d6058", "#776c59", "#181617", "#9f8d76", "#181617", "#3c342c", "#3d3f3d", "#9f8d76", "#5d6058", "#9f8d76", "#9f8d76", "#9f8d76", "#81897c", "#5d6058", "#734c3c", "#81897c", "#9f8d76", "#3c342c", "#181617", "#3c342c", "#282322", "#776c59", "#81897c", "#702d23", "#776c59", "#776c59"],
    "litStill": "#3e352d",
    "models": 3,          # unnamed on the page; screen readers hear first, second, and third model, in token order
    "kinds": {"film": "A Better Version of", "print": "A Varnished Version of",
              "condensed": "A Condensed Version of", "latent": "A Latent Version of"},
    "entry": {"who": "Stephen Biernacki", "what": "A Better Version"},
    # the X thread that introduced the series, as posted, less two clauses that only make sense on X and the word "new"
    "texts": {
        "entry": "A Better Version is an art project I had to get out of my system and now it is. Started in mid-2025 with an insatiable curiosity and no plan, the artistic process was hellish and ambitious. I\u2019m relieved to be done, but unsure I\u2019m better for it.",
        "film": "I trained three LoRAs for FLUX.1 [dev], tuned each relentlessly, and fed each the same prompt. Same interrogation, different memories. I kept 16 seeds per model, and each became a film of the image made again and again, first in 2 steps, then 3, and on up to 150 and back.",
        "print": "I created \u201cvarnished\u201d versions from each film\u2019s 150-step frame with Seedream V5 Pro, using the same request every time. Seeds and models are in the metadata.",
        "condensed": "I hashed the prompt into 64 characters and call it the seal. Three condensed films, one per model, let the seal decide which of that model\u2019s 16 goes where. Each character gets a turn as long as one of the 48 films, so each condensed film runs 13 min 9 s.",
        "latent": "The latent work is the seal itself, in colors taken from the images the models were trained on.",
        "end": "Everything you\u2019re looking at is a better version of",
    },
    "condensed": [{"video": f"condensed-{n}-1152.mp4", "poster": f"condensed-{n}-poster.jpg", "still": f"condensed-{n}-800.jpg"}
                  for n in (1, 2, 3)],
    "latent": {"video": "latent-1536.mp4", "poster": "latent.png", "still": "latent.png"},
}
body = ('<body>\n'
        f'<h1 class="vh">{TITLE}</h1>\n'
        '<main class="room" aria-label="The room">\n'
        '<div class="room-view"><div class="room-walls"></div></div>\n'
        '<div class="room-walk" hidden><button type="button" class="walk-back" aria-label="Walk back"><svg viewBox="0 0 20 12" aria-hidden="true" focusable="false"><path d="M19.5 6H1M7 .5 1 6l6 5.5"/></svg></button>'
        '<span class="walk-n" aria-live="polite"></span>'
        '<button type="button" class="walk-on" aria-label="Walk on"><svg viewBox="0 0 20 12" aria-hidden="true" focusable="false"><path d="M.5 6H19M13 .5 19 6l-6 5.5"/></svg></button></div>\n'
        '<script type="application/json" class="room-data">' + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + '</script>\n'
        '</main>\n'
        '<nav class="room-bar" aria-label="The room">\n'
        '<a class="room-out" href="../">← A Better Version <span class="room-out-at">at stephenbiernacki.com</span></a>\n'
        '<div class="room-sets">\n'
        '<div class="room-set" role="group" aria-labelledby="hang-l"><span class="room-set-l" id="hang-l">Hang</span>'
        '<button type="button" data-hang="kind" aria-pressed="true">By kind</button>'
        '<button type="button" data-hang="model" aria-pressed="false">By model</button>'
        '<button type="button" data-hang="pairs" aria-pressed="false">In pairs</button></div>\n'
        '<div class="room-set" role="group" aria-labelledby="see-l"><span class="room-set-l" id="see-l">See</span>'
        '<button type="button" data-see="all" aria-pressed="true">Everything</button>'
        '<button type="button" data-see="wall" aria-pressed="false">One wall</button>'
        '<button type="button" data-see="close" aria-pressed="false">Up close</button></div>\n'
        '<div class="room-set" role="group" aria-labelledby="labels-l"><span class="room-set-l" id="labels-l">Labels</span>'
        '<button type="button" data-labels="on" aria-pressed="true">On</button>'
        '<button type="button" data-labels="off" aria-pressed="false">Off</button></div>\n'
        '</div>\n'
        '</nav>\n'
        '<div class="room-near" role="dialog" aria-modal="true" aria-label="A work up close" hidden>\n'
        '<div class="near-body"></div>\n'
        '<button type="button" class="near-x">Close</button>\n'
        '<button type="button" class="near-step prev" aria-label="The work before"><svg viewBox="0 0 20 12" aria-hidden="true" focusable="false"><path d="M19.5 6H1M7 .5 1 6l6 5.5"/></svg></button>\n'
        '<button type="button" class="near-step next" aria-label="The next work"><svg viewBox="0 0 20 12" aria-hidden="true" focusable="false"><path d="M.5 6H19M13 .5 19 6l-6 5.5"/></svg></button>\n'
        '</div>\n'
        f'<script src="../../../assets/room.js?v={V}"></script>\n'
        '</body>\n</html>\n')
page = head + body
os.makedirs(os.path.join(REPO, "works/a-better-version/room"), exist_ok=True)
open(os.path.join(REPO, "works/a-better-version/room/index.html"), "w", encoding="utf-8").write(page)
print(len(page), "bytes")
