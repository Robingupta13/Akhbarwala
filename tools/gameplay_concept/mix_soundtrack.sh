#!/bin/sh
# Run from repository root. Source is the original ride soundtrack and victory cue.
set -eu
D=media/gameplay-concept
ffmpeg -hide_banner -loglevel error -y \
 -i "$D/Khabarwala_Original_Ride_Soundtrack.m4a" \
 -i "$D/Khabarwala_Victory_Fanfare.m4a" \
 -filter_complex "[0:a]volume=1.3,afade=t=out:st=41.7:d=1.55[ride];[1:a]volume=0.93,adelay=43250:all=1[fanfare];[ride][fanfare]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95,afade=t=out:st=47.65:d=0.35[out]" \
 -map "[out]" -t 48 -c:a aac -b:a 192k "$D/Khabarwala_Showcase_Soundtrack.m4a"
