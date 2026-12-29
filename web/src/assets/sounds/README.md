# Recorded sounds of Focus

Four ambient sounds are files here, two for each of `campfire`, `monsoon`, `deepSea` and `mountains`:

- `<name>.mp3`: the background, about two and a half minutes in stereo. llmon blends the last four seconds into the first ones, so it needs no seamless end.
- `<name>-calls.mp3`: single calls in places of equal length, each starting shortly after its place begins. The length of a place is `slot` in `web/src/lib/sound/callPlayer.ts`: 3, 9, 12 and 8 seconds.

All other sounds are computed in the browser.

Git ignores them, like the films in `../films/`: they were mixed from sound effects generated with ElevenLabs through Magnific, and it is not clear that they may be passed on under this project's licence. Put them here before building. A sound with a missing file is not offered, and its background starts a computed sound instead.
