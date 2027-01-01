# Recorded sounds of Focus

Six ambient sounds are files here: `campfire`, `monsoon`, `deepSea`, `lake`, `steppe` and `waterfall`.

- `<name>.mp3`: the background in stereo, about two and a half minutes for the monsoon and the deep sea and more than four for the others. llmon blends the last four seconds into the first ones, so it needs no seamless end.
- `monsoon-calls.mp3`: single calls in places of 9 seconds each (`slot` in `web/src/lib/sound/callPlayer.ts`), each starting shortly after its place begins. The other sounds have everything in their background, so that no single sound comes back often.

All other sounds are computed in the browser.

Git ignores them, like the films in `../films/`: they were mixed from sound effects generated with ElevenLabs through Magnific (the wind and the hawks of the steppe come from the computed eagle mountains, its steps from the sound of its film), and it is not clear that they may be passed on under this project's licence. Put them here before building. Without their files, the lake and the waterfall are computed, and the others are not offered; their backgrounds start a computed sound instead.
