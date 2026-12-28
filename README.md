# stephenbiernacki — website

Plain HTML, CSS, and a little JavaScript. No framework, no build step, no cookies, no analytics. The one
exception is the box that mints UNBECOMING, which is Transient Labs' own code and loads only when a
visitor opens it (The mint on UNBECOMING, below).
Every page is a folder with an `index.html`, so URLs stay clean (`/works/vestige/`).

## Making a change

The pages are plain files, edited directly: nothing generates them, except A Better Version's three
(the series page, its room, and how it was made), which tools build; change those in their tools, below,
and run them. To change the site:

1. Edit the files. To add a work, see Adding a work below.
2. Run `python3 tools/check.py` and fix whatever it reports.
3. Commit and push to `main`. GitHub Pages puts it online within a minute or two.

`tools/` holds the helpers. The site doesn't use them: they make files for it and check it.

- `check.py` checks the whole site before a commit: every file a page asks for is here, the front
  page's list and wall agree, Previous and Next run in order, every work page has its own share card,
  the `?v=` numbers match, no page says Buy or gives a price, no page but About shows an email
  address (and About shows only the inquiry address), no new text has an em dash, the front page's
  questions still match About, the old addresses still forward to it (About), the front page's search
  data still matches the site, no picture or video carries words inside it, where
  image tools often keep a prompt or settings (Metadata), and the page that shows how A Better Version
  was made can still be reached from the series page, says what the room says, ends on the end text and its two links,
  shows each text excerpt exactly as its file is, and shows pictures that carry nothing but their
  picture (Made), and Transient's files are exactly the ones put here (Mint). `--never` adds words that must never appear on the site; keep such words out of the
  repository, which is public, and give them only when running it.
- `a_better_version.py` builds A Better Version's series page, `a_better_version_room.py` its room, and
  `how_it_was_made.py` the page that shows how it was made. Run them in that order when the first
  changes, since the other two take their heads from it; the third reads its words from the second's
  page. The third's dated notes (every line and caption) are in a list at the top of the tool, and the
  text excerpts it shows are in `tools/how_it_was_made/`; `how_it_was_made.py --files FOLDER` takes new
  pictures and excerpts in, `--stills` cuts the first film's stills, and `--report` prints the page's
  words and its pictures' files.
- `share_card.py` draws a work's share card. `share_card.py --check` shows whether a machine draws
  them exactly as the site's were drawn.
- `site_card.py` draws the site's own share card, from `site_card.html`.
- `loop.py` makes a moving work's loop for the walls.
- `my_hand_without_me_film.py` draws the film on My Hand Without Me's page, from `my_hand_without_me_film.html`,
  and its loop for the walls.

They need Python 3 with Pillow and beautifulsoup4, ffmpeg for loops and for frames taken from videos,
and Playwright with its Chromium for the site's card.

## House rules

- Every line on the site is literally true. What can't be said plainly and truly is left out.
- Plain words, the way Stephen would say them out loud. New text has no em dashes.
- Works are shown whole, exactly as minted, never cropped.
- Links to where a work lives say View ("View on Verse"), never Buy. No prices anywhere. The one exception
  is UNBECOMING's mint, and its price shows only to someone who opens it.
- Anything missing is left out, with no placeholder.
- Only released work appears. No email address appears anywhere.
- Each work's record says how it was made, and names AI wherever it was used, as the statement on About
  promises. Other tools are named as Stephen names them.
- The site's words match Stephen's bio canon, his file of the tagline, the bios and the Statement.
  It isn't kept here, since everything here is public. When the words change here, the canon
  changes in the same sitting; ask him for it.
- Everything here is public: every file, every commit message, and every earlier version of both.
  Write nothing private into any of them, this README included: no name and no value that Stephen
  hasn't put on the site himself, and no list of what is kept off it. Words that must never appear
  on the site are given to `check.py` as it runs (`--never`) and are written nowhere here.
- A link or button that reads as a link and needs a thumb-sized target (Full screen, Show another,
  Close, Copy, Subscribe, Play, the links under A Better Version's work, the room's buttons and
  arrows) gets the target from a layer of its own, a `::before` 12 pixels above and below its words
  (10 in the room), not from padding. The link is then only its words, and the box drawn around it
  on keyboard focus stays clear of the work and the words nearby. A target never reaches onto a
  work or another control: under a work it reaches up only to the work (`.acts` and `.made-line`
  sit 10 pixels below it), and Play's reaches down only to the slider.

## Put it online (GitHub Pages + stephenbiernacki.com)

1. Repository `sbiernacki1.github.io` (public) holds these files at its root, with `index.html` at the top level.
   The site has 386 files, and GitHub's upload page takes fewer than 100 at a time. GitHub Desktop
   (desktop.github.com) has no limit: clone the repository, copy everything in this folder into the
   clone, then Commit to main and Push origin. Later updates go the same way.
   With the upload page instead, go in rounds: first everything except `assets/works` (52 files);
   then, on GitHub, open `assets`, choose Add file → Upload files, and drop in `works` with
   `syntax-synapse`, `unbecoming` and `self-addressed` moved out of it for a moment (88 files); then
   open `assets/works` and drop in `syntax-synapse` (40 files), then `unbecoming` (79 files); then
   `self-addressed` in two rounds: the folder with only its videos, the `.mp4` and `.webm` files (84),
   then, inside it on GitHub, its pictures, the `.jpg` files (43).
   Either way, on a Mac, Finder hides `.nojekyll`. Press Shift-Command-Period to show it, so it goes too.
2. Settings → Pages → Build and deployment → Deploy from a branch → `main`, `/ (root)`.
3. Settings → Pages → Custom domain → `stephenbiernacki.com` → Save (the `CNAME` file may have filled it
   in already). Do this before changing DNS.
4. Namecheap → Domain List → stephenbiernacki.com → Manage → Advanced DNS: remove the parking records, then add
   four A records for host `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`,
   and one CNAME record: host `www`, value `sbiernacki1.github.io`.
5. Back in Settings → Pages, tick "Enforce HTTPS" once it becomes available. Vestige needs HTTPS for the microphone.

`.nojekyll` tells GitHub to serve the files as-is. `CNAME` holds the domain, so it stays set however
the files are uploaded. `404.html` is the not-found page.

Every page links to its stylesheet and scripts with `?v=53` at the end (`assets/site.css?v=53`). After
changing any file in `assets` that ends in `.css` or `.js`, raise that number on every page, so
browsers fetch the new files at once instead of reusing their copies of the old ones for up to ten
minutes. The three built pages read the number from the pages, so build them after raising it, not before.

## Not on the site yet

Every work now has its image or its live link. Anything added later without one is simply left off its page.

The live works load from where they were minted: Vestige, Alien Invasion of Privacy, Untitled (For Jo),
RED HERR1NG (1'M HERE), and Self-Addressed from Verse's servers, except ten of the Self-Addressed works,
which load from Transient's, as all of UNBECOMING does.

## The front page

The front page is the works, with nothing beside them: Stephen's name is at the top, and About is next to it.
The newest opens the page, alone and in the middle, straight and as large as the first screen can show whole
with its title and record, though never wider than its largest copy. The rest follow, newest first, hung by
chance: a different size, place and lean on every visit, with the order always the same (`assets/wall.js`).
Each title is written in the hand and measured from the widths of the drawings it will use, so nothing
overlaps or runs off the page.

After the works, the question that ends each part of the statement sits in a row, in order, and links
to its part on About (`about/#witnessed`, `#remembered`, `#withheld`), which lands with the part's title
just under the header. The three are plain text in `index.html`, in the `asks` section after the list,
word for word as they appear in the statement.

The wall reads the `wall-data` block at the bottom of `index.html`: each work's title, its record line,
its page, and a still about 800 pixels wide. A moving work also has a light, silent loop of its own
frames (640 pixels wide, or the work's own size if smaller, as MP4 and WebM), with its first frame as
the still. Ten works move on the wall: A Better Version, My Hand Without Me, Alien Invasion of Privacy,
Self-Addressed, Ephemeron, UNBECOMING, PANOPTICISM, Process, Untitled (For Jo) and Deathbed. Every loop
starts where the work does. A Better Version's is film 34, the one its page opens on, as minted, from 2 steps up
to 150 and back; its still is the film's cover, the 150-step frame, so its entry also names the film's own first frame
(`first`), which shows until the film plays. The cover shows only where the film can't. Loops play only while they are on
screen, and not at all for anyone whose device asks for less motion. Without JavaScript, the plain
list above the block (`<ol class="index">`) shows instead, so keep the two in step.

A work can also name a larger copy, `big`, with the same keys (`src`, and `mp4`, `webm` and `first` for a
moving work). The wall takes it only where a work hangs more than 820 of the screen's own pixels wide, counting a
sharp screen as two for one, so a phone always takes the light copies. Most are the copies the works' own
pages use, A Better Version's film among them. Vestige's is a still 1600 pixels wide, made from the original with its colors converted to sRGB.

`/works/` forwards to the front page, so old links still land on the works.

## A work's page

The work sits in a frame on the left, inside a thin edge. In a series, a line above the frame names the
work showing and says "3 of 20" beside Show another; a single work's frame stands alone, since its
title is beside it. Beside the frame: the title, the words, the record, and the links. On a wide
screen the frame stays in view while the words are read.

Under the frame, Full screen shows the work alone on the page's own light, as large as the screen
allows and never cropped (`assets/view.js`). On a computer, Android or an iPad the work leaves the
browser's frame entirely; on an iPhone, where true full screen is kept for videos, it fills the browser
window. Close or Esc comes back. In a series, Show another and the arrow keys still step through. It is
the same for every work, whatever it is made of, and there is no Open in a new tab, even for a live
work. On a computer Full screen appears while the pointer is over the work; on a phone it is always
there, under the work, never on it. There is no download button: the frame shows display copies, and
the minted originals are one link away under each work.

Once a visitor has been with a work for a full minute, a line appears below its title and words: "You
have been with Deathbed for a minute." It then goes up a minute at a time. Only time with the page in view
counts, nothing is stored, and the count ends when the page closes (`assets/light.js`).

A work that asks something of the visitor says what in one line under the frame, in pencil:
Vestige's "Tap or click to start. The work listens through your microphone.", Alien Invasion of
Privacy's "Tap or click a camera to open it.", and UNBECOMING's "Move a cursor or finger over the
work." In a series the line belongs to the works it is true of (an entry's `note` in its `series-data`)
and shows only while one of them is in the frame: UNBECOMING's live works have it, its five GIF
versions don't. A Better Version uses the same place for each kind's words (below).

Attestations carries each work's own words, copied exactly from the description in its token (only
the apostrophes are set the site's way). Nothing of it shows under the frame: the whole attestation
is beside the work, folded until asked for under Show the full attestation for, and the name of the
work in the frame. It opens with the work's first sentence, then the measurements, the presentation,
and the check. Words that belong to one work carry its slug (`data-work="fresnel"`) and show only while
that work is in the frame (`assets/series.js`). Each check names its original file, and the file name
downloads it from `assets/works/attestations/originals`: the ten minted originals, each the same file,
byte for byte, as its token's image (the SHA-256 in its metadata). Copy, under each check, copies the
instruction and the line together, ready to paste (`assets/copy.js`). Run on these files, every check
prints exactly the line its words promise. If a token's description ever changes, change its words here
to match.

Under a series where every work has a picture here, the whole series hangs on a wall, by chance: the
order, the sizes and the places are new on every visit (the front page keeps its order, newest first).
A tap on any work opens it in the frame. A moving work hangs as a light, silent loop of its own (an
entry's `loop`: 640 pixels, MP4 and WebM, with its first frame as the still). It plays only while it
is on screen, and not at all for anyone whose device asks for less motion, and its files load only as
it nears the screen. A live work hangs as a picture chosen for it: an
entry's `still`, like RED HERR1NG (1'M HERE), or its `loop`, like Self-Addressed's 42, made from its
token thumbnails (0x01's loop is also the front page's).

UNBECOMING's 26 each hang as the GIF the work shows. A live work shows its initial state first, FOG
or FRACTURE, as its token's metadata on Transient names it; the five whose owners chose a GIF version
show that GIF. The loops are made from the GIFs in Stephen's UNBECOMING folder, each the same file as
the one the minted work loads, and fissured's loop is also the front page's. Owners can switch
versions at any time, so when one does, that work's entry and its loop need changing to match.

The page opens on film 34 (`FIRST` in `tools/a_better_version.py`, which the page carries as `data-first`),
unless the address names another. It keeps its number, 34 of 48, because the room and every link use the same
ones. The front page plays the same film and the share card shows its 150-step frame. To open on another:
change `FIRST`, make that film's light copies (`better-N-640.mp4`, `.webm` and `-640-poster.jpg`, its first
frame) and the two stills named `a-better-version-…-poster.jpg`, change the entry in `wall-data`, and change and draw
the card (`tools/share_card.py`). `check.py` says so if the three don't agree. How it was made still
follows film 1, whose files it shows.

A Better Version has four kinds of work, in the order they are meant to be seen: 48 films (A Better
Version of), 48 varnished stills, three condensed films and one latent film. The films and the
varnished stills share one order, so each film and its varnished version sit in the same place in
their kinds (`#better-7` and `#varnished-7`). Show another follows one image through the kinds
(`data-path="through"` on its figure): a film, its own varnished version (the entry with the same
`pair`), the condensed film of the same `model`, then a film of the next model. The models take
turns, each going through its own films in order (films 1, 17, 33, 2, 18, 34 and on), and once all
three have had their turn the latent film comes, every tenth click: the seal of the one prompt
all three were given. Full screen's left arrow walks back the same way. The number beside the title counts within the kind
(7 of 48), so a film and its varnished version share it. Below the work and its words, the four kinds are named in that order,
each with its count (48 films, 48 stills, 3 films, 1 film), and nothing hangs until one is chosen: a
tap hangs that kind's works below, by chance like any series, and a second tap takes them down. The
kinds are buttons with `data-kind` in the set; with them there, wall.js hangs one kind at a time,
from the entries whose `kind` matches. Over each kind's name is one of its works, chosen by chance
on every visit (a film by its cover); a film and its own varnished version, entries that share a
`pair`, are never shown there together. Each kind's own
words, as minted, sit under the frame in pencil, like the label beside a work on a wall: its line,
then its spec line. The films' line is shorter than their tokens': the words beside the frame already say
how a film is made, so it gives only its length and its steps. They show while one of its works is in
the frame: they carry the kind
(`data-work="varnished"`), and each entry names its `kind`. The words beside the frame are the
series' own. View on Verse goes to the work in the frame on Verse
(an entry's `view`, on the link marked `v-view`), by its token: it was minted on Transient Labs, and
Verse shows each token at verse.works/items/ethereum/ with the contract and its ID. The token IDs run the kinds
in reverse: A Latent Version of is token 1, A Condensed Version of 2 to 4, A Varnished Version of 5
to 52, and A Better Version of 53 to 100, so a film's token is its varnished version's plus 48. The
films hang as their covers, the 150-step frames, not as loops, so their wall stays light.
The films and the condensed films play as copies 1152 pixels wide, every frame kept (H.264 at CRF 29,
`-preset slow`); the latent film is small enough to play as minted, byte for byte, with its cover as
the poster. Everything was made from the files as minted, and the files here are named only by kind
and place (`better-7-1152.mp4`). "See all 100 works as an exhibition" goes to the room from two places:
under the work, at the left of the line where Full screen appears, always there, on the first screen of a
phone or a computer, and staying in view beside the words on a wide screen; and beside the set's heading.
Full screen leaves it out, so the work is alone. The link says what the room is, an exhibition, in the
site's literal voice; "room" is the room's own picture of itself and stays inside it. Where a phone is too
narrow for the link on one line beside Full screen, it takes two even lines.

"See how it was made" goes to the page that shows how the series was made, from one place: under the
work, after the link to the room, and out of Full screen with it (`MADE` in `tools/a_better_version.py`
puts it there, and `check.py` expects it). The two links share a line where both fit beside Full screen,
which takes a column 511 pixels wide, and sit one under the other where they don't: on a phone held
either way, and in any window narrower than 548 pixels or shorter than 460. Side by side they are 18
pixels apart, the space the line keeps before Full screen. That is what puts all three on one line at
1024 pixels across, where the two columns begin and the work's is 513 pixels wide, with under 3 pixels
to spare; a scrollbar that takes its room from the page, as on Windows, puts one link under the other
again there, up to 1037. One under the other on a narrow or short screen, each link's target stops
halfway to the other, so a thumb that lands between them gets the nearer one. These numbers come from
the words in their type (12-pixel Fragment Mono, 7.416 pixels a character): if either link's words
change, measure again and move the two numbers in `site.css` (under the work).

## A Better Version, in one room

`works/a-better-version/room/` hangs all one hundred works at once, on walls drawn to scale, the way they
would hang in a museum. It is its own experience: museum-red walls on a dark floor, plain cream sans-serif
lettering, none of the site's header, footer, fonts, or colors, and its own stylesheet and script
(`assets/room.css`, `assets/room.js`). One link leads out, back to the series page, and says where it goes
for anyone who comes to the room first: ← A Better Version at stephenbiernacki.com. The series page links
in under the work and beside the set's heading (See all 100 works as an exhibition). The walls never
change color.

Its words are the X thread that introduced the series, as posted, less two clauses that only make sense on
X (the seed the two posts' pictures share, and where the models' names come from) and the word "new", which
was true the day it was announced. The entrance wall carries the name, the title, and the thread's first post. When you walk the room (One wall, Up close),
By kind gives each later post a wall just before the works it describes (on a phone, a wall each; on a
wide screen, where the condensed films and the latent film hang on one wall, their two posts share the wall
before it), and the room ends on its last line, alone, "Everything you're looking at is a better version
of"; By model and In pairs end on that line too. Everything is an overview, too far away to read them, so it leaves those walls out.

The bar at the bottom offers Hang, See, and Labels. Hang: By kind (the films, then the varnished stills, then the
condensed films and the latent film), By model (each model's 16 films, its condensed film, and its 16
varnished stills together, the latent film on a wall of its own), or In pairs (each film beside its
varnished still, a model to a wall with its condensed film, the latent film apart); a link ending in
`#by-model` or `#in-pairs` opens on that hanging. See: Everything (the whole room at once), One wall (a
wall at a time, each as large as the screen allows, the next a swipe, an arrow key, or a turn of the
wheel away), or Up close (the walls at full height, to walk along). A screen too narrow for the long walls
(under 700 pixels across, a phone) gets shorter walls, one group to a wall, and opens on One wall;
anything wider opens on Everything. Walking (One wall, Up close), a line under the walls says which wall
you're at, of how many (3 of 15), with an arrow either side that steps as an arrow key or a swipe would;
the arrows are drawn, not typed, so they sit level with the count in any typeface. Labels: On as the room
opens, or Off for the works alone. The labels are the names of the kinds, lettered on the walls in the
regular weight. The entrance wall and the thread stay either way, and screen readers always hear each
group's name. Chance sets the order once a visit, one order a model, so each film and its varnished still
hold the same place in their groups, and In pairs keep it.

Every wall is composed in its middle. A label stands one gutter (12 cm, the space between the films)
above the works it names, and the label and the works together sit halfway between the top of the wall
and the floor, measured from the top of the label's capitals to the bottom of the works, so there is as
much wall above as below. All the works on a wall share one middle line, whatever their size. With Labels
off, the works alone sit in the middle. The entrance wall and the thread's walls hold their words in the
middle the same way, from the first line's capitals to the last line's baseline. In One wall and Up close
the walls sit in the middle of the room above the walking line. Measured in Chromium in every hanging,
every way of seeing, and Labels on and off, at the sizes of two phones, a tablet, a laptop, and a computer:
every wall, every block of words, the walking line's count, and a work up close, each within a tenth of a
pixel.

The models go unnamed: their Model traits appear nowhere on the room, and the space between the groups is
enough. Screen readers alone hear them, as the first, second, and third model in token order (films 53 to
68, 69 to 84, and 85 to 100). A work opens up close in the room, larger and still on the clock, with its
kind, its place in the kind (7 of 48), and View on Verse for its token; In pairs it opens with its pair,
each with its own link. The work itself sits in the middle of the screen, level with the arrows, its
caption hanging below. Arrows or a swipe walk to the next in the order they hang, and Close or Esc
returns. A new tab still opens a work on the series page (`../#better-7`).

Every film runs on one clock. A film is 296 frames at 24 a second, and the condensed films and the latent
film are 64 times that long (18,944 frames, 13 min 9 s). Each film shows the moment the visitor's clock
gives it, eased a little faster or slower when it drifts and moved when it's far off, so the films start
over together and the latent film changes color each time they do: it holds each color for exactly one
film, and the condensed films give each of the seal's 64 characters a turn one film long. So every copy
here keeps every frame; check a new copy's frame count before it goes up. The wall right around the latent
film glows with its color at that moment, as light from a screen does: a bright color glows, a dark one
casts nothing. The latent film holds one flat color a turn, so its 64 colors are in the room's data (`lit`,
read from the film with ffmpeg in BT.709; `litStill` for its still), and the glow takes this turn's color
from the film's own time, or the clock while it loads. Nothing reads the film's pixels, and only the glow
is restyled, once a turn (`--lit` on the glow alone).

The 48 films play from one film that holds them all, `room-films.mp4` (1856 x 960, each film whole in a
tile of 216 x 144), and each is drawn into its place: one film to fetch and play instead of 48, so a phone
can keep up and the films can't drift apart. `room-films.jpg` holds their 150-step frames and
`room-varnished.jpg` the varnished stills, the same way. `tools/room_media.py` makes all three from the
copies here; run it again if any of them change. The condensed films and the latent film play from their
own copies. Only what is on screen plays. While the walls move (a swipe, an arrow, the wheel), no long film
starts, loads, or jumps, so the movement has the phone to itself; 160 ms after they stop, the long film on
screen starts in step with the clock, and 600 ms after that, if they haven't moved again, the long films on
the walls either side load their first bytes (`preload="metadata"`, no seeking), so they start quickly when
you reach them. The walking line reads where you are from the scroll position alone; the walls' centers and
the view's size are kept whenever the room is laid out, so nothing else is measured while the walls move. With reduced motion, the films show their 150-step frames and the long films their stills.

From outside, the page calls itself an exhibition, in the site's literal voice: its title is "A Better
Version, as an exhibition", its description is "All 100 works of A Better Version, shown together as an
exhibition.", and the series page's links say "See all 100 works as an exhibition". The room is its own
picture of itself, and the word stays inside it.

The room's card shows `room-1600.jpg`, its three long walls hung by kind with their stills
(`a-better-version-room` in `tools/share_card.py`), under the title "A Better Version, as an exhibition".
The picture is the room as it opens on a wide screen with reduced motion (1680 x 1050, the walls after the
entrance); draw it again when the room's layout changes, then the card, and raise the card's `?v`. A page within a work's asks for a card of its own,
`<work>-<page>.jpg`, or for its work's. The page itself is built by `tools/a_better_version_room.py` from the
series page's head (its meta and icons), with nothing of the site's around the room.

## A Better Version, how it was made

`works/a-better-version/how-it-was-made/` shows how the series was made, as dated notes, each with the
files it has to show. It is documentation, not a work, and a regular page of the site: its header, its
type, its width, and the series page's share card. `tools/how_it_was_made.py` builds it; `assets/made.js`
runs it; its styles are in `site.css` (how it was made).

Top to bottom: the room's entry text, less its first sentence, which says what the link and the title above it
have said; its film text and the first film, with its count and slider; the
notes, 25 of them, oldest first; the series page's credit line; and the room's end text, alone, last,
with no period. Nothing else: no other sections and no block of numbers.

**The notes.** An entry is its date (the site's small text), one line (in the hand, the page's body
text), and then what it shows, in order, each thing with its caption under it in the small text. Every
line and caption is in one list, `NOTES`, at the top of `tools/how_it_was_made.py`, as Stephen drafted or
rewrote it: change the words there and run the tool. Taking out an entry, or one thing from what an entry
shows, touches nothing else. Add no words of your own to the page: if something seems to need explaining,
tell Stephen. Straight quotes and apostrophes in lines, captions, labels, and alt text are set curly, as
the page sets its other words; a file's name in a caption goes between backticks in the list and is set
in the monospace. In lines and captions a time stays on one line with its am or pm (9:58 pm), and a length
in minutes and seconds stays together (13 min 9 s): the tool does this as it builds, the words are not
changed, and nothing inside a text excerpt is touched. What an entry can show:

- **A picture.** It fills the column (860 pixels at most, the first film's width) and links to its
  full-size file, which is the file Stephen attached, byte for byte, in
  `assets/works/a-better-version/made/`. Beside it are web sizes made as the site makes its stills (800
  and 1600 pixels wide, JPEG, quality 90, progressive, never enlarged), and the browser chooses. The
  first-film sheet and the two page captures are never shown under 1600 pixels, because their detail
  matters. No lightbox, no carousel, no hover effect: the link opens the file. Alt text says what the
  picture is in its caption's words; a lone picture's alt is its caption. Each has the site's hairline
  round it but the first-film sheet (`edge=False`): its own ground is the page's night paper, so at
  night it sits on the page with nothing round it, and by day it is a dark sheet on the light page.
  The three Oct 25 drafts have none either (`row(..., edge=False)`): two are black, as they were made.
- **Pictures in a row.** Two or three sit side by side from 768 pixels across and one above the other
  below that. Each can have a label under it (My Mac, The rented H100); the caption is under them all.
- **A row of more than three.** A rule for this page from now on: such a row does not stack on a phone.
  From 768 pixels across its pictures sit side by side in one row. Below that the row scrolls sideways,
  one picture at a time, each picture 86% of the column so that the edge of the next one shows and it is
  clear there is more; at the end the edge of the one before shows instead. No arrows, no dots, no
  counter, and nothing that moves by itself: the row is the browser's own sideways scrolling, made to
  rest on a picture (`.made-reel` in `site.css`), so a finger and a trackpad move it as they move anything.
  While it scrolls, `made.js` makes the row a stop for Tab, named by its caption, and the Left and Right
  arrows, Home, and End move it one picture or to an end; the pictures' own links can be tabbed to as
  well, and each comes into view as it is reached. Labels, links, web sizes, and alt text are as in any
  row.
- **The 369 by 1 picture.** The file itself, stretched to the column and 48 pixels tall with
  `image-rendering: pixelated`, never resampled; it has no other size and no link.
- **The two 65 by 17 pictures** (the 1,105 under Oct 19, the 179 still standing under Oct 25). Shown
  the same way, as wide as the column, keeping their proportions, so each pixel is a hard-edged
  block. In the 179's, a dropped image is clear, and the page's paper shows through by day and night.
- **The sixty-four layers (Nov 22).** The file itself, as wide as the column with no hairline and its
  edges kept hard at any size (`image-rendering: pixelated`), never resampled; it links to itself.
- **A text excerpt.** The attached file's contents in a plain `pre` block in the monospace: every
  character and every space as in the file, including each line that is only an ellipsis, with no
  coloring, no line numbers, and no frame. The files are in `tools/how_it_was_made/`, and are never
  corrected, completed, re-indented, or reflowed. A long line scrolls sideways inside the block (and then
  the block can be reached with Tab and scrolled with the arrow keys); only the plan sentence may wrap.
  The font would join some pairs of characters (two equals signs become one long one), so that is turned
  off in excerpts. It has no arrow, so the two arrows in the films script are drawn from the device's
  own monospace.
- **A short film.** In the first film's frame (860 pixels at most, never cropped), under its poster
  until it plays. It follows the long films' rules: it loads and plays only while it is on screen, silent
  and looping; a tap holds it or plays it; with reduced motion it waits for a tap; without JavaScript it
  has the browser's own controls. It keeps its own time, apart from the long films' clock. The film and
  its poster are the attached files, byte for byte, in `made/`; neither is resized or encoded again. Its
  alt text is its caption. The one there now runs 17 seconds and holds one flash, three frames long.
- **One of the four parts the page already had,** each once: the seal box, whole (its sentence, Type a
  sentence., the 64 places, and the line under them); the film's 150-step frame beside its varnished
  version; the three condensed films; and the latent film. The last three keep the room's words that
  went with them, word for word, as their captions (the print text, the condensed text after its first
  sentence, and the latent text): the tool reads them from the room page's data each time it runs, and
  `check.py` (Made) says so if the room's words change and this page hasn't been built again. The three
  condensed films keep the page's full width; everything else keeps the column.

To take in new or changed files: `python3 tools/how_it_was_made.py --files FOLDER`. It copies each picture
the notes name as it is, makes its web sizes, copies a film and each text excerpt byte for byte, and
prints what each picture carries besides its picture. The attached pictures carry no metadata, and the web
sizes are saved with none; `check.py` (Made) reads every file in `made/` and fails on any EXIF, XMP,
comment, color profile, or content-credential block in a JPEG, any text chunk in a PNG, or any tag, XMP,
or date in a film, and it compares each excerpt on the page with its file, character for character. Use only the files Stephen attaches for this page and
what is already in the repository. `python3 tools/how_it_was_made.py --report` prints the page's words in
order and each picture's files, for reporting back to him.

The only other words are the labels at the top of the tool (the count, Play, 150 steps, Varnished, the
seed, Type a sentence., and the line under the places), and for screen readers the page's name, the
slider's label (Steps), the series page's own descriptions of the works, and first, second, and third
model for the condensed films. No timeline graphics: no line, no dots, no icons, no counters, no headings
inside the notes, and nothing that moves but the films. The page shows what Stephen gives it and nothing
more: his lines and captions, the files he attaches, and the room's words. That holds for its code, its
alt text, and its files' names as well. The models are the first, second, and third model, as in the room.
Say pair or counterpart.

At the top, A Better Version, in the small text the dates use, links back to the series page, and under it
the page's title, How it was made, is set in the hand as a work page sets its title. The entry text is
plain words. The tab reads A Better Version, how it was made, by Stephen Biernacki. The end text is the page's last line of text. After it come the series page's two
ways on, set as the series page sets its two: See all 100 works as an exhibition (to the room) and Back
to A Better Version. Side by side where both fit, one under the other where they don't (a column
narrower than 449 pixels), each target stopping halfway to the other. The page has no footer, the only
regular page without one; its color still follows the visitor's clock. The series page links to it
under the work, after the way into the room: See how it was made. No other page links to it.

**The first film and its count.** The film is 296 frames at 24 a second. Counting from 1, frame n shows
the whole image made in n + 1 steps, up to frame 149 (150 steps); after that, frame n shows 299 - n steps,
down to 3. Never say that the film shows one image forming: each frame is the whole image made again at
that step count. The count under the film must be the count of the picture beside it, exactly, so a
picture and its count are always set together, from one reading:

- The film itself stays in the page out of sight, and each of its frames is drawn onto a canvas. Where the
  browser can hand over a frame with its own time stamp (`VideoFrame`), that frame is drawn and counted
  from its stamp. The film's clock (`currentTime`) is a frame off the picture on screen more than half the
  time in Chrome, so only a browser that gives nothing better is counted by it.
- The slider (a real range input, 2 to 150) holds the film on a step. It follows the film while it plays;
  a press, a drag, or an arrow key holds. Once the film has been playing and its stamps have proved true
  (twelve frames stamped exactly on the film's frame times, and never one between them), a hold goes to that frame of the
  film (aimed at the middle of its time), reads the stamp of the frame that arrives, and draws it only
  if it is the frame asked for; so a held frame is the film's own, in the film's own tones, and nothing
  more is fetched. The film has a keyframe only at frames 1 and 251, so a hold near 150 steps takes
  about a fifth of a second, and less lower down.
- Otherwise the hold shows that step's still, exact by its name: before the film has played (reduced
  motion, or a phone that won't play a film until it is tapped, as an iPhone in Low Power Mode), in a
  browser that doesn't stamp frames or stamps them with a clock's reading, or if the film doesn't come to
  rest on the frame asked for. The 149 stills are `assets/works/a-better-version/better-1-steps/002.jpg`
  to `150.jpg` (23 MB in all, fetched one at a time and only when shown), cut from the film here by
  `python3 tools/how_it_was_made.py --stills`; cut them again if the film's copy changes.
- Play (a word, shown only while the film is held) resumes from the step on screen. A tap on the film
  holds it or plays it. Off screen, the film pauses.
- Under a finger the knob looks the same but has 44 pixels to take hold of, since a phone's slider moves
  only by its knob; the slider reaches 12 pixels into the page's margin each side so the knob still travels
  from one edge of the film to the other. A finger holds the film only by touching the knob, so one
  passing over the line on its way down the page doesn't stop it; a mouse holds it by pressing anywhere.

Tested in Chromium, reading the canvas beside the count: playing, held by keys, by a drag, and by a tap,
on a phone's and a computer's screen and with the processor slowed, the count was the picture's in every
look, and with stamps taken away, made into clock readings, or with no frame callbacks at all, every hold
was exact from the stills. In that last case alone (a browser with neither stamps nor frame callbacks),
the running count can be a step off while the film moves; held, it is exact. Safari is untested here.

**The pair.** The film's 150-step frame (`better-1-800.jpg`) beside its varnished version
(`varnished-1-800.jpg`), side by side from 768 pixels across and one above the other below that, labeled
150 steps and Varnished, with Seed 812732919 under both, and the room's print text as the caption.
Nothing moves and nothing slides.

**The seal.** A box labeled Type a sentence., and under it 64 places, 16 across and 4 down, drawn before
anyone types and empty until they do. At every keystroke the places show the SHA-256 of exactly what is in
the box (its UTF-8 bytes, nothing trimmed), as 64 lowercase hex characters, worked out in the page by a
small function of its own, checked against known answers and ten thousand others. An empty box leaves the
places empty. The line under them, "Nothing you type leaves this page.", has to stay true: the script
asks only for the film and its stills, stores nothing, and never touches the address; the box is not in a
form, keeps no history (`autocomplete="off"`), and has spelling help off (`spellcheck="false"`), because
some browsers send what they check to a server. The page also carries a Content-Security-Policy that
refuses every request a script could make (`connect-src 'none'`) and every file from another site, so even
a script added later could not send anything; `check.py` (Made) keeps that rule in place. If an embed
or an outside file is ever wanted on this page, that policy must change first, and the line with it.
No example is filled in, and there is no copy or share button.

**The long films, and the short one.** The short film in the notes is run by the same part of `made.js`
as the long films, and differs in one thing: it is never moved to their clock, and never starts it.

The three condensed films, in a row from 768 pixels across, and the latent film load
and play only while they are on screen, silent. They keep one clock, started by the first of them to play,
so the three change in the same moments and the latent film turns with them; one that falls behind is
eased or moved to the clock, as in the room. A tap holds one, or plays it.

**Reduced motion.** The films wait for a tap: the first film shows its poster (its first frame, 2 steps)
with Play, and the slider works from the stills; the long films show their stills until tapped.

**Without JavaScript** the words, the pictures, the excerpts, and the films are there (the first film
plays; the long films have the browser's own controls); the count, the slider, and the seal box are left
out.

## Adding an image or a live work

Live embed (inside the frame, `<div class="frame">`, on the work's page):

```html
<iframe src="ARTWORK_URL" title="Vestige" allow="microphone" loading="lazy" referrerpolicy="no-referrer"></iframe>
```

Only Vestige needs `allow="microphone"`. If a work is a single self-contained file, put a copy in
`/art/` and embed that instead: the page then makes no requests to anyone else's servers.

Some live works set their size once, as they open, and never again: everything made with the same
p5 tool as UNBECOMING, Untitled (For Jo), and RED HERR1NG (1'M HERE), which calls
`createCanvas(windowWidth, windowHeight)` and has no `windowResized`. Full screen would leave such a
work at its first size in the middle of the screen. So it opens at the size it has in Full screen and
is scaled to fit its frame (`view.js`), and Full screen shows it at its own size at once, with nothing
reloaded. Mark the iframe `data-fit`, with its address in `data-src` instead of `src`, and repeat the
plain iframe in a `<noscript>` after it, as on the Untitled (For Jo) page. `data-fit="800"` keeps the
work no wider than 800 pixels, for a work whose pictures stop growing there (UNBECOMING's GIFs are
800 by 800), so it never opens with a margin around them. In a series, the entry's `fit` does the
same: `"fit": 800`, or `"fit": true` for no limit.

Still image (same spot): put the file in `/assets/works/` and use

```html
<img src="../../assets/works/FILENAME.jpg" alt="Short plain description" loading="lazy">
```

The `--ar` value on the frame's holder, `<div class="stage">`, sets the frame's proportions; change it to
match the image (for example `--ar: 4 / 5; --arn: 0.8`).

Every page with more than one work, like Attestations, uses one frame: `<figure class="viewer series">`, with the works
listed in its `series-data` block in order (title, image paths, size, description). `assets/series.js`
opens on the first work, or on the one the figure names in `data-first`; "Show another" or a tap on the
image steps to the next one and starts over after the last. The address follows along (`#fresnel`), so a single work can be linked.
Without JavaScript, the first work shows, from a `<noscript>` in the frame; the frame's rules reach
it there too, so it keeps the work's proportions. Images are shown exactly as minted, never cropped.
Big ones have two sizes: 1600 and 800 pixels wide.

A series can also hold live works, like Self-Addressed: each entry has an `embed` link to the minted
file instead of image paths, and plays in the frame. A tap on a live work belongs to the work, so only
"Show another" steps. Each step makes a new frame, so the browser's Back button still leaves the page.

A series can mix stills and live works, like RED HERR1NG. On the stage, `--arn` (width over height)
keeps the frame within 74% of the screen's height, and `--live-bg` is the color a live work's frame
shows while it loads. A live work that looks just like its still can rest under it, like RED HERR1NG
(1'M HERE): with `cover` in its entry, the frame shows the still while the work loads beneath it,
then the work's own full-size image once that has loaded from where it was minted (the still's
`full`, an https link). The picture lifts once someone clicks, taps, or tabs into the work, so the
frame never waits on the servers the work loads from. A still that is small enough is served as the
original file, in one size. A still can also load from where it was minted, with an https link as
its `src`: five UNBECOMING owners chose a GIF version of their work, and those show that way,
filling the square. A moving work too heavy to show as minted plays as a silent, looping video of
the same frames, with its first frame as the poster: Deathbed's minted GIF is 188 MB, and its video
is about 3.5 MB.

## Adding a work

Copy any folder in `/works/`, rename it, and edit the title, the record lines, the media, and the text.
Add it to the front page twice: a row in the list where it falls by date, newest first, and an entry
in the same place in the `wall-data` block with its still (and its loop, if it moves). The wall hangs
the works in the block's order. The first in the block opens the page, so a new work needs a larger copy
too (`big`), begun at the same frame if it moves, with its width as `w`: the opening never hangs it wider. Then update the Previous/Next
links on its neighbors.
The last work's Next link goes to About, so a walk through the works ends there.

Give it a share card: add a line for it to `CARDS` in `tools/share_card.py` and run
`python3 tools/share_card.py <page>`. Its page asks for the card as the others do, with `?v=2`,
and with an `og:image:alt` that describes the picture: the title of the work shown, then what
it shows. A moving work's loop for the walls comes from `python3 tools/loop.py`. Then run
`python3 tools/check.py`.

Every work with a page is on the front page, and only those: the rest of what is minted is a link
away on About (Verse, Objkt and the others).
A page with no words (Ephemeron, Process) simply has none: the frame and the record.

## About

The menu has two links, Works and About. About is everything that isn't a work: a portrait, a bio of three
sentences, the statement, and the links (Social, Art, Email). It replaced two pages, Statement and
Elsewhere, on December 28, 2026.

The menu sits at the right, on one row with the name. The name is a different width each time it is drawn, so a
menu beside it stood in a different place on every page. Below 360 pixels wide it goes under the name.

The menu stays at the top of the window, so a page slides under it. The line beneath it marks where, and is
there only once the page has moved.

The page is in the order a phone shows it: portrait, bio, statement, links. From 60rem the statement has the
wide column to itself, so it still ends on its own question, and the rest stands beside it. On a tablet the
bio sits beside the portrait and the three groups of links side by side. A link's note (`verse.works`) sits
beside it, or under it where the column is too narrow for the widest the hand can draw the longest pair.

The statement opens with three sentences on the one idea its three parts share.

The page speaks in the first person throughout, the bio included. The bio is the first three sentences of
Stephen's longer one, turned from "he" to "I"; the rest of that one would repeat the statement. The longer
one is in his bio canon, for anyone who asks for a bio. The front page's search data says the same words in
the third person, and `check.py` keeps the two in step (Search).

`statement/index.html` and `elsewhere/index.html` only forward to About, to the same place a link asked
for (`/statement/#withheld` goes to `/about/#withheld`), so links shared before the change still work. Keep
both, and keep the six places those links can name: `witnessed`, `remembered`, `withheld`, `social`, `art`
and `email`.

## Collecting

At the top of the Art links, About says in Fragment Mono, like the page's other descriptions: "You can
collect my work on these sites." It is the only place the site says
the work can be collected, and it stays true whatever sells, so it never needs changing. The work pages
say nothing about what is for sale: their links say View, because a listing can sell or end without the
site knowing. UNBECOMING is the exception while it is still being minted.

## The mint on UNBECOMING

UNBECOMING is 51 works, minted one at a time. Under "View on Transient Labs" its page has a line, "Mint one
of the rest". It opens the mint in place, in Transient Labs' own mint box, set in the site's type and in
the colors of the hour. `/works/unbecoming/#mint` arrives with it open: that is the link to share. Without
JavaScript, the line is a link to the same mint on Transient's site.

Nothing of it is loaded, and no one new is asked for anything, until a visitor opens it. From then on the
box is Transient's code. It reads the count and the price from the Base network (through PublicNode), the
other networks a visitor can pay from and the price in dollars from Relay and Transient, and the
presale's list from Transient, and it remembers in the visitor's own browser which wallet was used. The
site itself still stores nothing and sends nothing. If the box can't load, its place says so after 20
seconds at most, with the link to Transient, and if the network comes back the box appears.

- `assets/transient-1.15.3/` is Transient's released package, `@transientlabs/tl-embeds` 1.15.3 from npm, its
  `dist/cdn` folder and its license (MIT). It is kept here, as its manual allows, rather than loaded from
  elsewhere, so that what visitors connect their wallets to can't change unless this repository does. Every file is
  as released but one: `index.css` is without its first two lines, which ask Google for two fonts
  the site doesn't use. `check.py` holds a fingerprint of the whole folder (`MINT_IS`). To take a newer
  version, put it in a folder with its own number, take out the two lines, change the folder's name in the page
  (`data-from`) and in `check.py`, and change the fingerprint; then try a whole mint before it goes live.
- `assets/mint.js` turns the line into a button, loads the box, says the box's count in the page's own "26 of
  51 minted" while it is open, and takes away the sentence above the box once the last work is minted.
- `assets/mint.css` gives the box, the list of wallets, and the reveal after a mint the site's type and
  colors.
- The element in the page is the one Transient gives for this mint, unchanged.

The site has no WalletConnect ID, so on a phone's own browser the list of wallets has only MetaMask and
Coinbase Wallet. Without an ID, MetaMask's entry would lead nowhere from a phone, and on a computer
without its extension it would wait for a code that never comes. So on a phone it opens this page inside the
MetaMask app (`mint.js`), and on a computer it shows a code that does the same on the phone that scans it
(`mint.css`, `assets/mint-metamask.svg`). Any other wallet works from its own browser. To add an ID, put it
in `mint.js` as `walletConnectProjectId`, beside `appName`, and take out those two.

When a work is minted, add it: its entry in the page's `series-data`, its loop (Adding an image or a live
work), and the count where it is written out (on the page, "26 of 51 minted", "1 of 26", and "All twenty-six";
on the front page, its line in the list and in `wall-data`). When the last one is, take out the line, the
box, and the two tags that load `mint.css` and `mint.js` from the page, and delete those two, the code, and
Transient's folder.

## Updates by email

The links on About end with Updates: an email field and Subscribe. The updates are Stephen's HEY World
(world.hey.com/sbiernacki): he publishes by sending an email from HEY, each update goes to the
subscribers by email and stays public there, and HEY World keeps the list. Tested on November 14,
2026: Subscribe leads to HEY World's "You're almost done" page, HEY World emails a confirmation link,
and only a confirmed address joins the list; the confirmed page offers Unsubscribe, and HEY World lets
Stephen choose which posts go to the list (every post is on the web). The
form is a copy of the one on his HEY World page, sending the same field (`subscriber[email_address]`)
to the same address (`https://world.hey.com/sbiernacki/subscribers`), with no script, so nothing
leaves the page until Subscribe is pressed. HEY World's reply opens in a new tab, so About stays
where it was (a screen reader hears "opens in a new tab"). HEY World offers no form for other sites, so this copy is
not an official feature: if HEY World changes its form and signing up here stops working, replace the
form with a link to world.hey.com/sbiernacki, which is already the word Updates above it.

## The portrait

About opens with a photo of Stephen, captioned Self-portrait, 2026: the year he took it. On a phone it comes
first; on a computer (60rem and wider) it stands to the right of the statement, level with its first line.
The files are
`assets/portrait/stephen-biernacki-720.jpg` and `stephen-biernacki-1440.jpg`: the same 4:5 crop of his
black-and-white photo at two widths, saved without the camera's details (no date, place or device). To
change the photo, save the new crop at those two names and sizes, again without the camera's details, and
put the new photo's year in the caption.

## The inquiry address

About lists stephen@stephenbiernacki.com under Email, as Inquiries. It is an alias: Namecheap
forwards it to Stephen's own inbox (Domain List, then Manage, then Redirect Email), so his own address
stays off the site. It appears on About and nowhere else, and `check.py` lets no other address
onto any page. If the alias starts drawing spam, add a new one in Namecheap, put it on About and
in `INQUIRIES` at the top of `check.py`, then delete the old one.

## Search data

The front page's head carries a few lines for search engines (`application/ld+json`, schema.org): the
site's name, and Stephen as a person, described by the bio on About in the third person, pictured by the
portrait, and linked to the profiles listed under Social and Art on About. They say nothing the site doesn't
already say. When the bio, the portrait, or those links change, change these lines to match;
`tools/check.py` reports any difference (Search).

## How the handwriting works

`assets/hand.js` runs on every page load. Stephen Hand keeps between one and ten drawings of each
character, and the script picks one per letter: every drawing kept in the font is equally likely, and a
character never repeats the drawing it used last. Every visit is written out fresh. Nothing is stored or
sent. Screen readers and copy/paste get the plain text. Without JavaScript, the font's own built-in
cycling takes over. The last two words of each handwritten paragraph are kept on one line, so no
paragraph ends on a single word.

The table at the top of `hand.js` lists those drawings and is generated from the font file (its version
is noted in the comment). If the font is updated, regenerate the table along with the font file,
and leave the digit 1 out of it: only its default drawing has a flag, and the others read as an l.

The titles on the walls are written by `assets/wall.js` the same way, from the same drawings, with
one difference: each arrangement picks them from its own number, so every visit writes them anew. Its
table also holds how wide each drawing is, so a title's size can be worked out before it is placed.
That table is generated from the font file too, and needs regenerating with it.

The font is also a work on the site, My Hand Without Me (`works/my-hand-without-me/`). Its page shows a film of
the font writing one sentence down a ruled page, again and again, then the 24 sheets it was written on,
whole, resized from the phone scans and otherwise untouched. The film is drawn by
`tools/my_hand_without_me_film.py`, which picks its drawings the way `hand.js` does. The work isn't minted,
so its page has no View link.

## Light

The site's light follows the visitor's own clock: dark through the night, pale at dawn, white at noon,
warm at dusk (`assets/light.js`). It runs in each page's head before anything is drawn, and looks at the
clock again as each minute begins. At every hour the ink is chosen to read clearly on the paper (at
least 4.5 to 1), and the pencil gray never falls below that either. Amber stays amber, and the artworks
are never changed. Nothing is stored and nothing is sent. The hours and colors are listed at the top of
`light.js`.

The footer of every page shows it: "It is 12:46 in the afternoon where you are. The color of this page
follows your clock." Under that, a bar holds the whole day's light from midnight to midnight, drawn
from the same list of colors, with an amber mark at now, so the color under the mark is the page's own.
The words and the mark change as each minute begins. Noon and midnight on the dot are said as "noon"
and "midnight"; otherwise it is morning from 5, afternoon from noon, evening from 5 and night from 9.

Without JavaScript, the page follows the device's own light or dark setting instead, so there is no
footer.

## Share cards

When a work's page is shared, on X or in a message, the card shows the work: `assets/share/<page>.jpg`,
1200 × 630, the whole artwork on the paper color beside its title in the hand, never cropped, with the
footer's bar of the day under the name. Moving works use one clear frame. The live works use the picture
the front page hangs for them, except UNBECOMING, whose card shows the work its page opens on. Work pages
are titled "Deathbed by Stephen Biernacki". Pages ask for the cards as `<page>.jpg?v=2`, or a higher
number where a card has been drawn again since.

The front page, About and the not-found page use the site's own card,
`assets/og.png`: the name in the hand across the colors the site takes through one day, from midnight
to midnight, each letter in the ink the site uses on the color behind it. Pages ask for it as
`og.png?v=2`.

Both kinds of card take the day's colors from the list at the top of `assets/light.js`, so if those
change, the cards should be drawn again: copy the new list into `tools/share_card.py` and
`tools/site_card.html`, then run `python3 tools/share_card.py --all` and `python3 tools/site_card.py`.
Raise the number after `?v=` whenever a card changes, so that services which kept a copy of the old one
fetch the new one.

## Fonts

- Stephen Hand — © Stephen Biernacki. Not licensed for reuse.
- Fragment Mono — SIL Open Font License 1.1 (`assets/fonts/OFL-FragmentMono.txt`).
