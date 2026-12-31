"""python tools/build.py: index.html, from page.html and page.css, the light of the television
(light.json, by station/edit.py) and the words of the station's own catalog, in the project of the
app, beside this one."""
import html
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
CATALOG = ROOT.parent / "halalstation-ps4" / "catalog" / "apps"
GITHUB = "https://github.com/Mikadolebg/"
SITE = "https://mikadolebg.github.io/Halal-Station-website/"

# The name of a theme, its colour on the line, and what the station does meanwhile.
THEMES = {
    "day": ("Daylight", "#ccd8f5", "Choose an app, it comes and installs."),
    "cinema": ("Cinema", "#8f8f8f", "Every app is one press away."),
    "glass": ("Glass", "#3fae8c", "See what an app does before you take it."),
    "room": ("Living room", "#c08d4f", "Open your apps from here."),
    "pixel": ("8-bit", "#a03fc0", "Scan the code to have it on your phone."),
    "paper": ("Paper", "#ece3d2", "Downloads go on where they stopped."),
    "summit": ("Summit", "#c08a78", "It tells you when a new version is out."),
    "poster": ("Poster", "#fcd80c", "Nine themes, change whenever you like."),
    "waves": ("Waves", "#2f6bff", "This one never stops moving."),
}

# The apps in the order of their films: the seconds each lasts, and where else to find the app.
APPS = [
    {"id": "quran", "folder": "quran", "name": "Quran", "repo": "Quran-ps4", "long": 146.85,
     "more": {"Remote control for your phone": GITHUB + "Quran-ps4-companion/releases/latest"}},
    {"id": "mushaf", "folder": "mushaf", "name": "Mushaf", "repo": "Mushaf-ps4", "long": 180.7,
     "more": {"The same pages in a PDF": GITHUB + "mushaf-tajweed-vector/releases/latest"}},
    {"id": "rules", "folder": "rules-of-medinah", "name": "Rules of Medinah", "repo": "rules-of-medina-ps4", "long": 148.1,
     "more": {"On Android": GITHUB + "rules-of-medina-app/releases/latest", "In your browser": "https://mikadolebg.github.io/rules-of-medina-website/"}},
]

PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5l14.5 8.5L6 20.5z"/></svg>'
KNOB = ('<svg class="off" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13M15.5 5.5v13"/></svg>'
        '<svg class="on" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>')

BAND = """  <section class="app-band {id}" id="{id}">
    <div class="view"><div class="film"><video muted loop playsinline preload="none" data-loop="{id}" aria-label="A passage of the film of {name}"></video></div>
      <div class="scrub"><button class="knob" type="button" aria-label="Pause the preview">{knob}</button><input class="line" type="range" min="0" max="1000" value="0" aria-label="Where the preview of {name} is"></div></div>
    <div class="what">
      <div><h2><img src="media/icon-{id}.webp" alt="" width="56" height="56" loading="lazy">{name}</h2><p>{line}</p>
        <div class="acts"><button class="btn" data-film="{number}">{play}Watch the film, {time}</button><a class="btn plain" href="{releases}">Download</a></div></div>
      <div><ul>{features}</ul>
        <p class="more">{more}</p></div>
    </div>
  </section>"""


def band(number, app):
    texts = json.loads((CATALOG / app["folder"] / "en.json").read_text(encoding="utf-8"))
    return BAND.format(id=app["id"], name=app["name"], number=number, knob=KNOB, play=PLAY,
                       time=f"{round(app['long']) // 60}:{round(app['long']) % 60:02}",
                       releases=f"{GITHUB}{app['repo']}/releases/latest", line=html.escape(texts["line"]),
                       features="".join(f"<li>{html.escape(f)}</li>" for f in texts["features"]),
                       more="".join(f'<a href="{url}">{words}</a>' for words, url in app["more"].items()))


def data():
    light = json.loads((HERE / "light.json").read_text(encoding="utf-8"))
    places = [{"id": t["id"], "name": THEMES[t["id"]][0], "t": t["t"], "told": THEMES[t["id"]][2], "c": THEMES[t["id"]][1]} for t in light["themes"]]
    films = [{"id": a["id"], "name": a["name"], "long": a["long"]} for a in APPS]
    return {"room": light["room"], "long": light["long"], "places": places, "light": [x for row in light["light"] for x in row], "stills": light["stills"], "films": films}


def main():
    parts = {"bands": "\n".join(band(i, a) for i, a in enumerate(APPS)), "css": (HERE / "page.css").read_text(encoding="utf-8").strip(),
             "play": PLAY, "knob": KNOB, "gh": GITHUB, "site": SITE, "data": json.dumps(data(), separators=(",", ":"), ensure_ascii=False)}
    page = (HERE / "page.html").read_text(encoding="utf-8")
    for name, text in parts.items():
        page = page.replace("{{%s}}" % name, text)
    assert "{{" not in page, "something is left to fill"
    (ROOT / "index.html").write_bytes(page.encode("utf-8"))
    print(f"index.html: {len(page) // 1000} KB")


if __name__ == "__main__":
    main()
