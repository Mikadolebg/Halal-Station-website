# Halal Station, the website

[mikadolebg.github.io/Halal-Station-website](https://mikadolebg.github.io/Halal-Station-website/)

The page of [Halal Station](https://github.com/Mikadolebg/Halal-Station-ps4), the
homebrew that brings my Islamic apps to the PS4.

![The page](media/share.jpg)

It is a living room in the evening. The station runs on the television, in its
nine themes, and lights the room with its own colours. One goes into the
television to watch the film of each app, then the three apps pass by, with their
downloads.

## How it is made

Nothing on the screens is a mock-up. My PS4 apps draw every image themselves, so
their own code was played on a computer and filmed, with invented downloads. Only
the home screen of the PS4 was drawn again.

The room was computed once, with real light. What its lamps give, and what the
left, the middle and the right of the television give, are four pictures
(`media/room-*`). `page.js` adds them up in WebGL, with the colours of what the
television shows. Without WebGL, the room is a plain picture.

- `index.html`: made by `tools/build.py`, from `page.html`, `page.css`,
  `light.json` and the words of the station's own catalog
- `page.js`: the light, the television, the films
- `films/`: a film for each app, for wide screens and for phones
- `media/`: the station, a passage of each film, the room, the icons
- `tools/station/`: films the station

## Working on it

```sh
python tools/serve.py
```

With [the project of the app](https://github.com/Mikadolebg/Halal-Station-ps4)
beside this one:

```sh
python tools/build.py            # index.html
tools/station/record.sh          # the station, played by its own code (Linux or WSL)
python tools/station/edit.py     # its video, and the light it gives; then build.py
```

`edit.py` needs NumPy, Pillow and ffmpeg.

The downloads always lead to the latest release: nothing has to change here when a
new version is out.

## What isn't mine

The films play recitations from the sources of the Quran app:
[mp3quran.net](https://mp3quran.net), [QuranicAudio](https://quranicaudio.com) and
Islamic Network. None starts unless someone opens a film. The pages are those of
the Tajweed Quran of Dar Al-Maarifah, drawn from
[mushaf-tajweed-vector](https://github.com/Mikadolebg/mushaf-tajweed-vector). The
letters are read by Abdullah al-Waili, from the book of Sheikh Abd al-Muhsin
al-Qasim.

The font is [Geist](https://github.com/vercel/geist-font), under the
[SIL Open Font License](geist-OFL.txt).

## License

The code is under [GPLNC-1.0](LICENSE): the GPL-3.0 plus the
[No-Claude Clause](https://github.com/CodeOfMe/GPLNC).
