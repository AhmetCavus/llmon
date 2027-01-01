# Design

## Context

Backgrounds are films of about ten seconds, sounds are recordings or computed in the browser. The learner wants real-looking places, long sounds that do not come back noticeably, and nothing artificial.

Findings: the campfire's background never gets quiet (its softest moments keep 71 % of the usual loudness, a steady hiss), and ten single crackles are played over it every few seconds. The bird of the lake is a computed loon.

## Decisions

**Real footage where it exists.** For the lake and the waterfall, Magnific's stock library has calm, still shots of real places at 600 credits each, against 3,300 for a generated film: soft ripples on a mountain lake at dusk (20 s) and a waterfall in a green forest (28 s). Both are longer than the generated films, so they repeat less often. Their end is blended into their start.

**The steppe is generated** with Kling 4.5 from a still, like the approved films. The real clips from horseback shake and show other riders, hands or a phone-like picture. The camera moves only forward, with a gentle sway and no cuts; the loop melts forward into its beginning, as in the deep sea.

**No single sounds over the campfire, the lake, the steppe and the waterfall.** What is heard comes from the recordings alone. Each background is mixed from several different takes into at least four minutes, longer than today's two and a half.

**Checked by measurement before use**: level of the quietest moments (hiss), repeats within the file, thin tones between 1 and 4 kHz, clicks at the seams, loudness beside the other sounds.

**Without the files** the lake and the waterfall fall back to their computed sounds, the lake without its loon. The campfire is not offered, as today.

## Results

- Campfire: in its quiet moments the part above 4 kHz lies 22 dB below the average, before 13 dB. The flames' low body comes from the former recording, the crackles are new.
- Each sound is 252 seconds long and mixed from three or four takes of 30 seconds, so pieces do come back, each time in another order, pitch and side.
- The steppe is a loop of 28 seconds, the lake of 16 and the waterfall of 11. Contrast behind the panels is at least 5.1:1 in all three.
- The waterfall clip had a slow drift, which was taken out, and film grain, which pulsed at the seam; its last second is encoded with more data.

- After the first version the learner found the hooves disturbing and the ride too short. The second film rides along a mountain ridge; one hawk that hung in the sky from the start was removed, so that none appears at the seam. The hooves now lie 16 dB below the wind, and the hawks call as in the eagle mountains.
- The third film climbs down from a high mountain towards a nomad camp. Its end is matched to its start in three layers: the landscape, which has come closer, is enlarged a little at the start, the horse's head changes over quickly, and the two hawks fly closed circles made of parts of their own flight, so none appears or vanishes.
- With the hooves far back the wind dominated. The steps now come from the third film's own sound, in runs of neighbouring steps that keep the rhythm of a walk: about 8 dB above the wind in the middle range, with the thuds below 200 Hz left out.
- One step every 0.7 seconds sounded like a person. A stride now has four hooves in two pairs within 1.33 seconds, twice the nod of the head in the film; the hind hooves are softer and deeper.

## Risks / Trade-offs

- [Generated sounds can still sound artificial] → Several takes per sound; only takes that pass the checks are used. They cannot be heard by the one who builds them, so the learner's ear decides at the end.
- [The licence of the footage does not allow passing it on] → Kept out of git like the other files.
- [Bright daylight behind text] → The steppe is in bright October sun, as the learner wants it. What lies behind the panels is dimmed as far as needed, and contrast is measured for every new background.
- [Files grow the download] → Each film and sound loads only when chosen.
