# Films behind Focus

Each background of Focus except the aurora is a film here with its still: `<name>.mp4` (H.264, 1080p, no sound, its end running into its start) and `<name>.jpg` (its first frame).

| Film                                                    | Origin                                                        |
| ------------------------------------------------------- | ------------------------------------------------------------- |
| `mountains`, `monsoon`, `deepSea`, `campfire`, `steppe` | generated with Kling 4.5 through Magnific                     |
| `lake`                                                  | stock footage of the Walchensee, licensed through Magnific    |
| `waterfall`                                             | stock footage of Dorrigo National Park, licensed the same way |

Git ignores them: neither the terms of the model nor the licence of the footage clearly allow to pass them on under this project's licence. Put them here before building; a background whose film or still is missing is not offered. Use other films only with a licence that covers your use, and keep `GENERATED_FILMS` in `web/src/components/focus/themes.ts` true: it decides where the note `focus.background.credit` says that Kling AI made the film.
