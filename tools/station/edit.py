"""python tools/station/edit.py: the film of the station (record.sh) as the page shows it.

Its themes flow into one another, and the last into the first: it turns without a join. Two sizes
go in media/, and in tools/light.json, when each theme begins and the light it gives, ten times a
second: the left, the middle and the right of the screen, in linear red, green and blue."""
import json
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT, ROOT = HERE / "out", HERE.parents[1]
MEDIA, LIGHT = ROOT / "media", ROOT / "tools" / "light.json"
FADE, RATE = 0.5, 60
H264 = "-c:v libx264 -preset slow -profile:v high -tune animation -g 48 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -pix_fmt yuv420p -an -movflags +faststart".split()


def ffmpeg(*args, **more):
    return subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, args)], check=True, **more)


def linear(a):
    v = a.astype(float) / 255
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)


def light_of(image):
    lit = linear(image)
    return [round(1000 * float(x)) for i in range(3) for x in lit[:, 16 * i:16 * i + 16].mean((0, 1))]


def parts():
    """(name, where it begins, how long it lasts), and the first one again."""
    marks = [(n, int(f) / RATE) for n, f in (line.split() for line in (OUT / "marks.txt").read_text().splitlines())]
    found = [(n, t, end - t) for (n, t), (_, end) in zip(marks, marks[1:])]
    return found + [("again", found[0][1], 1.2)]


def join(found):
    """Writes both sizes; gives when each theme begins, and the length of the whole."""
    files, graph, last, at, begins = [], "", "0:v", 0, [0]
    for i, (_, t, long) in enumerate(found):  # a file for each: xfade loses pictures when they come from one
        part = OUT / f"part{i}.mp4"
        ffmpeg("-ss", f"{t:.4f}", "-i", OUT / "station.mp4", "-frames:v", round(long * RATE), "-an", "-c:v", "libx264", "-preset", "ultrafast", "-crf", 6, part)
        files += ["-i", part]
    for i in range(1, len(found)):
        at += found[i - 1][2] - FADE
        graph += f"[{last}][{i}:v]xfade=transition=fade:duration={FADE}:offset={at:.4f}[x{i}];"
        last = f"x{i}"
        begins.append(at)
    graph += (f"[{last}]trim=start={FADE}:end={at + FADE:.4f},setpts=PTS-STARTPTS,split[a][b];"
              "[a]scale=1600:900:flags=lanczos[wide];[b]scale=1080:608:flags=lanczos[small]")
    ffmpeg(*files, "-filter_complex", graph, "-map", "[wide]", *H264, "-crf", 28, MEDIA / "station.mp4", "-map", "[small]", *H264, "-crf", 29, MEDIA / "station-small.mp4")
    return begins[:-1], at


def main():
    found = parts()
    begins, long = join(found)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(MEDIA / "station-small.mp4"), "-vf", "fps=10,scale=48:27:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    light = [light_of(image) for image in np.frombuffer(raw, np.uint8).reshape(-1, 27, 48, 3)]
    ffmpeg("-i", MEDIA / "station.mp4", "-frames:v", 1, OUT / "first.png")
    Image.open(OUT / "first.png").save(MEDIA / "station.webp", quality=84, method=6)
    said = json.loads(LIGHT.read_text())
    said.update(long=round(long, 3), themes=[{"id": n, "t": round(t, 2)} for (n, _, _), t in zip(found, begins)])
    said.pop("light")
    head = ",\n".join(f" {json.dumps(k)}: {json.dumps(v)}" for k, v in said.items())
    lines = ",\n".join("  " + json.dumps(row) for row in light)
    LIGHT.write_bytes(f'{{\n{head},\n "light": [\n{lines}\n ]\n}}\n'.encode())
    print(f"{long:.2f} s,", ", ".join(f"{n} at {t:.1f}" for (n, _, _), t in zip(found, begins)))


if __name__ == "__main__":
    main()
