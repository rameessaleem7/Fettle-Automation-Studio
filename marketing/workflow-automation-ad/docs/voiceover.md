# Fettle workflow automation ad: voice-over script

One voice, 78 words, for the finished 35-second film. The headlines stay on screen, so the voice doesn't read them out.
It tells the same story in the words a business owner would use, and the count in it goes from three times, to once, to
nobody.

The finished film has no voice yet. Adding one only changes the sound, so the picture doesn't need to be made again.

## The script

> How many times has your team typed this in today?
>
> Once for the CRM. Once for accounts. Once more for the spreadsheet.
>
> Fettle connects your tools… so once is enough.
>
> One enquiry comes in. It's logged, replied to, and with your team. Nobody typed a thing.
>
> Less admin. Fewer mistakes. More time for the job you hired them to do.
>
> Your whole business, joined up and working your way.
>
> Stop copying. Book a thirty-minute Hourback call with Fettle.

## Where each line goes

"Finish by" is where the next line, or a sound that needs the space, begins. The music carries everything in between.
These times were tested with a computer-made British voice at a calm pace, and every line fitted.

| Start | Finish by | Line | What it lands on | How to say it |
|---|---|---|---|---|
| 0.5 s | 3.6 s | How many times has your team typed this in today? | Someone copying customer details by hand | A dry, friendly question. A little weary, on their side |
| 3.75 s | 8.3 s | Once for the CRM. Once for accounts. Once more for the spreadsheet. | Those cards pass by in that order | Counting them off. "Once more" is the sigh |
| 8.6 s | 10.4 s | Fettle connects your tools… | The gold lines join up | Lighter. The problem is over |
| 11.2 s | 13.2 s | …so once is enough. | The automation has just switched on (10.5 s) | Wait for the switch-on sound, then say it simply |
| 13.5 s | 15.0 s | One enquiry comes in. | Step one lights up | Matter of fact |
| 15.2 s | 17.75 s | It's logged, replied to, and with your team. | The next steps tick one after another | Brisk and easy, one step after the next |
| 17.95 s | 19.5 s | Nobody typed a thing. | "Workflow complete" | The quiet punchline. Don't push it |
| 20.0 s | 21.1 s | Less admin. | First benefit appears | Warm and plain |
| 21.25 s | 22.4 s | Fewer mistakes. | Second benefit appears | The same |
| 22.5 s | 25.5 s | More time for the job you hired them to do. | Third benefit appears | The one that matters. Slow down a little |
| 26.0 s | 29.8 s | Your whole business, joined up and working your way. | The whole network links up | Calm and proud, no big finish |
| 30.3 s | 31.4 s | Stop copying. | The closing headline | Short and friendly, not an order |
| 31.55 s | 34.3 s | Book a thirty-minute Hourback call with Fettle. | The button arrives (31.5 s) | Clear and unhurried. The name comes last |

## The voice

Warm, calm and unhurried. British, mid to low in pitch, somewhere around 35 to 50, close to the microphone. It should
sound like a colleague who has already sorted this out for someone else, not like an announcer. A man's voice or a
woman's would work. A light northern accent would suit the name, because in the north of England to fettle something is to
mend it or put it in order.

Avoid a big "advert" voice, excitement, and any pushing on the last line.

## Saying the names

| Word | Say |
|---|---|
| Fettle | Rhymes with *kettle*, with a clear T. An American accent softens it to "feddle", so use a British voice |
| Hourback | "Hour-back", with the weight on *hour* |
| CRM | The three letters, C-R-M |
| 30-minute | "Thirty-minute" |

## Recording it

- A quiet room with soft furnishings, the phone or microphone about a hand's width from the mouth and a little to one side.
- Voice only: no music and no effects.
- Leave a second of silence between lines, and read the whole script three times. The best take of each line gets used.
- Don't rush to fit. If a line runs past its "finish by" time, it's better to trim words than to speed up.
- A WAV, or a phone voice memo, is fine.

## Adding it to the film

- The soundtrack sits about 5 dB lower all the way through, then drops another 5 to 11 dB under each line and comes back
  up in the gaps. `audio/score.py` can write the music and the interface sounds separately (`--only music` and
  `--only sfx`), so the clicks and ticks can drop less than the music.
- Keep 10.5 s clear. The switch-on sound is the turning point of the film.
- Finish at −14 LUFS with peaks below −1 dB, like the film. Use a clean limiter: the soft clip at the end of
  `audio/score.py` is made for music and roughens speech.
- A computer-made voice needs an AI label on ordinary Instagram posts.
  [Meta's page](https://transparency.meta.com/enforcement/taking-action/transparency-for-ai-generated-media/) asks for one
  on "realistic-sounding audio" made with AI (seen on 24 December 2026). How that works for paid ads wasn't confirmed, so
  check before running one. A recording of a real person avoids the question.

## What the script leaves out on purpose

- **Price.** Nothing about cost, so the call isn't described as free.
- **Numbers and results.** No hours saved and no percentages, because there are no confirmed figures to quote.
- **A different button.** The last line uses the button's own words.
