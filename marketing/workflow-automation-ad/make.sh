#!/usr/bin/env bash
# make.sh: builds the finished film into final/
#   ./make.sh          everything from scratch (about 40 minutes on four processor cores, no graphics card needed)
#   ./make.sh words    text, logo and button only, over the 3-D frames already saved in out/beauty (about 7 to 10 minutes)
#   ./make.sh sound    soundtrack only, added to the picture already in out/picture.mp4
set -euo pipefail
cd "$(dirname "$0")"
MODE=${1:-all}; PY=${PYTHON:-python3}; NAME=fettle-workflow-automation-ad-35s-9x16; SAVED=${SAVED:-out/beauty}
mkdir -p out final
together() { local bad=0 p; for p in "$@"; do wait "$p" || bad=1; done; [ $bad = 0 ] || { echo "A part failed, see above." >&2; exit 1; }; }

if [ "$MODE" = all ]; then      # 3-D frames. Safe to stop and start again: frames already saved are skipped.
  P=(); for r in "0 11.7" "11.7 23.4" "23.4 35"; do read -r a b <<< "$r"; node render.mjs --from "$a" --to "$b" --layer beauty --raw "$SAVED" & P+=($!); done; together "${P[@]}"
fi
if [ "$MODE" != sound ]; then   # words, logo and button on top, then encode
  P=(); n=0; for r in "0 11.7" "11.7 23.4" "23.4 35"; do read -r a b <<< "$r"; node render.mjs --from "$a" --to "$b" --under "$SAVED" --crf "${CRF:-15}" --out "out/part$n.mp4" & P+=($!); n=$((n+1)); done; together "${P[@]}"
  printf "file 'part%s.mp4'\n" 0 1 2 > out/parts.txt
  ffmpeg -y -loglevel error -f concat -safe 0 -i out/parts.txt -c copy out/picture.mp4
fi
if [ "$MODE" != words ] || [ ! -f out/soundtrack.wav ]; then "$PY" audio/score.py out/soundtrack.wav; fi
ffmpeg -y -loglevel error -i out/picture.mp4 -i out/soundtrack.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -t 35 -movflags +faststart "final/$NAME.mp4"
ffmpeg -y -loglevel error -ss 34 -i "final/$NAME.mp4" -frames:v 1 -q:v 2 final/poster.jpg
echo "final/$NAME.mp4"
