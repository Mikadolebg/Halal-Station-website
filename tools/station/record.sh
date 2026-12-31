#!/usr/bin/env bash
# Films the station, played by its own code: out/station.mp4 and out/marks.txt.
#
#   tools/station/record.sh
#
# The app's project is beside this one (or in HALAL_STATION), and has drawn its
# screens once: build/build.sh render home. FFMPEG names the encoder.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP="$(cd "${HALAL_STATION:-$HERE/../../../halalstation-ps4}" && pwd)"
DRAWN="$HOME/.cache/halal-station"
WORK="$HOME/.cache/halal-station-film"
FFMPEG="${FFMPEG:-$(command -v ffmpeg || command -v ffmpeg.exe)}"
. "$APP/build/pins.env"
NIX="$APP/build/toolchain/nix-portable-$NIX_PORTABLE_VERSION"

rm -rf "$WORK"
mkdir -p "$WORK/src" "$HERE/out"
(cd "$APP" && cp -r app common store net update i18n catalog tools VERSION "$WORK/src/")
cp -r "$DRAWN/render" "$WORK/render"
python3 "$HERE/record.py" "$APP/tools/render/render.c" "$WORK/src/tools/render/render.c"

# The line that builds the player, as the app's own build wrote it.
make_player=$(grep '^make -s' "$DRAWN/render/run.sh" | sed "s#OUT=$DRAWN/render#OUT=$WORK/render#")
cat > "$WORK/run.sh" <<X
set -e
cd $WORK/src && $make_player >&2
cd \$(mktemp -d)
$WORK/render/render $WORK/render "$APP/build/fonts" . "$HERE/out/marks.txt" < "$HERE/station.txt"
X

out="$HERE/out/station.mp4"
case "$FFMPEG" in *.exe) out="$(wslpath -w "$out")" ;; esac
colour=(-color_primaries bt709 -color_trc bt709 -colorspace bt709)
cd "$WORK/src"
"$NIX" nix-shell -I "nixpkgs=$DRAWN/nixpkgs-$NIXPKGS_REV" -p freetype.dev pkg-config gcc gnumake --run "bash $WORK/run.sh" |
    "$FFMPEG" -v error -y -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 60 -i - \
        -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
        -c:v libx264 -preset veryfast -crf 10 -g 30 "${colour[@]}" "$out"
cat "$HERE/out/marks.txt"
