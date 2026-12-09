# -*- coding: utf-8 -*-
"""The room's own copies of A Better Version: all 48 films in one film, and the stills in two pictures.

The room (works/a-better-version/room/) hangs all 100 works at once. Forty-eight films playing side by
side would be 48 films for a browser to fetch and play together, which a phone can't do and which would
drift apart. So the room plays one film that holds all 48, each in a tile of its own, and draws each
tile into its place on the wall. Every film is whole in its tile, never cropped, with every frame kept:
296 frames at 24 a second, so the room's clock holds. The stills work the same way: one picture holds
the 48 films' 150-step frames (shown where the films can't play), and one holds the 48 varnished stills.

Each tile is 216 x 144, in a cell of 232 x 160: the eight pixels around a tile repeat its edge, so a
browser drawing one tile never picks up a neighbor's. Work n (1 to 48) sits in cell n - 1, eight cells
to a row. room.js reads the same numbers from the room's data.

Made from the site's own copies in assets/works/a-better-version/. Run it again if any of them change:
    python3 tools/room_media.py
"""
import os
import subprocess
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, "assets", "works", "a-better-version")
N, COLS, ROWS = 48, 8, 6
TW, TH, PAD = 216, 144, 8                 # a tile, and the repeated edge around it
CW, CH = TW + 2 * PAD, TH + 2 * PAD       # a cell: 232 x 160
W, H = COLS * CW, ROWS * CH               # 1856 x 960


def cell(n):
    i = n - 1
    return (i % COLS) * CW, (i // COLS) * CH


def stills(name, path_of):
    sheet = np.zeros((H, W, 3), np.uint8)
    for n in range(1, N + 1):
        im = Image.open(path_of(n)).convert("RGB").resize((TW, TH), Image.LANCZOS)
        tile = np.pad(np.asarray(im), ((PAD, PAD), (PAD, PAD), (0, 0)), mode="edge")
        x, y = cell(n)
        sheet[y:y + CH, x:x + CW] = tile
    out = os.path.join(A, name)
    Image.fromarray(sheet).save(out, "JPEG", quality=86, optimize=True, progressive=True)
    print(name, os.path.getsize(out))


def films(name):
    args = ["ffmpeg", "-v", "error", "-y"]
    for n in range(1, N + 1):
        args += ["-i", os.path.join(A, f"better-{n}-1152.mp4")]
    chains, pads = [], []
    for n in range(1, N + 1):
        chains.append(f"[{n - 1}:v]scale={TW}:{TH}:flags=lanczos,setsar=1,"
                      f"pad={CW}:{CH}:{PAD}:{PAD},fillborders=left={PAD}:right={PAD}:top={PAD}:bottom={PAD}:mode=smear[t{n}]")
        pads.append(f"[t{n}]")
    layout = "|".join(f"{x}_{y}" for x, y in (cell(n) for n in range(1, N + 1)))
    graph = ";".join(chains) + ";" + "".join(pads) + f"xstack=inputs={N}:layout={layout}[v]"
    out = os.path.join(A, name)
    tmp = out + ".tmp.mp4"
    args += ["-filter_complex", graph, "-map", "[v]", "-an", "-fps_mode", "passthrough",
             "-c:v", "libx264", "-preset", "veryfast", "-crf", "28", "-g", "48", "-pix_fmt", "yuv420p",
             "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
             "-bsf:v", "filter_units=remove_types=6", "-movflags", "+faststart",
             "-map_metadata", "-1", "-map_chapters", "-1", "-fflags", "+bitexact", "-flags:v", "+bitexact", tmp]
    subprocess.run(args, check=True)
    os.replace(tmp, out)
    probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries",
                            "stream=width,height,r_frame_rate,nb_read_packets", "-of", "csv=p=0", out],
                           capture_output=True, text=True, check=True).stdout.strip()
    print(name, os.path.getsize(out), probe)
    if probe != f"{W},{H},24/1,296":
        sys.exit(f"{name} came out as {probe}, not {W},{H},24/1,296: the room's clock needs every frame")


if __name__ == "__main__":
    stills("room-films.jpg", lambda n: os.path.join(A, f"better-{n}-800.jpg"))
    stills("room-varnished.jpg", lambda n: os.path.join(A, f"varnished-{n}-1600.jpg"))
    films("room-films.mp4")
